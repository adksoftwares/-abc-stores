import StoreProvider from "@/components/StoreProvider";
import { getStorefrontData } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const data = await getStorefrontData();
  return <StoreProvider data={data}>{children}</StoreProvider>;
}
