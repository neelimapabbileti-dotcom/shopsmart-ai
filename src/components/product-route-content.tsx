"use client";

import { useSearchParams } from "next/navigation";
import { ProductCatalog } from "@/components/product-catalog";

export function ProductRouteContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") ?? "";
  const initialCategory = searchParams.get("category") ?? "All";

  return (
    <ProductCatalog
      key={`${initialSearch}|${initialCategory}`}
      initialSearch={initialSearch}
      initialCategory={initialCategory}
    />
  );
}
