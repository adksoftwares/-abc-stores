import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ABC STORES | Beauty, Style & Accessories",
  description: "Discover beauty essentials and accessories at ABC STORES. Browse the collection and order directly through WhatsApp."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
