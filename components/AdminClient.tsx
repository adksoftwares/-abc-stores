"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Package,
  Pencil,
  Plus,
  Settings,
  Tags,
  Trash2,
  Truck,
  Upload
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatMoney, normalizeWhatsappNumber, slugify } from "@/lib/pricing";
import { DEFAULT_STORE_SETTINGS } from "@/lib/sample-data";
import type { Category, Product, Promotion, StoreSettings } from "@/lib/types";

type AdminSection =
  | "Overview"
  | "Products"
  | "Categories"
  | "Offers & promotions"
  | "Delivery settings"
  | "Store settings";

const SECTIONS: { label: AdminSection; icon: typeof LayoutDashboard }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Products", icon: Package },
  { label: "Categories", icon: Tags },
  { label: "Offers & promotions", icon: Bell },
  { label: "Delivery settings", icon: Truck },
  { label: "Store settings", icon: Settings }
];

type ProductFormState = {
  id?: string;
  name: string;
  slug: string;
  category_id: string;
  description: string;
  price: string;
  compare_at_price: string;
  stock_quantity: string;
  image_urls: string[];
  is_active: boolean;
  is_featured: boolean;
};

type CategoryFormState = {
  id?: string;
  name: string;
  slug: string;
  sort_order: string;
  active: boolean;
};

type PromotionFormState = {
  id?: string;
  title: string;
  description: string;
  targetType: "store" | "product" | "category";
  product_id: string;
  category_id: string;
  discount_percent: string;
  fixed_price: string;
  free_delivery: boolean;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
};

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: "",
  slug: "",
  category_id: "",
  description: "",
  price: "",
  compare_at_price: "",
  stock_quantity: "10",
  image_urls: [],
  is_active: true,
  is_featured: false
};

const EMPTY_CATEGORY_FORM: CategoryFormState = {
  name: "",
  slug: "",
  sort_order: "0",
  active: true
};

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function createEmptyPromotionForm(): PromotionFormState {
  return {
    title: "",
    description: "",
    targetType: "store",
    product_id: "",
    category_id: "",
    discount_percent: "",
    fixed_price: "",
    free_delivery: false,
    starts_at: toLocalDatetimeInput(new Date().toISOString()),
    ends_at: "",
    is_active: true
  };
}

