import { apiError, apiResponse, reportApiFailure } from "@/lib/server/api-response";
import { getCatalogProductById } from "@/lib/server/product-catalog";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const product = getCatalogProductById(id);
    return product
      ? apiResponse({ product })
      : apiError("Product not found.", 404);
  } catch (error) {
    return reportApiFailure("/api/products/[id] GET", error);
  }
}
