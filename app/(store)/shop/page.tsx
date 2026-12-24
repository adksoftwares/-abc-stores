import ShopView from "@/components/views/ShopView";

export default function ShopPage({
  searchParams
}: {
  searchParams?: { category?: string };
}) {
  const initialCategory =
    typeof searchParams?.category === "string" && searchParams.category.trim()
      ? searchParams.category
      : "All Items";
  return <ShopView initialCategory={initialCategory} />;
}
