"use client";

import { Plus } from "lucide-react";
import { formatMoney, resolveProductPricing } from "@/lib/pricing";
import { useStore } from "@/components/StoreProvider";
import type { Product } from "@/lib/types";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85";

export default function ProductCard({ product }: { product: Product }) {
  const { data, addToCart, openProductModal } = useStore();
  const pricing = resolveProductPricing(product, data.promotions);
  const outOfStock = product.stock_quantity <= 0;
  const thumb = product.image_urls[0] || FALLBACK_IMAGE;

  return (
    <article className="product-card">
      <div className="product-photo" onClick={() => openProductModal(product)}>
        <img src={thumb} alt={product.name} />
        {outOfStock ? (
          <span className="tag sold-out">Out of stock</span>
        ) : (
          pricing.offerBadge && <span className="tag">{pricing.offerBadge}</span>
        )}
      </div>
      <div className="product-info">
        <h3 onClick={() => openProductModal(product)}>{product.name}</h3>
        <div className="muted" style={{ fontSize: 11, marginBottom: 8 }}>
          {product.category_name || "Collection"}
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
          {product.description}
        </p>
        <button className="add-btn" disabled={outOfStock} onClick={() => addToCart(product)}>
          {outOfStock ? (
            "Out of stock"
          ) : (
            <>
              Add to cart <Plus size={12} style={{ verticalAlign: "middle" }} />
            </>
          )}
        </button>
      </div>
    </article>
  );
}
