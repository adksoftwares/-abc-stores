"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  calculateCartTotals,
  formatMoney,
  normalizeWhatsappNumber,
  resolveProductPricing
} from "@/lib/pricing";
import type { CartLine, Product, StorefrontData } from "@/lib/types";

const CART_STORAGE_KEY = "abc_stores_cart_v1";
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function formatDisplayWhatsapp(raw: string): string {
  const digits = normalizeWhatsappNumber(raw);
  if (digits.length === 11 && digits.startsWith("94")) {
    return `+${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return digits ? `+${digits}` : "+94 75 756 1740";
}

export default function StorefrontClient({ data }: { data: StorefrontData }) {
  const [category, setCategory] = useState("All Items");
  const [search, setSearch] = useState("");
  const [offersOnly, setOffersOnly] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [modalQty, setModalQty] = useState(1);
  const [notice, setNotice] = useState("");
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = (text: string) => {
    setNotice(text);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => setNotice(""), 2600);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Rehydrate cart from localStorage against live products
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Array<{ id: string; quantity: number }>;
        if (Array.isArray(parsed)) {
          const productMap = new Map(data.products.map((p) => [p.id, p]));
          const restored: CartLine[] = [];
          for (const entry of parsed) {
            const product = productMap.get(entry.id);
            if (!product || product.stock_quantity <= 0) continue;
            const qty = Math.min(Math.max(1, Number(entry.quantity) || 1), product.stock_quantity);
            restored.push({ product, quantity: qty });
          }
          setCart(restored);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setCartLoaded(true);
    }
  }, [data.products]);

  useEffect(() => {
    if (!cartLoaded) return;
    try {
      const compact = cart.map((line) => ({ id: line.product.id, quantity: line.quantity }));
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, cartLoaded]);

  // Register service worker and check existing push subscription
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    let active = true;
    navigator.serviceWorker
      .register("/sw.js")
      .then(async (registration) => {
        if (!active || !("pushManager" in registration)) return;
        const sub = await registration.pushManager.getSubscription();
        if (active && sub) {
          setPushSubscribed(true);
        }
      })
      .catch(() => {
        // Ignore service worker registration failures in unsupported contexts
      });
    return () => {
      active = false;
    };
  }, []);

  // Close modal or cart drawer on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedProduct(null);
        setCartOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const categoryNames = useMemo(
    () => ["All Items", ...data.categories.map((c) => c.name)],
    [data.categories]
  );

  const enrichedProducts = useMemo(
    () =>
      data.products.map((product) => ({
        product,
        pricing: resolveProductPricing(product, data.promotions)
      })),
    [data.products, data.promotions]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return enrichedProducts.filter(({ product, pricing }) => {
      const matchesCategory = category === "All Items" || product.category_name === category;
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        (product.category_name || "").toLowerCase().includes(query);
      const matchesOffer = !offersOnly || pricing.hasOffer;
      return matchesCategory && matchesSearch && matchesOffer;
    });
  }, [enrichedProducts, category, search, offersOnly]);

  const { count, subtotal, freeDelivery, deliveryCost, total } = useMemo(
    () => calculateCartTotals(cart, data.settings, data.promotions),
    [cart, data.settings, data.promotions]
  );

  const addToCart = (product: Product, qty = 1) => {
    if (product.stock_quantity <= 0) {
      showNotice(`${product.name} is currently out of stock`);
      return;
    }
    const existing = cart.find((l) => l.product.id === product.id);
    if (existing) {
      const nextQty = Math.min(product.stock_quantity, existing.quantity + qty);
      if (nextQty === existing.quantity) {
        showNotice(`Maximum available stock (${product.stock_quantity}) reached for ${product.name}`);
        return;
      }
      setCart((old) =>
        old.map((l) =>
          l.product.id === product.id
            ? { ...l, quantity: Math.min(product.stock_quantity, l.quantity + qty) }
            : l
        )
      );
      showNotice(`${product.name} added to your bag`);
      return;
    }
    const initialQty = Math.min(product.stock_quantity, qty);
    setCart((old) => {
      const already = old.find((l) => l.product.id === product.id);
      if (already) {
        return old.map((l) =>
          l.product.id === product.id
            ? { ...l, quantity: Math.min(product.stock_quantity, l.quantity + qty) }
            : l
        );
      }
      return [...old, { product, quantity: initialQty }];
    });
    showNotice(`${product.name} added to your bag`);
  };

  const changeQty = (id: string, delta: number) => {
    setCart((old) =>
      old
        .map((l) => {
          if (l.product.id !== id) return l;
          const nextQty = Math.min(l.product.stock_quantity, l.quantity + delta);
          return { ...l, quantity: nextQty };
        })
        .filter((l) => l.quantity > 0)
    );
  };

  const openProductModal = (product: Product) => {
    setSelectedProduct(product);
    setActiveImageIdx(0);
    setModalQty(1);
  };

  const orderViaWhatsapp = () => {
    const currency = data.settings.currency_code || "LKR";
    const lines = cart
      .map((l) => {
        const { effectivePrice } = resolveProductPricing(l.product, data.promotions);
        const primaryImg = l.product.image_urls[0];
        const imgLine = primaryImg ? `\nImage: ${primaryImg}` : "";
        return `• ${l.product.name} | Qty: ${l.quantity} | ${formatMoney(effectivePrice * l.quantity, currency)}${imgLine}`;
      })
      .join("\n\n");

    const message = `Hello ${data.settings.store_name}! I would like to place an order:\n\n${lines}\n\nSubtotal: ${formatMoney(subtotal, currency)}\nDelivery: ${freeDelivery ? "FREE" : formatMoney(deliveryCost, currency)}\nTotal: ${formatMoney(total, currency)}\n\nPlease confirm availability and delivery details.`;
    const waNumber = normalizeWhatsappNumber(data.settings.whatsapp_number) || "94757561740";
    window.open(
      `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleEnablePush = async () => {
    if (pushBusy) return;
    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
      showNotice("Browser push notifications are not supported on this device.");
      return;
    }
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
    if (!vapidKey) {
      showNotice("Push alerts will activate once VAPID keys are configured by the store.");
      return;
    }

    setPushBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        showNotice("Notification permission was not granted.");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        const applicationServerKey = urlBase64ToUint8Array(vapidKey);
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey.buffer as ArrayBuffer
        });
      }

      const supabase = createClient();
      if (supabase) {
        const payload = subscription.toJSON();
        const { error } = await supabase.from("push_subscriptions").insert({
          endpoint: subscription.endpoint,
          subscription: payload
        });
        if (error && error.code !== "23505") {
          showNotice("Could not save push subscription. Please try again.");
          return;
        }
      }

      setPushSubscribed(true);
      showNotice("Offer alerts enabled! You'll hear about new deals.");
    } catch {
      showNotice("Unable to enable push notifications right now.");
    } finally {
      setPushBusy(false);
    }
  };

  const selectedPricing = selectedProduct
    ? resolveProductPricing(selectedProduct, data.promotions)
    : null;
  const selectedImages =
    selectedProduct && selectedProduct.image_urls.length > 0
      ? selectedProduct.image_urls
      : [FALLBACK_IMAGE];

  return (
    <main>
      <div className="announcement">
        {data.settings.free_delivery_enabled
          ? "Complimentary islandwide delivery available now · Discover the latest collection"
          : "A little beauty, a lot of confidence · Discover the latest collection"}
      </div>

      <header className="header">
        <div className="container header-inner">
          <a href="#" style={{ textDecoration: "none", color: "inherit" }}>
            <div className="brand">
              {data.settings.store_name}
              <small>BEAUTY · STYLE · ACCESSORIES</small>
            </div>
          </a>
          <nav className="nav">
            <a href="#shop" onClick={() => setOffersOnly(false)}>
              Shop All
            </a>
            <a href="#categories">Categories</a>
            <a
              href="#shop"
              onClick={() => {
                setCategory("All Items");
                setOffersOnly(true);
              }}
            >
              Offers
            </a>
            <a href="#about">About</a>
          </nav>
          <button
            className="icon-btn"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping bag"
          >
            <ShoppingBag size={16} />
            Bag ({count})
          </button>
        </div>
      </header>

      <section className="container" style={{ paddingTop: 20 }}>
        <div className="hero">
          <div className="hero-copy">
            <span className="eyebrow">The new season edit</span>
            <h1>
              Find your
              <br />
              everyday glow.
            </h1>
            <p>
              Thoughtful little details. Beautiful accessories. Everyday beauty essentials selected
              to make your style feel like you.
            </p>
            <a className="primary-btn" href="#shop">
              Explore collection <ArrowRight size={14} />
            </a>
          </div>
          <div className="hero-image" role="img" aria-label="Beauty and accessories collection" />
        </div>
      </section>

      <section className="section" id="categories">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Curated for you</span>
              <h2>Shop by category</h2>
            </div>
            <p className="muted">Find the pieces that make your day.</p>
          </div>
          <div className="categories">
            {categoryNames.map((c, i) => (
              <button
                key={c}
                className={`category ${category === c ? "active" : ""}`}
                onClick={() => {
                  setCategory(c);
                  setOffersOnly(false);
                  document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <span>{c}</span>
                <span>{i === 0 ? "Explore everything" : "Discover collection"} ↗</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="shop" style={{ paddingTop: 15 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">The ABC edit</span>
              <h2>
                {offersOnly
                  ? "Special offers"
                  : category === "All Items"
                    ? "All the lovely things"
                    : category}
              </h2>
              <p className="muted">{filtered.length} pieces to discover</p>
            </div>
            <div className="toolbar">
              <button
                type="button"
                className={`icon-btn ${offersOnly ? "active" : ""}`}
                onClick={() => setOffersOnly((prev) => !prev)}
              >
                <Sparkles size={14} />
                {offersOnly ? "Showing Offers" : "Offers Only"}
              </button>
              <div style={{ position: "relative" }}>
                <Search
                  size={16}
                  style={{ position: "absolute", left: 13, top: 14, color: "#a84b6b" }}
                />
                <input
                  className="search"
                  style={{ paddingLeft: 38 }}
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="product-grid">
            {filtered.map(({ product: p, pricing }) => {
              const outOfStock = p.stock_quantity <= 0;
              const thumb = p.image_urls[0] || FALLBACK_IMAGE;
              return (
                <article className="product-card" key={p.id}>
                  <div className="product-photo" onClick={() => openProductModal(p)}>
                    <img src={thumb} alt={p.name} />
                    {outOfStock ? (
                      <span className="tag sold-out">Out of stock</span>
                    ) : (
                      pricing.offerBadge && <span className="tag">{pricing.offerBadge}</span>
                    )}
                  </div>
                  <div className="product-info">
                    <h3 onClick={() => openProductModal(p)}>{p.name}</h3>
                    <div className="muted" style={{ fontSize: 11, marginBottom: 8 }}>
                      {p.category_name || "Collection"}
                    </div>
                    <div className="price">
                      {formatMoney(pricing.effectivePrice, data.settings.currency_code)}
                      {pricing.originalPrice && (
                        <span className="old-price">
                          {formatMoney(pricing.originalPrice, data.settings.currency_code)}
                        </span>
                      )}
                    </div>
                    <p className="muted" style={{ fontSize: 11, minHeight: 34 }}>
                      {p.description}
                    </p>
                    <button
                      className="add-btn"
                      disabled={outOfStock}
                      onClick={() => addToCart(p)}
                    >
                      {outOfStock ? (
                        "Out of stock"
                      ) : (
                        <>
                          Add to bag <Plus size={12} style={{ verticalAlign: "middle" }} />
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <p className="muted" style={{ padding: 40, textAlign: "center" }}>
              No products found. Try another search, category, or clear the offers filter.
            </p>
          )}
        </div>
      </section>

      <section className="container" id="offers">
        <div className="promo">
          <div>
            <span className="eyebrow">A little something special</span>
            <h2>Good things are on offer.</h2>
            <p className="muted">
              Explore selected pieces and limited-time prices in our latest collection.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                setCategory("All Items");
                setOffersOnly(true);
                document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Shop offers <Sparkles size={14} />
            </button>
            <button
              type="button"
              className="secondary-btn"
              disabled={pushBusy || pushSubscribed}
              onClick={handleEnablePush}
            >
              <Bell size={14} />
              {pushSubscribed ? "Offer Alerts On" : pushBusy ? "Enabling..." : "Notify Me"}
            </button>
          </div>
        </div>
      </section>

      <section className="section" id="about">
        <div className="container" style={{ textAlign: "center", maxWidth: 680 }}>
          <span className="eyebrow">Welcome to {data.settings.store_name}</span>
          <h2 style={{ marginBottom: 15 }}>Your style, your choice.</h2>
          <p className="muted">
            From little finishing touches to everyday beauty favourites, {data.settings.store_name}{" "}
            brings together a considered collection made for expressing your own style. Choose your
            favourites and send your order to us directly on WhatsApp.
          </p>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <div className="brand">{data.settings.store_name}</div>
            <p>BEAUTY · STYLE · ACCESSORIES</p>
          </div>
          <div>
            <strong style={{ fontSize: 12, letterSpacing: ".1em" }}>ORDER WITH US</strong>
            <p>
              WhatsApp: {formatDisplayWhatsapp(data.settings.whatsapp_number)}
              <br />
              Sri Lanka · Prices in {data.settings.currency_code}
            </p>
          </div>
          <div>
            <p>
              © {new Date().getFullYear()} {data.settings.store_name}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {notice && (
        <div
          style={{
            position: "fixed",
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#111111",
            color: "#fbd8e6",
            border: "1px solid #f2b8cf",
            padding: "13px 20px",
            zIndex: 75,
            fontSize: 12
          }}
        >
          {notice}
        </div>
      )}

      {selectedProduct && selectedPricing && (
        <>
          <div className="overlay" onClick={() => setSelectedProduct(null)} />
          <div className="modal-shell" role="dialog" aria-modal="true" aria-label={selectedProduct.name}>
            <div className="modal-card">
              <div className="modal-media">
                <img
                  className="modal-main-img"
                  src={selectedImages[activeImageIdx] || selectedImages[0]}
                  alt={selectedProduct.name}
                />
                {selectedImages.length > 1 && (
                  <div className="modal-thumbs">
                    {selectedImages.map((imgUrl, idx) => (
                      <img
                        key={`${imgUrl}-${idx}`}
                        src={imgUrl}
                        alt={`${selectedProduct.name} view ${idx + 1}`}
                        className={`modal-thumb ${idx === activeImageIdx ? "active" : ""}`}
                        onClick={() => setActiveImageIdx(idx)}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-body">
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12
                    }}
                  >
                    <span className="eyebrow">
                      {selectedProduct.category_name || "Collection"}
                    </span>
                    <button
                      className="icon-btn"
                      onClick={() => setSelectedProduct(null)}
                      aria-label="Close product details"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <h2 style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 30, margin: "12px 0 10px" }}>
                    {selectedProduct.name}
                  </h2>
                  <div className="price" style={{ fontSize: 17, marginBottom: 14 }}>
                    {formatMoney(selectedPricing.effectivePrice, data.settings.currency_code)}
                    {selectedPricing.originalPrice && (
                      <span className="old-price">
                        {formatMoney(selectedPricing.originalPrice, data.settings.currency_code)}
                      </span>
                    )}
                    {selectedPricing.offerBadge && (
                      <span className="badge-pill" style={{ marginLeft: 10 }}>
                        {selectedPricing.offerBadge}
                      </span>
                    )}
                  </div>
                  <p className="muted">{selectedProduct.description}</p>
                  {selectedPricing.promotion?.description && (
                    <p className="muted" style={{ fontSize: 12, color: "#a84b6b" }}>
                      Offer: {selectedPricing.promotion.description}
                    </p>
                  )}
                  <p className="muted" style={{ fontSize: 12 }}>
                    {selectedProduct.stock_quantity > 0
                      ? `In stock (${selectedProduct.stock_quantity} available)`
                      : "Currently out of stock"}
                  </p>
                </div>

                <div>
                  {selectedProduct.stock_quantity > 0 && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 14
                      }}
                    >
                      <span className="muted">Quantity</span>
                      <div className="quantity">
                        <button
                          type="button"
                          onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                        >
                          <Minus size={12} />
                        </button>
                        <span>{modalQty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setModalQty((q) => Math.min(selectedProduct.stock_quantity, q + 1))
                          }
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    className="primary-btn"
                    style={{ width: "100%" }}
                    disabled={selectedProduct.stock_quantity <= 0}
                    onClick={() => {
                      addToCart(selectedProduct, modalQty);
                      setSelectedProduct(null);
                    }}
                  >
                    {selectedProduct.stock_quantity <= 0
                      ? "Out of stock"
                      : `Add to bag · ${formatMoney(selectedPricing.effectivePrice * modalQty, data.settings.currency_code)}`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {cartOpen && (
        <>
          <div className="overlay" onClick={() => setCartOpen(false)} />
          <aside className="cart-panel" aria-label="Shopping bag">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <span className="eyebrow">Your selection</span>
                <h2 style={{ fontFamily: "Georgia,serif", fontWeight: 400, margin: "8px 0" }}>
                  Shopping bag ({count})
                </h2>
              </div>
              <button
                className="icon-btn"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping bag"
              >
                <X size={17} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: "auto" }}>
              {cart.length === 0 ? (
                <p className="muted" style={{ paddingTop: 25 }}>
                  Your bag is waiting for something lovely.
                </p>
              ) : (
                cart.map((l) => {
                  const { effectivePrice } = resolveProductPricing(l.product, data.promotions);
                  return (
                    <div className="cart-row" key={l.product.id}>
                      <div style={{ flex: 1 }}>
                        <strong>{l.product.name}</strong>
                        <div className="muted" style={{ marginTop: 5 }}>
                          {formatMoney(effectivePrice, data.settings.currency_code)} each
                        </div>
                        <div className="quantity" style={{ marginTop: 10 }}>
                          <button
                            type="button"
                            onClick={() => changeQty(l.product.id, -1)}
                            aria-label={`Decrease quantity for ${l.product.name}`}
                          >
                            <Minus size={12} />
                          </button>
                          <span>{l.quantity}</span>
                          <button
                            type="button"
                            onClick={() => changeQty(l.product.id, 1)}
                            aria-label={`Increase quantity for ${l.product.name}`}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                      <strong>
                        {formatMoney(effectivePrice * l.quantity, data.settings.currency_code)}
                      </strong>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ borderTop: "1px solid #f4dde6", paddingTop: 17 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  marginBottom: 10
                }}
              >
                <span>Subtotal</span>
                <strong>{formatMoney(subtotal, data.settings.currency_code)}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  marginBottom: 10
                }}
              >
                <span>Delivery</span>
                <strong>
                  {cart.length === 0
                    ? formatMoney(data.settings.delivery_fee, data.settings.currency_code)
                    : freeDelivery
                      ? "FREE"
                      : formatMoney(deliveryCost, data.settings.currency_code)}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 15,
                  marginBottom: 18
                }}
              >
                <strong>Total</strong>
                <strong>
                  {formatMoney(
                    cart.length === 0 ? 0 : total,
                    data.settings.currency_code
                  )}
                </strong>
              </div>
              <button
                className="primary-btn"
                style={{ width: "100%" }}
                disabled={!cart.length}
                onClick={orderViaWhatsapp}
              >
                <MessageCircle size={16} /> Order via WhatsApp
              </button>
              <p className="muted" style={{ fontSize: 10, textAlign: "center" }}>
                Your selected items and quantities will be included in the WhatsApp message. Final
                availability is confirmed by the store.
              </p>
            </div>
          </aside>
        </>
      )}
    </main>
  );
}
