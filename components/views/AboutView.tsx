"use client";

import Link from "next/link";
import { ArrowRight, MessageCircle, Sparkles, Truck } from "lucide-react";
import { formatMoney, normalizeWhatsappNumber } from "@/lib/pricing";
import { formatDisplayWhatsapp, useStore } from "@/components/StoreProvider";

export default function AboutView() {
  const { data } = useStore();
  const waNumber = normalizeWhatsappNumber(data.settings.whatsapp_number) || "94757561740";

  return (
    <main className="section">
      <div className="container">
        <div className="promo" style={{ marginBottom: 44 }}>
          <div style={{ maxWidth: 640 }}>
            <span className="eyebrow">Welcome to {data.settings.store_name}</span>
            <h2>Your style, your choice.</h2>
            <p className="muted">
              From little finishing touches to everyday beauty favourites, {data.settings.store_name}{" "}
              brings together a considered collection made for expressing your own style. Choose
              your favourites and send your order to us directly on WhatsApp.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="primary-btn"
            >
              <MessageCircle size={14} /> Chat on WhatsApp
            </a>
            <Link href="/shop" className="secondary-btn">
              Explore shop <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="about-pillars">
          <div className="about-card">
            <Sparkles size={20} style={{ color: "#a84b6b" }} />
            <h3>Curated Beauty &amp; Accessories</h3>
            <p className="muted">
              Thoughtfully selected rings, earrings, bracelets, and everyday cosmetics designed to
              elevate your daily routine.
            </p>
          </div>
          <div className="about-card">
            <MessageCircle size={20} style={{ color: "#a84b6b" }} />
            <h3>Direct WhatsApp Ordering</h3>
            <p className="muted">
              Build your cart online and send your order straight to{" "}
              <strong>{formatDisplayWhatsapp(data.settings.whatsapp_number)}</strong> for personal
              confirmation.
            </p>
          </div>
          <div className="about-card">
            <Truck size={20} style={{ color: "#a84b6b" }} />
            <h3>Islandwide Delivery</h3>
            <p className="muted">
              Standard delivery is{" "}
              <strong>
                {data.settings.free_delivery_enabled
                  ? "FREE"
                  : formatMoney(data.settings.delivery_fee, data.settings.currency_code)}
              </strong>{" "}
              across Sri Lanka, with free delivery on eligible offer campaigns.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
