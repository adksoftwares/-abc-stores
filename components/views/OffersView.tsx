"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Bell } from "lucide-react";
import { resolveProductPricing } from "@/lib/pricing";
import { useStore } from "@/components/StoreProvider";
import ProductCard from "@/components/ProductCard";

export default function OffersView() {
  const { data, pushSubscribed, pushBusy, handleEnablePush } = useStore();

  const offerProducts = useMemo(
    () =>
      data.products.filter((product) => resolveProductPricing(product, data.promotions).hasOffer),
    [data.products, data.promotions]
  );

  return (
    <main className="section">
      <div className="container">
        <div className="promo" style={{ marginBottom: 44 }}>
          <div>
            <span className="eyebrow">A little something special</span>
            <h2>Special Offers &amp; Deals</h2>
            <p className="muted">
              Limited-time markdowns and featured savings across our beauty &amp; accessories edit.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              className="primary-btn"
              disabled={pushBusy || pushSubscribed}
              onClick={handleEnablePush}
            >
              <Bell size={14} />
              {pushSubscribed ? "Offer Alerts On" : pushBusy ? "Enabling..." : "Notify Me of Offers"}
            </button>
            <Link href="/shop" className="secondary-btn">
              Browse all products <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="section-head">
          <div>
            <span className="eyebrow">Active savings</span>
            <h2>On offer now</h2>
            <p className="muted">{offerProducts.length} pieces currently on offer</p>
          </div>
        </div>

        <div className="product-grid">
          {offerProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {offerProducts.length === 0 && (
          <p className="muted" style={{ padding: 40, textAlign: "center" }}>
            No active offers at the moment. Check back soon or enable offer alerts above!
          </p>
        )}
      </div>
    </main>
  );
}
