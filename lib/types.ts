export interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  active: boolean;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  category_name?: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  image_urls: string[];
  stock_quantity: number;
  is_active: boolean;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  product_id: string | null;
  category_id: string | null;
  discount_percent: number | null;
  fixed_price: number | null;
  free_delivery: boolean;
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface StoreSettings {
  id: number;
  store_name: string;
  whatsapp_number: string;
  delivery_fee: number;
  free_delivery_enabled: boolean;
  currency_code: string;
  updated_at?: string;
}

export interface StorefrontData {
  categories: Category[];
  products: Product[];
  promotions: Promotion[];
  settings: StoreSettings;
  source: "supabase" | "sample";
}

export interface ResolvedPricing {
  effectivePrice: number;
  originalPrice: number | null;
  offerBadge: string | null;
  promotion: Promotion | null;
  hasOffer: boolean;
}

export interface CartLine {
  product: Product;
  quantity: number;
}
