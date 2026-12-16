import { Suspense } from "react";
import { ProductDetail } from "@/components/product-detail";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <main className="page-main">
          <section className="content-page product-detail-page">
            <div className="loading-state" role="status">Loading product details...</div>
          </section>
        </main>
      }
    >
      <ProductPageContent params={params} />
    </Suspense>
  );
}

async function ProductPageContent({ params }: ProductPageProps) {
  const { id } = await params;
  return <ProductDetail key={id} productId={id} />;
}
