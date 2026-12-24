import { createClient } from "./supabase/server";
import {
  DEFAULT_STORE_SETTINGS,
  SAMPLE_CATEGORIES,
  SAMPLE_PRODUCTS,
  SAMPLE_PROMOTIONS,
  SAMPLE_STOREFRONT_DATA
} from "./sample-data";
import type { Category, Product, Promotion, StoreSettings, StorefrontData } from "./types";

export async function getStorefrontData(): Promise<StorefrontData> {
  const supabase = createClient();
  if (!supabase) {
    return SAMPLE_STOREFRONT_DATA;
  }

  try {
    const [categoriesRes, productsRes, promotionsRes, settingsRes] = await Promise.all([
      supabase.from("categories").select("*").eq("active", true).order("sort_order", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase.from("promotions").select("*").eq("is_active", true).order("created_at", { ascending: false }),
      supabase.from("store_settings").select("*").eq("id", 1).maybeSingle()
    ]);

    if (categoriesRes.error || productsRes.error) {
      return SAMPLE_STOREFRONT_DATA;
    }

    const categories: Category[] =
      categoriesRes.data && categoriesRes.data.length > 0 ? categoriesRes.data : SAMPLE_CATEGORIES;

    const categoryById = new Map(categories.map((c) => [c.id, c.name]));

    const rawProducts = productsRes.data ?? [];
    const products: Product[] =
      rawProducts.length > 0
        ? rawProducts.map((p) => ({
            ...p,
            price: Number(p.price),
            compare_at_price: p.compare_at_price !== null ? Number(p.compare_at_price) : null,
            image_urls: Array.isArray(p.image_urls) ? p.image_urls : [],
            category_name: p.category_id ? categoryById.get(p.category_id) ?? "Collection" : "Collection"
          }))
        : SAMPLE_PRODUCTS;

    const promotions: Promotion[] =
      !promotionsRes.error && promotionsRes.data
        ? promotionsRes.data.map((pr) => ({
            ...pr,
            discount_percent: pr.discount_percent !== null ? Number(pr.discount_percent) : null,
            fixed_price: pr.fixed_price !== null ? Number(pr.fixed_price) : null
          }))
        : rawProducts.length > 0
          ? []
          : SAMPLE_PROMOTIONS;

    const settings: StoreSettings =
      !settingsRes.error && settingsRes.data
        ? {
            ...settingsRes.data,
            delivery_fee: Number(settingsRes.data.delivery_fee)
          }
        : DEFAULT_STORE_SETTINGS;

    return {
      categories,
      products,
      promotions,
      settings,
      source: rawProducts.length > 0 ? "supabase" : "sample"
    };
  } catch {
    return SAMPLE_STOREFRONT_DATA;
  }
}
