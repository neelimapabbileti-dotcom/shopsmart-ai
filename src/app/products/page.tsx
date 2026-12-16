import { Suspense } from "react";
import { ProductRouteContent } from "@/components/product-route-content";

export default function ProductsPage() {
  return (
    <Suspense fallback={<main className="page-main"><div className="loading-state" role="status">Loading products...</div></main>}>
      <ProductRouteContent />
    </Suspense>
  );
}
