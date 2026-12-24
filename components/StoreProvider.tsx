"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageCircle,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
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

export function formatDisplayWhatsapp(raw: string): string {
  const digits = normalizeWhatsappNumber(raw);
  if (digits.length === 11 && digits.startsWith("94")) {
    return `+${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return digits ? `+${digits}` : "+94 75 756 1740";
}

interface StoreContextValue {
  data: StorefrontData;
  cart: CartLine[];
  count: number;
  addToCart: (product: Product, qty?: number) => void;
  openProductModal: (product: Product) => void;
  openCart: () => void;
  pushSubscribed: boolean;
  pushBusy: boolean;
  handleEnablePush: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}

const NAV_LINKS = [
  { href: "/shop", label: "Shop All" },
  { href: "/categories", label: "Categories" },
  { href: "/offers", label: "Offers" },
  { href: "/about", label: "About" }
];

export default function StoreProvider({
  data,
  children
}: {
  data: StorefrontData;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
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
      showNotice(`${product.name} added to your cart`);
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
    showNotice(`${product.name} added to your cart`);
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

  const removeFromCart = (id: string, name: string) => {
    setCart((old) => old.filter((l) => l.product.id !== id));
    showNotice(`${name} removed from your cart`);
  };

  const clearCart = () => {
    setCart([]);
    showNotice("Your shopping cart has been cleared");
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
    <StoreContext.Provider
      value={{
        data,
        cart,
        count,
        addToCart,
        openProductModal,
        openCart: () => setCartOpen(true),
        pushSubscribed,
        pushBusy,
        handleEnablePush
      }}
    >
      <div className="site-shell">
        <div className="announcement">
          {data.settings.free_delivery_enabled
            ? "Complimentary islandwide delivery available now · Discover the latest collection"
            : "A little beauty, a lot of confidence · Discover the latest collection"}
        </div>

        <header className="header">
          <div className="container header-inner">
            <Link href="/" style={{ textDecoration: "none", color: "inherit" }}>
              <div className="brand">
                {data.settings.store_name}
                <small>BEAUTY · STYLE · ACCESSORIES</small>
              </div>
            </Link>
            <nav className="nav" aria-label="Primary navigation">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={pathname === item.href ? "active" : ""}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <button
              className="icon-btn"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping cart"
            >
              <ShoppingCart size={16} />
              Cart ({count})
            </button>
          </div>
          <nav className="mobile-nav" aria-label="Mobile navigation">
            <Link href="/" className={pathname === "/" ? "active" : ""}>
              Home
            </Link>
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={pathname === item.href ? "active" : ""}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <div style={{ flex: 1 }}>{children}</div>

        <footer className="footer">
          <div className="container footer-inner">
            <div>
              <div className="brand">{data.settings.store_name}</div>
              <p>BEAUTY · STYLE · ACCESSORIES</p>
            </div>
            <div>
              <strong style={{ fontSize: 12, letterSpacing: ".1em" }}>EXPLORE</strong>
              <p style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                <Link href="/shop" style={{ color: "inherit", textDecoration: "none" }}>
                  Shop All
                </Link>
                <Link href="/categories" style={{ color: "inherit", textDecoration: "none" }}>
                  Categories
                </Link>
                <Link href="/offers" style={{ color: "inherit", textDecoration: "none" }}>
                  Offers
                </Link>
                <Link href="/about" style={{ color: "inherit", textDecoration: "none" }}>
                  About
                </Link>
              </p>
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
            <div
              className="modal-shell"
              role="dialog"
              aria-modal="true"
              aria-label={selectedProduct.name}
            >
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
                    <h2
                      style={{
                        fontFamily: "Georgia,serif",
                        fontWeight: 400,
                        fontSize: 30,
                        margin: "12px 0 10px"
                      }}
                    >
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
                        : `Add to cart · ${formatMoney(selectedPricing.effectivePrice * modalQty, data.settings.currency_code)}`}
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
            <aside className="cart-panel" aria-label="Shopping cart">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span className="eyebrow">Your selection</span>
                  <h2 style={{ fontFamily: "Georgia,serif", fontWeight: 400, margin: "8px 0" }}>
                    Shopping cart ({count})
                  </h2>
                </div>
                <button
                  className="icon-btn"
                  onClick={() => setCartOpen(false)}
                  aria-label="Close shopping cart"
                >
                  <X size={17} />
                </button>
              </div>

              <div style={{ flex: 1, overflowY: "auto" }}>
                {cart.length === 0 ? (
                  <p className="muted" style={{ paddingTop: 25 }}>
                    Your cart is waiting for something lovely.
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
                        <div
                          style={{
                            textAlign: "right",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            alignItems: "flex-end",
                            gap: 8
                          }}
                        >
                          <strong>
                            {formatMoney(effectivePrice * l.quantity, data.settings.currency_code)}
                          </strong>
                          <button
                            type="button"
                            onClick={() => removeFromCart(l.product.id, l.product.name)}
                            aria-label={`Remove ${l.product.name}`}
                            style={{
                              background: "transparent",
                              border: 0,
                              padding: 0,
                              cursor: "pointer",
                              color: "#a84b6b",
                              fontSize: 11,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4
                            }}
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        </div>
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
                    {formatMoney(cart.length === 0 ? 0 : total, data.settings.currency_code)}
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
                {cart.length > 0 && (
                  <button
                    type="button"
                    className="secondary-btn"
                    style={{ width: "100%", marginTop: 10 }}
                    onClick={clearCart}
                  >
                    <Trash2 size={14} /> Cancel &amp; clear cart
                  </button>
                )}
                <p className="muted" style={{ fontSize: 10, textAlign: "center" }}>
                  Your selected items and quantities will be included in the WhatsApp message. Final
                  availability is confirmed by the store.
                </p>
              </div>
            </aside>
          </>
        )}
      </div>
    </StoreContext.Provider>
  );
}
