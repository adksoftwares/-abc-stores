"use client";

import Link from "next/link";
import { ArrowRight, Bell, Sparkles } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import ProductCard from "@/components/ProductCard";

export default function HomeView() {
  const { data, pushSubscribed, pushBusy, handleEnablePush } = useStore();
  const featured = data.products.slice(0, 4);

  return (
    <main>
      <section className="container" style={{ paddingTop: 20 }}>
        <div className="hero">
          <div className="hero-copy">
            <span className="eyebrow">The new season edit</span>
            <h1>
              Find your
              <br />
              everyday glow.
            </h1>
            <p>
              Thoughtful little details. Beautiful accessories. Everyday beauty essentials selected
              to make your style feel like you.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link className="primary-btn" href="/shop">
                Explore collection <ArrowRight size={14} />
              </Link>
              <Link className="secondary-btn" href="/offers">
                View offers <Sparkles size={14} />
              </Link>
            </div>
          </div>
          <div className="hero-image" role="img" aria-label="Beauty and accessories collection" />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Curated for you</span>
              <h2>Shop by category</h2>
            </div>
            <Link href="/categories" className="secondary-btn">
              All categories <ArrowRight size={13} />
            </Link>
          </div>
          <div className="categories">
            <Link href="/shop" className="category" style={{ textDecoration: "none" }}>
              <span>All Items</span>
              <span>Explore everything ↗</span>
            </Link>
            {data.categories.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${encodeURIComponent(c.name)}`}
                className="category"
                style={{ textDecoration: "none" }}
              >
                <span>{c.name}</span>
                <span>Discover collection ↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 15 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Featured edit</span>
              <h2>Loved right now</h2>
              <p className="muted">Hand-picked beauty &amp; accessory highlights</p>
            </div>
            <Link href="/shop" className="secondary-btn">
              Shop all ({data.products.length}) <ArrowRight size={13} />
            </Link>
          </div>
          <div className="product-grid">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 72 }}>
        <div className="promo">
          <div>
            <span className="eyebrow">A little something special</span>
            <h2>Good things are on offer.</h2>
            <p className="muted">
              Explore selected pieces and limited-time prices in our latest collection.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link className="primary-btn" href="/offers">
              Shop offers <Sparkles size={14} />
            </Link>
            <button
              type="button"
              className="secondary-btn"
              disabled={pushBusy || pushSubscribed}
              onClick={handleEnablePush}
            >
              <Bell size={14} />
              {pushSubscribed ? "Offer Alerts On" : pushBusy ? "Enabling..." : "Notify Me"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
