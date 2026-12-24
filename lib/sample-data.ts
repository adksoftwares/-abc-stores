import type { Category, Product, Promotion, StoreSettings, StorefrontData } from "./types";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 1,
  store_name: "ABC STORES",
  whatsapp_number: "94757561740",
  delivery_fee: 350,
  free_delivery_enabled: false,
  currency_code: "LKR"
};

export const SAMPLE_CATEGORIES: Category[] = [
  { id: "cat-rings", name: "Rings", slug: "rings", sort_order: 1, active: true },
  { id: "cat-earrings", name: "Earrings", slug: "earrings", sort_order: 2, active: true },
  { id: "cat-bracelets", name: "Bracelets", slug: "bracelets", sort_order: 3, active: true },
  { id: "cat-cosmetics", name: "Cosmetics", slug: "cosmetics", sort_order: 4, active: true }
];

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    category_id: "cat-rings",
    category_name: "Rings",
    name: "Golden Aura Ring",
    slug: "golden-aura-ring",
    description: "A delicate statement ring with a timeless golden finish.",
    price: 1850,
    compare_at_price: 2300,
    image_urls: [
      "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 12,
    is_active: true,
    is_featured: true
  },
  {
    id: "prod-2",
    category_id: "cat-earrings",
    category_name: "Earrings",
    name: "Pearl Drop Earrings",
    slug: "pearl-drop-earrings",
    description: "Elegant pearl-inspired drops for everyday and occasion wear.",
    price: 1450,
    compare_at_price: null,
    image_urls: [
      "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 15,
    is_active: true,
    is_featured: false
  },
  {
    id: "prod-3",
    category_id: "cat-bracelets",
    category_name: "Bracelets",
    name: "Classic Charm Bracelet",
    slug: "classic-charm-bracelet",
    description: "A refined bracelet designed to complement every look.",
    price: 2200,
    compare_at_price: 2600,
    image_urls: [
      "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 8,
    is_active: true,
    is_featured: true
  },
  {
    id: "prod-4",
    category_id: "cat-cosmetics",
    category_name: "Cosmetics",
    name: "Glow Essentials Set",
    slug: "glow-essentials-set",
    description: "A curated beauty set for your daily glow.",
    price: 3250,
    compare_at_price: null,
    image_urls: [
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 10,
    is_active: true,
    is_featured: true
  },
  {
    id: "prod-5",
    category_id: "cat-earrings",
    category_name: "Earrings",
    name: "Minimal Gold Hoops",
    slug: "minimal-gold-hoops",
    description: "Lightweight hoops with a clean, modern silhouette.",
    price: 1250,
    compare_at_price: null,
    image_urls: [
      "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 18,
    is_active: true,
    is_featured: false
  },
  {
    id: "prod-6",
    category_id: "cat-rings",
    category_name: "Rings",
    name: "Rose Gold Stack Ring",
    slug: "rose-gold-stack-ring",
    description: "A subtle stackable ring with a warm rose-gold tone.",
    price: 1650,
    compare_at_price: null,
    image_urls: [
      "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 14,
    is_active: true,
    is_featured: false
  },
  {
    id: "prod-7",
    category_id: "cat-bracelets",
    category_name: "Bracelets",
    name: "Everyday Shine Bracelet",
    slug: "everyday-shine-bracelet",
    description: "An easy-to-style bracelet for a polished finish.",
    price: 1950,
    compare_at_price: null,
    image_urls: [
      "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 9,
    is_active: true,
    is_featured: false
  },
  {
    id: "prod-8",
    category_id: "cat-cosmetics",
    category_name: "Cosmetics",
    name: "Velvet Matte Lip Color",
    slug: "velvet-matte-lip-color",
    description: "A rich, comfortable matte finish.",
    price: 980,
    compare_at_price: 1200,
    image_urls: [
      "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=900&q=85"
    ],
    stock_quantity: 20,
    is_active: true,
    is_featured: false
  }
];

export const SAMPLE_PROMOTIONS: Promotion[] = [
  {
    id: "promo-1",
    title: "20% OFF",
    description: "Limited-time savings on the Golden Aura Ring.",
    product_id: "prod-1",
    category_id: null,
    discount_percent: null,
    fixed_price: null,
    free_delivery: false,
    starts_at: "2026-01-01T00:00:00.000Z",
    ends_at: null,
    is_active: true
  },
  {
    id: "promo-2",
    title: "SPECIAL PRICE",
    description: "Special price on the Classic Charm Bracelet.",
    product_id: "prod-3",
    category_id: null,
    discount_percent: null,
    fixed_price: null,
    free_delivery: false,
    starts_at: "2026-01-01T00:00:00.000Z",
    ends_at: null,
    is_active: true
  }
];

export const SAMPLE_STOREFRONT_DATA: StorefrontData = {
  categories: SAMPLE_CATEGORIES,
  products: SAMPLE_PRODUCTS,
  promotions: SAMPLE_PROMOTIONS,
  settings: DEFAULT_STORE_SETTINGS,
  source: "sample"
};
