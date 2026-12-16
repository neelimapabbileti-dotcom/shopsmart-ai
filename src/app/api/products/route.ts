import { NextRequest } from "next/server";
import { apiError, apiResponse } from "@/lib/server/api-response";
import { categories } from "@/data/products";
import { getCatalogProducts } from "@/lib/server/product-catalog";

const sortOptions = new Set(["popular", "price-low", "price-high", "rating"]);

function readPrice(value: string | null, label: string) {
  if (value === null || value === "") return { value: null, error: null };
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { value: null, error: `${label} must be a non-negative number.` };
  }
  return { value: parsed, error: null };
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const category = params.get("category") ?? "All";
  const sort = params.get("sort") ?? "popular";
  const minimumRatingValue = params.get("minimumRating") ?? "0";
  const minimumPrice = readPrice(params.get("minPrice"), "Minimum price");
  const maximumPrice = readPrice(params.get("maxPrice"), "Maximum price");
  const minimumRating = Number(minimumRatingValue);

  if (minimumPrice.error) return apiError(minimumPrice.error, 400);
  if (maximumPrice.error) return apiError(maximumPrice.error, 400);
  if (!Number.isFinite(minimumRating) || minimumRating < 0 || minimumRating > 5) {
    return apiError("Minimum rating must be between 0 and 5.", 400);
  }
  if (!sortOptions.has(sort)) {
    return apiError("The requested sort order is not supported.", 400);
  }
  if (category !== "All" && !categories.includes(category)) {
    return apiError("The requested category was not found.", 400);
  }

  const query = (params.get("search") ?? "").trim().toLocaleLowerCase();
  const matchingProducts = getCatalogProducts().filter((product) => (
    (category === "All" || product.category === category) &&
    (!query || product.name.toLocaleLowerCase().includes(query)) &&
    (minimumPrice.value === null || product.price >= minimumPrice.value) &&
    (maximumPrice.value === null || product.price <= maximumPrice.value) &&
    product.rating >= minimumRating
  ));

  switch (sort) {
    case "price-low":
      matchingProducts.sort((a, b) => a.price - b.price);
      break;
    case "price-high":
      matchingProducts.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      matchingProducts.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    default:
      matchingProducts.sort((a, b) => b.reviewCount - a.reviewCount);
  }

  return apiResponse({ products: matchingProducts, total: matchingProducts.length });
}
