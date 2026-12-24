"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function CategoriesView() {
  const { data } = useStore();

  return (
    <main className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">Curated collections</span>
            <h2>Categories</h2>
            <p className="muted">Choose a category to explore matching pieces in the shop.</p>
          </div>
          <Link href="/shop" className="primary-btn">
            View all products <ArrowRight size={14} />
          </Link>
        </div>

        <div className="category-page-grid">
          <Link href="/shop" className="category-detail-card">
            <div>
              <span className="eyebrow">Full Catalogue</span>
              <h3>All Items</h3>
              <p className="muted">
                Browse the complete {data.settings.store_name} beauty and accessories edit.
              </p>
            </div>
            <div className="category-card-foot">
              <span>{data.products.length} products</span>
              <span>Shop all ↗</span>
            </div>
          </Link>

          {data.categories.map((cat) => {
            const count = data.products.filter((p) => p.category_name === cat.name).length;
            return (
              <Link
                key={cat.id}
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="category-detail-card"
              >
                <div>
                  <span className="eyebrow">Collection</span>
                  <h3>{cat.name}</h3>
                  <p className="muted">
                    Explore curated {cat.name.toLowerCase()} handpicked for everyday style.
                  </p>
                </div>
                <div className="category-card-foot">
                  <span>
                    {count} {count === 1 ? "product" : "products"}
                  </span>
                  <span>Explore {cat.name} ↗</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
