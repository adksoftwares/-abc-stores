"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { resolveProductPricing } from "@/lib/pricing";
import { useStore } from "@/components/StoreProvider";
import ProductCard from "@/components/ProductCard";

export default function ShopView({ initialCategory = "All Items" }: { initialCategory?: string }) {
  const { data } = useStore();
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState("");
  const [offersOnly, setOffersOnly] = useState(false);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const categoryNames = useMemo(
    () => ["All Items", ...data.categories.map((c) => c.name)],
    [data.categories]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.products.filter((product) => {
      const pricing = resolveProductPricing(product, data.promotions);
      const matchesCategory = category === "All Items" || product.category_name === category;
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        (product.category_name || "").toLowerCase().includes(query);
      const matchesOffer = !offersOnly || pricing.hasOffer;
      return matchesCategory && matchesSearch && matchesOffer;
    });
  }, [data.products, data.promotions, category, search, offersOnly]);

  return (
    <main className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">The ABC edit</span>
            <h2>{category === "All Items" ? "Shop All" : category}</h2>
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

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 28 }}>
          {categoryNames.map((name) => (
            <button
              key={name}
              type="button"
              className={`icon-btn ${category === name ? "active" : ""}`}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="product-grid">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="muted" style={{ padding: 40, textAlign: "center" }}>
            No products found. Try another search, category, or clear the offers filter.
          </p>
        )}
      </div>
    </main>
  );
}
