import type {
  CartLine,
  Product,
  Promotion,
  ResolvedPricing,
  StoreSettings
} from "./types";

export function formatMoney(amount: number, currencyCode = "LKR"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Number.isInteger(safe)
    ? safe.toLocaleString("en-LK")
    : safe.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currencyCode === "LKR" ? `Rs. ${formatted}` : `${currencyCode} ${formatted}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeWhatsappNumber(value: string): string {
  return value.replace(/[^\d]/g, "");
}

export function isPromotionCurrentlyActive(promo: Promotion, now = new Date()): boolean {
  if (!promo.is_active) return false;
  const startsAt = Date.parse(promo.starts_at);
  if (!Number.isNaN(startsAt) && startsAt > now.getTime()) return false;
  if (promo.ends_at) {
    const endsAt = Date.parse(promo.ends_at);
    if (!Number.isNaN(endsAt) && endsAt <= now.getTime()) return false;
  }
  return true;
}

function getPromotionDiscountedPrice(basePrice: number, promo: Promotion): number {
  if (promo.fixed_price !== null && promo.fixed_price !== undefined) {
    return Math.max(0, Math.min(basePrice, Number(promo.fixed_price)));
  }
  if (promo.discount_percent !== null && promo.discount_percent !== undefined) {
    const pct = Math.min(100, Math.max(0, Number(promo.discount_percent)));
    return Math.round(basePrice * (1 - pct / 100) * 100) / 100;
  }
  return basePrice;
}

function getPromotionScopeRank(promo: Promotion, product: Product): number {
  if (promo.product_id === product.id) return 3;
  if (promo.category_id && promo.category_id === product.category_id) return 2;
  if (promo.product_id === null && promo.category_id === null) return 1;
  return 0;
}

export function resolveProductPricing(
  product: Product,
  promotions: Promotion[],
  now = new Date()
): ResolvedPricing {
  const basePrice = Number(product.price);
  const matching = promotions
    .filter((promo) => isPromotionCurrentlyActive(promo, now))
    .map((promo) => ({
      promo,
      rank: getPromotionScopeRank(promo, product),
      candidatePrice: getPromotionDiscountedPrice(basePrice, promo)
    }))
    .filter((entry) => entry.rank > 0)
    .sort((a, b) => {
      if (b.rank !== a.rank) return b.rank - a.rank;
      if (a.candidatePrice !== b.candidatePrice) return a.candidatePrice - b.candidatePrice;
      return (b.promo.free_delivery ? 1 : 0) - (a.promo.free_delivery ? 1 : 0);
    });

  const best = matching[0] ?? null;
  const effectivePrice = best ? best.candidatePrice : basePrice;
  const compareAt =
    product.compare_at_price !== null && product.compare_at_price !== undefined
      ? Number(product.compare_at_price)
      : null;

  let originalPrice: number | null = null;
  if (effectivePrice < basePrice) {
    originalPrice = compareAt && compareAt > basePrice ? compareAt : basePrice;
  } else if (compareAt && compareAt > effectivePrice) {
    originalPrice = compareAt;
  }

  let offerBadge: string | null = null;
  if (best) {
    if (best.promo.discount_percent && Number(best.promo.discount_percent) > 0) {
      offerBadge = `${Number(best.promo.discount_percent)}% OFF`;
    } else if (best.promo.fixed_price !== null && best.promo.fixed_price < basePrice) {
      offerBadge = best.promo.title || "SPECIAL PRICE";
    } else if (best.promo.free_delivery) {
      offerBadge = best.promo.title || "FREE DELIVERY";
    } else if (best.promo.title) {
      offerBadge = best.promo.title;
    }
  }
  if (!offerBadge && originalPrice && originalPrice > effectivePrice) {
    const pct = Math.round(((originalPrice - effectivePrice) / originalPrice) * 100);
    offerBadge = pct >= 5 ? `${pct}% OFF` : "SALE";
  }

  return {
    effectivePrice,
    originalPrice,
    offerBadge,
    promotion: best?.promo ?? null,
    hasOffer: Boolean(offerBadge || (originalPrice && originalPrice > effectivePrice))
  };
}

export function calculateCartTotals(
  cart: CartLine[],
  settings: StoreSettings,
  promotions: Promotion[],
  now = new Date()
) {
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cart.reduce((sum, line) => {
    const { effectivePrice } = resolveProductPricing(line.product, promotions, now);
    return sum + effectivePrice * line.quantity;
  }, 0);

  const activeFreeDeliveryPromo = promotions.some((promo) => {
    if (!promo.free_delivery || !isPromotionCurrentlyActive(promo, now)) return false;
    if (promo.product_id === null && promo.category_id === null) return cart.length > 0;
    return cart.some(
      (line) =>
        line.product.id === promo.product_id ||
        (promo.category_id !== null && line.product.category_id === promo.category_id)
    );
  });

  const freeDelivery =
    cart.length > 0 && (settings.free_delivery_enabled || activeFreeDeliveryPromo);
  const deliveryCost = cart.length === 0 || freeDelivery ? 0 : Number(settings.delivery_fee);
  const total = subtotal + deliveryCost;

  return { count, subtotal, freeDelivery, deliveryCost, total };
}