export default function AdminClient() {
  const configured = isSupabaseConfigured();
  const supabase = useMemo(() => createClient(), []);

  const [authLoading, setAuthLoading] = useState(configured);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [isAdmin, setIsAdmin] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [section, setSection] = useState<AdminSection>("Overview");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [pushCount, setPushCount] = useState(0);
  const [dataLoading, setDataLoading] = useState(false);

  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(EMPTY_CATEGORY_FORM);
  const [promoForm, setPromoForm] = useState<PromotionFormState>(createEmptyPromotionForm);
  const [saving, setSaving] = useState(false);

  const notify = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
  };

  const loadAdminData = useCallback(async () => {
    if (!supabase) return;
    setDataLoading(true);
    try {
      const [catRes, prodRes, promoRes, settingsRes, pushRes] = await Promise.all([
        supabase.from("categories").select("*").order("sort_order", { ascending: true }),
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("promotions").select("*").order("created_at", { ascending: false }),
        supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("push_subscriptions").select("id", { count: "exact", head: true })
      ]);

      if (catRes.error) throw catRes.error;
      if (prodRes.error) throw prodRes.error;
      if (promoRes.error) throw promoRes.error;

      const loadedCategories: Category[] = catRes.data ?? [];
      setCategories(loadedCategories);
      const catMap = new Map(loadedCategories.map((c) => [c.id, c.name]));

      setProducts(
        (prodRes.data ?? []).map((p: Product) => ({
          ...p,
          price: Number(p.price),
          compare_at_price: p.compare_at_price !== null ? Number(p.compare_at_price) : null,
          image_urls: Array.isArray(p.image_urls) ? p.image_urls : [],
          category_name: p.category_id ? catMap.get(p.category_id) ?? "Unassigned" : "Unassigned"
        }))
      );

      setPromotions(
        (promoRes.data ?? []).map((pr: Promotion) => ({
          ...pr,
          discount_percent: pr.discount_percent !== null ? Number(pr.discount_percent) : null,
          fixed_price: pr.fixed_price !== null ? Number(pr.fixed_price) : null
        }))
      );

      if (settingsRes.data) {
        setSettings({
          ...settingsRes.data,
          delivery_fee: Number(settingsRes.data.delivery_fee)
        });
      }

      setPushCount(pushRes.count ?? 0);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to load admin data.");
    } finally {
      setDataLoading(false);
    }
  }, [supabase]);

  const checkSessionAndAdmin = useCallback(async () => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user ?? null;
      if (!user) {
        setUserId(null);
        setUserEmail("");
        setIsAdmin(false);
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? "");

      const { data: adminRow, error } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        setIsAdmin(false);
        notify("err", error.message);
        return;
      }

      const authorized = Boolean(adminRow);
      setIsAdmin(authorized);
      if (authorized) {
        await loadAdminData();
      }
    } finally {
      setAuthLoading(false);
    }
  }, [supabase, loadAdminData]);

  useEffect(() => {
    if (!supabase) return;
    checkSessionAndAdmin();
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(() => {
      checkSessionAndAdmin();
    });
    return () => subscription.unsubscribe();
  }, [supabase, checkSessionAndAdmin]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      notify(
        "err",
        "Supabase authentication is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }
    setAuthBusy(true);
    setFeedback(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setAuthBusy(false);
    if (error) {
      notify("err", error.message);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserId(null);
    setIsAdmin(false);
    setFeedback(null);
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!supabase || !files || files.length === 0) return;
    setUploadingImage(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(filePath, file, { upsert: false });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(filePath);
        if (urlData?.publicUrl) {
          uploaded.push(urlData.publicUrl);
        }
      }
      setProductForm((prev) => ({ ...prev, image_urls: [...prev.image_urls, ...uploaded] }));
      notify("ok", `Uploaded ${uploaded.length} image(s) to storage.`);
    } catch (err) {
      notify(
        "err",
        err instanceof Error
          ? err.message
          : "Image upload failed. Verify the product-images storage bucket migration is applied."
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const priceNum = Number(productForm.price);
    const compareNum = productForm.compare_at_price.trim()
      ? Number(productForm.compare_at_price)
      : null;
    const stockNum = Math.max(0, Math.floor(Number(productForm.stock_quantity) || 0));

    if (!productForm.name.trim() || Number.isNaN(priceNum) || priceNum < 0) {
      notify("err", "Enter a valid product name and non-negative price.");
      return;
    }
    if (compareNum !== null && (Number.isNaN(compareNum) || compareNum < priceNum)) {
      notify("err", "Compare-at price must be greater than or equal to the selling price.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: productForm.name.trim(),
        slug: slugify(productForm.slug || productForm.name) || `product-${Date.now()}`,
        category_id: productForm.category_id || null,
        description: productForm.description.trim(),
        price: priceNum,
        compare_at_price: compareNum,
        stock_quantity: stockNum,
        image_urls: productForm.image_urls,
        is_active: productForm.is_active,
        is_featured: productForm.is_featured
      };

      const { error } = productForm.id
        ? await supabase.from("products").update(payload).eq("id", productForm.id)
        : await supabase.from("products").insert(payload);

      if (error) throw error;
      setProductForm(EMPTY_PRODUCT_FORM);
      notify("ok", productForm.id ? "Product updated." : "Product created.");
      await loadAdminData();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not save product.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!supabase || !window.confirm("Delete this product permanently?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", "Product deleted.");
    await loadAdminData();
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !categoryForm.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: categoryForm.name.trim(),
        slug: slugify(categoryForm.slug || categoryForm.name) || `cat-${Date.now()}`,
        sort_order: Number(categoryForm.sort_order) || 0,
        active: categoryForm.active
      };
      const { error } = categoryForm.id
        ? await supabase.from("categories").update(payload).eq("id", categoryForm.id)
        : await supabase.from("categories").insert(payload);

      if (error) throw error;
      setCategoryForm(EMPTY_CATEGORY_FORM);
      notify("ok", categoryForm.id ? "Category updated." : "Category created.");
      await loadAdminData();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!supabase || !window.confirm("Delete this category? Products in it will become unassigned."))
      return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", "Category deleted.");
    await loadAdminData();
  };

  const handleSavePromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !promoForm.title.trim()) return;
    if (promoForm.targetType === "product" && !promoForm.product_id) {
      notify("err", "Select a target product.");
      return;
    }
    if (promoForm.targetType === "category" && !promoForm.category_id) {
      notify("err", "Select a target category.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: promoForm.title.trim(),
        description: promoForm.description.trim(),
        product_id: promoForm.targetType === "product" ? promoForm.product_id : null,
        category_id: promoForm.targetType === "category" ? promoForm.category_id : null,
        discount_percent: promoForm.discount_percent.trim()
          ? Number(promoForm.discount_percent)
          : null,
        fixed_price: promoForm.fixed_price.trim() ? Number(promoForm.fixed_price) : null,
        free_delivery: promoForm.free_delivery,
        starts_at: promoForm.starts_at
          ? new Date(promoForm.starts_at).toISOString()
          : new Date().toISOString(),
        ends_at: promoForm.ends_at ? new Date(promoForm.ends_at).toISOString() : null,
        is_active: promoForm.is_active
      };

      const { error } = promoForm.id
        ? await supabase.from("promotions").update(payload).eq("id", promoForm.id)
        : await supabase.from("promotions").insert(payload);

      if (error) throw error;
      setPromoForm(createEmptyPromotionForm());
      notify("ok", promoForm.id ? "Promotion updated." : "Promotion created.");
      await loadAdminData();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not save promotion.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePromotion = async (id: string) => {
    if (!supabase || !window.confirm("Delete this promotion?")) return;
    const { error } = await supabase.from("promotions").delete().eq("id", id);
    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", "Promotion deleted.");
    await loadAdminData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    try {
      const payload = {
        id: 1,
        store_name: settings.store_name.trim() || "ABC STORES",
        whatsapp_number: normalizeWhatsappNumber(settings.whatsapp_number) || "94757561740",
        delivery_fee: Math.max(0, Number(settings.delivery_fee) || 0),
        free_delivery_enabled: settings.free_delivery_enabled,
        currency_code: settings.currency_code.trim().toUpperCase() || "LKR"
      };
      const { error } = await supabase.from("store_settings").upsert(payload, { onConflict: "id" });
      if (error) throw error;
      notify("ok", "Store settings saved.");
      await loadAdminData();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  const activeProductsCount = products.filter((p) => p.is_active).length;
  const outOfStockCount = products.filter((p) => p.stock_quantity <= 0).length;
  const activePromosCount = promotions.filter((p) => p.is_active).length;

  return (
    <main className="admin-wrap">
      <div className="container">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 28,
            gap: 12,
            flexWrap: "wrap"
          }}
        >
          <Link href="/" className="brand" style={{ textDecoration: "none", color: "#111111" }}>
            {settings.store_name}
          </Link>
          <Link href="/" className="muted" style={{ textDecoration: "none" }}>
            ← View storefront
          </Link>
        </div>

        {authLoading ? (
          <div className="admin-card" style={{ maxWidth: 440, margin: "60px auto", padding: 35 }}>
            <p className="muted">Checking administrator session...</p>
          </div>
        ) : !userId || !configured ? (
          <div className="admin-card" style={{ maxWidth: 460, margin: "60px auto", padding: 35 }}>
            <div
              style={{
                width: 48,
                height: 48,
                background: "#fdeef4",
                display: "grid",
                placeItems: "center",
                marginBottom: 22
              }}
            >
              <LockKeyhole size={20} />
            </div>
            <span className="eyebrow">Store management</span>
            <h1 style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 34, margin: "9px 0" }}>
              Admin sign in
            </h1>
            <p className="muted">
              Sign in with your authorized {settings.store_name} administrator account.
            </p>
            <form onSubmit={handleSignIn}>
              <label className="muted" style={{ display: "block" }}>
                Email address
                <input
                  className="form-field"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                />
              </label>
              <label className="muted" style={{ display: "block", marginTop: 16 }}>
                Password
                <input
                  className="form-field"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                />
              </label>
              <button className="primary-btn" style={{ width: "100%", marginTop: 22 }} disabled={authBusy}>
                {authBusy ? "Signing in..." : "Sign in securely"}
              </button>
            </form>
            {feedback && (
              <p
                className="muted"
                style={{
                  fontSize: 12,
                  marginTop: 16,
                  color: feedback.type === "err" ? "#8b2d25" : "#1f5130"
                }}
              >
                {feedback.text}
              </p>
            )}
            {!configured && (
              <p className="muted" style={{ fontSize: 11, marginTop: 16 }}>
                Connect Supabase by copying <code>.env.example</code> to <code>.env.local</code> and
                adding <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
              </p>
            )}
          </div>
        ) : !isAdmin ? (
          <div className="admin-card" style={{ maxWidth: 540, margin: "60px auto", padding: 35 }}>
            <span className="eyebrow">Access required</span>
            <h1 style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 30, margin: "9px 0" }}>
              Account not authorized
            </h1>
            <p className="muted">
              Signed in as <strong>{userEmail || userId}</strong>, which is not listed in{" "}
              <code>public.admin_users</code> yet.
            </p>
            <p className="muted" style={{ fontSize: 12 }}>
              To authorize this user in Supabase SQL Editor, run:
            </p>
            <pre
              style={{
                background: "#fff7fa",
                padding: 12,
                fontSize: 11,
                overflowX: "auto",
                border: "1px solid #f2d4df"
              }}
            >{`insert into public.admin_users (user_id) values ('${userId}');`}</pre>
            <button className="secondary-btn" onClick={handleSignOut} style={{ marginTop: 14 }}>
              <LogOut size={14} /> Sign out
            </button>
          </div>
        ) : (
          <div className="admin-grid">
            <aside className="admin-card">
              <span className="eyebrow">Workspace</span>
              <h2 style={{ fontFamily: "Georgia,serif", fontWeight: 400, margin: "8px 0 4px" }}>
                ABC Admin
              </h2>
              <p className="muted" style={{ fontSize: 11, marginTop: 0, wordBreak: "break-all" }}>
                {userEmail}
              </p>
              {SECTIONS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    setSection(s.label);
                    setFeedback(null);
                  }}
                  className="add-btn"
                  style={{
                    justifyContent: "flex-start",
                    gap: 8,
                    background: section === s.label ? "#111111" : "transparent",
                    color: section === s.label ? "#fbd8e6" : "#111111"
                  }}
                >
                  <s.icon size={14} />
                  {s.label}
                </button>
              ))}
              <button
                type="button"
                className="add-btn"
                style={{ justifyContent: "flex-start", gap: 8 }}
                onClick={handleSignOut}
              >
                <LogOut size={14} />
                Sign out
              </button>
            </aside>

            <section className="admin-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <div>
                  <span className="eyebrow">{settings.store_name} / ADMIN</span>
                  <h1 style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 32, margin: "6px 0 0" }}>
                    {section}
                  </h1>
                </div>
                {dataLoading && <span className="muted">Syncing...</span>}
              </div>

              {feedback && (
                <div
                  style={{
                    marginTop: 16,
                    padding: "11px 14px",
                    fontSize: 12,
                    background: feedback.type === "err" ? "#f9e9e7" : "#e7f3ea",
                    color: feedback.type === "err" ? "#7d2922" : "#1f5130",
                    border: `1px solid ${feedback.type === "err" ? "#e9c5c1" : "#c5dfcb"}`
                  }}
                >
                  {feedback.text}
                </div>
              )}

              {section === "Overview" && (
                <div style={{ marginTop: 22 }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                      gap: 14
                    }}
                  >
                    <div className="admin-card" style={{ padding: 18 }}>
                      <span className="eyebrow">Products</span>
                      <div style={{ fontSize: 28, fontFamily: "Georgia,serif", marginTop: 8 }}>
                        {activeProductsCount} / {products.length}
                      </div>
                      <div className="muted" style={{ fontSize: 11 }}>
                        Active / Total ({outOfStockCount} out of stock)
                      </div>
                    </div>
                    <div className="admin-card" style={{ padding: 18 }}>
                      <span className="eyebrow">Categories</span>
                      <div style={{ fontSize: 28, fontFamily: "Georgia,serif", marginTop: 8 }}>
                        {categories.length}
                      </div>
                      <div className="muted" style={{ fontSize: 11 }}>
                        {categories.filter((c) => c.active).length} active on storefront
                      </div>
                    </div>
                    <div className="admin-card" style={{ padding: 18 }}>
                      <span className="eyebrow">Promotions</span>
                      <div style={{ fontSize: 28, fontFamily: "Georgia,serif", marginTop: 8 }}>
                        {activePromosCount}
                      </div>
                      <div className="muted" style={{ fontSize: 11 }}>
                        Active offer campaigns
                      </div>
                    </div>
                    <div className="admin-card" style={{ padding: 18 }}>
                      <span className="eyebrow">Push Subscribers</span>
                      <div style={{ fontSize: 28, fontFamily: "Georgia,serif", marginTop: 8 }}>
                        {pushCount}
                      </div>
                      <div className="muted" style={{ fontSize: 11 }}>
                        Delivery:{" "}
                        {settings.free_delivery_enabled
                          ? "FREE"
                          : formatMoney(settings.delivery_fee, settings.currency_code)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {section === "Products" && (
                <div style={{ marginTop: 22, display: "grid", gap: 28 }}>
                  <form
                    onSubmit={handleSaveProduct}
                    style={{ background: "#fff7fa", padding: 20, border: "1px solid #f2d4df" }}
                  >
                    <h3 style={{ fontFamily: "Georgia,serif", fontWeight: 400, marginTop: 0 }}>
                      {productForm.id ? "Edit product" : "Add new product"}
                    </h3>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                        gap: 14
                      }}
                    >
                      <label className="muted">
                        Product name *
                        <input
                          className="form-field"
                          required
                          value={productForm.name}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              name: e.target.value,
                              slug: prev.id ? prev.slug : slugify(e.target.value)
                            }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Slug
                        <input
                          className="form-field"
                          value={productForm.slug}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, slug: e.target.value }))
                          }
                          placeholder="auto-generated-from-name"
                        />
                      </label>
                      <label className="muted">
                        Category
                        <select
                          className="form-field"
                          value={productForm.category_id}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, category_id: e.target.value }))
                          }
                        >
                          <option value="">Unassigned</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="muted">
                        Price ({settings.currency_code}) *
                        <input
                          className="form-field"
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={productForm.price}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, price: e.target.value }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Compare-at price
                        <input
                          className="form-field"
                          type="number"
                          min="0"
                          step="0.01"
                          value={productForm.compare_at_price}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              compare_at_price: e.target.value
                            }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Stock quantity *
                        <input
                          className="form-field"
                          type="number"
                          min="0"
                          required
                          value={productForm.stock_quantity}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, stock_quantity: e.target.value }))
                          }
                        />
                      </label>
                    </div>

                    <label className="muted" style={{ display: "block", marginTop: 14 }}>
                      Description
                      <textarea
                        className="form-field"
                        rows={2}
                        value={productForm.description}
                        onChange={(e) =>
                          setProductForm((prev) => ({ ...prev, description: e.target.value }))
                        }
                      />
                    </label>

                    <div style={{ marginTop: 14 }}>
                      <span className="muted">Product images</span>
                      <div style={{ display: "flex", gap: 8, marginTop: 7, flexWrap: "wrap" }}>
                        <input
                          className="form-field"
                          style={{ marginTop: 0, flex: 1, minWidth: 220 }}
                          placeholder="Paste image URL (https://...)"
                          value={imageUrlInput}
                          onChange={(e) => setImageUrlInput(e.target.value)}
                        />
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => {
                            const url = imageUrlInput.trim();
                            if (!url) return;
                            setProductForm((prev) => ({
                              ...prev,
                              image_urls: [...prev.image_urls, url]
                            }));
                            setImageUrlInput("");
                          }}
                        >
                          <Plus size={14} /> Add URL
                        </button>
                        <label className="secondary-btn" style={{ cursor: "pointer" }}>
                          <Upload size={14} /> {uploadingImage ? "Uploading..." : "Upload files"}
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            hidden
                            disabled={uploadingImage}
                            onChange={(e) => handleUploadImages(e.target.files)}
                          />
                        </label>
                      </div>
                      {productForm.image_urls.length > 0 && (
                        <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                          {productForm.image_urls.map((url, idx) => (
                            <div key={`${url}-${idx}`} style={{ position: "relative" }}>
                              <img
                                src={url}
                                alt={`Preview ${idx + 1}`}
                                style={{
                                  width: 64,
                                  height: 64,
                                  objectFit: "cover",
                                  border: "1px solid #ddd"
                                }}
                              />
                              <button
                                type="button"
                                aria-label="Remove image"
                                onClick={() =>
                                  setProductForm((prev) => ({
                                    ...prev,
                                    image_urls: prev.image_urls.filter((_, i) => i !== idx)
                                  }))
                                }
                                style={{
                                  position: "absolute",
                                  top: -6,
                                  right: -6,
                                  width: 20,
                                  height: 20,
                                  borderRadius: "50%",
                                  border: 0,
                                  background: "#111111",
                                  color: "#fbd8e6",
                                  cursor: "pointer",
                                  fontSize: 11
                                }}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 20, marginTop: 14, flexWrap: "wrap" }}>
                      <label className="muted" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input
                          type="checkbox"
                          checked={productForm.is_active}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, is_active: e.target.checked }))
                          }
                        />
                        Active (visible in storefront)
                      </label>
                      <label className="muted" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input
                          type="checkbox"
                          checked={productForm.is_featured}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, is_featured: e.target.checked }))
                          }
                        />
                        Featured
                      </label>
                    </div>

                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button type="submit" className="primary-btn" disabled={saving}>
                        {saving ? "Saving..." : productForm.id ? "Update product" : "Create product"}
                      </button>
                      {productForm.id && (
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => setProductForm(EMPTY_PRODUCT_FORM)}
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={{ overflowX: "auto" }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Stock</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="muted">
                              No products in Supabase yet. Add your first product above.
                            </td>
                          </tr>
                        ) : (
                          products.map((p) => (
                            <tr key={p.id}>
                              <td>
                                <strong>{p.name}</strong>
                                <div className="muted" style={{ fontSize: 11 }}>
                                  /{p.slug}
                                </div>
                              </td>
                              <td>{p.category_name}</td>
                              <td>
                                {formatMoney(p.price, settings.currency_code)}
                                {p.compare_at_price && (
                                  <div className="muted" style={{ fontSize: 11, textDecoration: "line-through" }}>
                                    {formatMoney(p.compare_at_price, settings.currency_code)}
                                  </div>
                                )}
                              </td>
                              <td>{p.stock_quantity}</td>
                              <td>
                                <span className={`badge-pill ${p.is_active ? "ok" : "off"}`}>
                                  {p.is_active ? "Active" : "Hidden"}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: "flex", gap: 8 }}>
                                  <button
                                    type="button"
                                    className="icon-btn"
                                    onClick={() =>
                                      setProductForm({
                                        id: p.id,
                                        name: p.name,
                                        slug: p.slug,
                                        category_id: p.category_id ?? "",
                                        description: p.description,
                                        price: String(p.price),
                                        compare_at_price:
                                          p.compare_at_price !== null ? String(p.compare_at_price) : "",
                                        stock_quantity: String(p.stock_quantity),
                                        image_urls: p.image_urls,
                                        is_active: p.is_active,
                                        is_featured: p.is_featured
                                      })
                                    }
                                    aria-label={`Edit ${p.name}`}
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="icon-btn"
                                    onClick={() => handleDeleteProduct(p.id)}
                                    aria-label={`Delete ${p.name}`}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {section === "Categories" && (
                <div style={{ marginTop: 22, display: "grid", gap: 24 }}>
                  <form
                    onSubmit={handleSaveCategory}
                    style={{ background: "#fff7fa", padding: 20, border: "1px solid #f2d4df" }}
                  >
                    <h3 style={{ fontFamily: "Georgia,serif", fontWeight: 400, marginTop: 0 }}>
                      {categoryForm.id ? "Edit category" : "Add category"}
                    </h3>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: 14
                      }}
                    >
                      <label className="muted">
                        Name *
                        <input
                          className="form-field"
                          required
                          value={categoryForm.name}
                          onChange={(e) =>
                            setCategoryForm((prev) => ({
                              ...prev,
                              name: e.target.value,
                              slug: prev.id ? prev.slug : slugify(e.target.value)
                            }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Slug
                        <input
                          className="form-field"
                          value={categoryForm.slug}
                          onChange={(e) =>
                            setCategoryForm((prev) => ({ ...prev, slug: e.target.value }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Sort order
                        <input
                          className="form-field"
                          type="number"
                          value={categoryForm.sort_order}
                          onChange={(e) =>
                            setCategoryForm((prev) => ({ ...prev, sort_order: e.target.value }))
                          }
                        />
                      </label>
                    </div>
                    <label
                      className="muted"
                      style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}
                    >
                      <input
                        type="checkbox"
                        checked={categoryForm.active}
                        onChange={(e) =>
                          setCategoryForm((prev) => ({ ...prev, active: e.target.checked }))
                        }
                      />
                      Active
                    </label>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button type="submit" className="primary-btn" disabled={saving}>
                        {saving ? "Saving..." : categoryForm.id ? "Update category" : "Create category"}
                      </button>
                      {categoryForm.id && (
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => setCategoryForm(EMPTY_CATEGORY_FORM)}
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={{ overflowX: "auto" }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Slug</th>
                          <th>Order</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categories.map((c) => (
                          <tr key={c.id}>
                            <td>
                              <strong>{c.name}</strong>
                            </td>
                            <td>/{c.slug}</td>
                            <td>{c.sort_order}</td>
                            <td>
                              <span className={`badge-pill ${c.active ? "ok" : "off"}`}>
                                {c.active ? "Active" : "Hidden"}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: 8 }}>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  onClick={() =>
                                    setCategoryForm({
                                      id: c.id,
                                      name: c.name,
                                      slug: c.slug,
                                      sort_order: String(c.sort_order),
                                      active: c.active
                                    })
                                  }
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  onClick={() => handleDeleteCategory(c.id)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {section === "Offers & promotions" && (
                <div style={{ marginTop: 22, display: "grid", gap: 24 }}>
                  <form
                    onSubmit={handleSavePromotion}
                    style={{ background: "#fff7fa", padding: 20, border: "1px solid #f2d4df" }}
                  >
                    <h3 style={{ fontFamily: "Georgia,serif", fontWeight: 400, marginTop: 0 }}>
                      {promoForm.id ? "Edit promotion" : "Create promotion"}
                    </h3>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: 14
                      }}
                    >
                      <label className="muted">
                        Title / Badge *
                        <input
                          className="form-field"
                          required
                          placeholder="e.g. 20% OFF or Weekend Special"
                          value={promoForm.title}
                          onChange={(e) =>
                            setPromoForm((prev) => ({ ...prev, title: e.target.value }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Applies to
                        <select
                          className="form-field"
                          value={promoForm.targetType}
                          onChange={(e) =>
                            setPromoForm((prev) => ({
                              ...prev,
                              targetType: e.target.value as PromotionFormState["targetType"]
                            }))
                          }
                        >
                          <option value="store">All products (Store-wide)</option>
                          <option value="category">Specific category</option>
                          <option value="product">Specific product</option>
                        </select>
                      </label>
                      {promoForm.targetType === "product" && (
                        <label className="muted">
                          Product *
                          <select
                            className="form-field"
                            value={promoForm.product_id}
                            onChange={(e) =>
                              setPromoForm((prev) => ({ ...prev, product_id: e.target.value }))
                            }
                          >
                            <option value="">Choose product...</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      {promoForm.targetType === "category" && (
                        <label className="muted">
                          Category *
                          <select
                            className="form-field"
                            value={promoForm.category_id}
                            onChange={(e) =>
                              setPromoForm((prev) => ({ ...prev, category_id: e.target.value }))
                            }
                          >
                            <option value="">Choose category...</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <label className="muted">
                        Discount % (optional)
                        <input
                          className="form-field"
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={promoForm.discount_percent}
                          onChange={(e) =>
                            setPromoForm((prev) => ({
                              ...prev,
                              discount_percent: e.target.value
                            }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Fixed promo price (optional)
                        <input
                          className="form-field"
                          type="number"
                          min="0"
                          step="0.01"
                          value={promoForm.fixed_price}
                          onChange={(e) =>
                            setPromoForm((prev) => ({ ...prev, fixed_price: e.target.value }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Starts at
                        <input
                          className="form-field"
                          type="datetime-local"
                          value={promoForm.starts_at}
                          onChange={(e) =>
                            setPromoForm((prev) => ({ ...prev, starts_at: e.target.value }))
                          }
                        />
                      </label>
                      <label className="muted">
                        Ends at (optional)
                        <input
                          className="form-field"
                          type="datetime-local"
                          value={promoForm.ends_at}
                          onChange={(e) =>
                            setPromoForm((prev) => ({ ...prev, ends_at: e.target.value }))
                          }
                        />
                      </label>
                    </div>

                    <label className="muted" style={{ display: "block", marginTop: 14 }}>
                      Description
                      <input
                        className="form-field"
                        value={promoForm.description}
                        onChange={(e) =>
                          setPromoForm((prev) => ({ ...prev, description: e.target.value }))
                        }
                      />
                    </label>

                    <div style={{ display: "flex", gap: 20, marginTop: 14, flexWrap: "wrap" }}>
                      <label className="muted" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input
                          type="checkbox"
                          checked={promoForm.free_delivery}
                          onChange={(e) =>
                            setPromoForm((prev) => ({ ...prev, free_delivery: e.target.checked }))
                          }
                        />
                        Includes Free Delivery
                      </label>
                      <label className="muted" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input
                          type="checkbox"
                          checked={promoForm.is_active}
                          onChange={(e) =>
                            setPromoForm((prev) => ({ ...prev, is_active: e.target.checked }))
                          }
                        />
                        Active
                      </label>
                    </div>

                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button type="submit" className="primary-btn" disabled={saving}>
                        {saving ? "Saving..." : promoForm.id ? "Update promotion" : "Create promotion"}
                      </button>
                      {promoForm.id && (
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => setPromoForm(createEmptyPromotionForm())}
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={{ overflowX: "auto" }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Scope</th>
                          <th>Benefit</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {promotions.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="muted">
                              No promotions created yet.
                            </td>
                          </tr>
                        ) : (
                          promotions.map((pr) => {
                            const scopeLabel = pr.product_id
                              ? products.find((p) => p.id === pr.product_id)?.name || "Product"
                              : pr.category_id
                                ? categories.find((c) => c.id === pr.category_id)?.name || "Category"
                                : "Store-wide";
                            const benefitParts = [
                              pr.discount_percent ? `${pr.discount_percent}% off` : null,
                              pr.fixed_price !== null
                                ? `Fixed ${formatMoney(pr.fixed_price, settings.currency_code)}`
                                : null,
                              pr.free_delivery ? "Free delivery" : null
                            ].filter(Boolean);

                            return (
                              <tr key={pr.id}>
                                <td>
                                  <strong>{pr.title}</strong>
                                  {pr.description && (
                                    <div className="muted" style={{ fontSize: 11 }}>
                                      {pr.description}
                                    </div>
                                  )}
                                </td>
                                <td>{scopeLabel}</td>
                                <td>{benefitParts.join(" · ") || "Badge only"}</td>
                                <td>
                                  <span className={`badge-pill ${pr.is_active ? "ok" : "off"}`}>
                                    {pr.is_active ? "Active" : "Paused"}
                                  </span>
                                </td>
                                <td>
                                  <div style={{ display: "flex", gap: 8 }}>
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      onClick={() =>
                                        setPromoForm({
                                          id: pr.id,
                                          title: pr.title,
                                          description: pr.description,
                                          targetType: pr.product_id
                                            ? "product"
                                            : pr.category_id
                                              ? "category"
                                              : "store",
                                          product_id: pr.product_id ?? "",
                                          category_id: pr.category_id ?? "",
                                          discount_percent:
                                            pr.discount_percent !== null
                                              ? String(pr.discount_percent)
                                              : "",
                                          fixed_price:
                                            pr.fixed_price !== null ? String(pr.fixed_price) : "",
                                          free_delivery: pr.free_delivery,
                                          starts_at: toLocalDatetimeInput(pr.starts_at),
                                          ends_at: toLocalDatetimeInput(pr.ends_at),
                                          is_active: pr.is_active
                                        })
                                      }
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      onClick={() => handleDeletePromotion(pr.id)}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {section === "Delivery settings" && (
                <form onSubmit={handleSaveSettings} style={{ marginTop: 22, maxWidth: 460 }}>
                  <label className="muted" style={{ display: "block" }}>
                    Standard delivery fee ({settings.currency_code})
                    <input
                      className="form-field"
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={settings.delivery_fee}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, delivery_fee: Number(e.target.value) }))
                      }
                    />
                  </label>
                  <label
                    className="muted"
                    style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 16 }}
                  >
                    <input
                      type="checkbox"
                      checked={settings.free_delivery_enabled}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          free_delivery_enabled: e.target.checked
                        }))
                      }
                    />
                    Enable store-wide free delivery
                  </label>
                  <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
                    Storefront cart preview:{" "}
                    <strong>
                      {settings.free_delivery_enabled
                        ? "FREE"
                        : formatMoney(settings.delivery_fee, settings.currency_code)}
                    </strong>
                  </p>
                  <button type="submit" className="primary-btn" style={{ marginTop: 16 }} disabled={saving}>
                    {saving ? "Saving..." : "Save delivery settings"}
                  </button>
                </form>
              )}

              {section === "Store settings" && (
                <form onSubmit={handleSaveSettings} style={{ marginTop: 22, maxWidth: 460 }}>
                  <label className="muted" style={{ display: "block" }}>
                    Store name
                    <input
                      className="form-field"
                      required
                      value={settings.store_name}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, store_name: e.target.value }))
                      }
                    />
                  </label>
                  <label className="muted" style={{ display: "block", marginTop: 14 }}>
                    WhatsApp order number (digits with country code)
                    <input
                      className="form-field"
                      required
                      value={settings.whatsapp_number}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, whatsapp_number: e.target.value }))
                      }
                    />
                  </label>
                  <label className="muted" style={{ display: "block", marginTop: 14 }}>
                    Currency code
                    <input
                      className="form-field"
                      required
                      maxLength={5}
                      value={settings.currency_code}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, currency_code: e.target.value }))
                      }
                    />
                  </label>
                  <button type="submit" className="primary-btn" style={{ marginTop: 18 }} disabled={saving}>
                    {saving ? "Saving..." : "Save store settings"}
                  </button>
                </form>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
