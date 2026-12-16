import { NextRequest } from "next/server";
import { products } from "@/data/products";
import { apiError, apiResponse, readJsonObject, reportApiFailure } from "@/lib/server/api-response";
import { attachIdentityCookies, resolveIdentity } from "@/lib/server/identity";
import {
  addWishlistItem,
  getWishlist,
  removeWishlistItem,
  replaceWishlist,
} from "@/lib/server/shop-store";

const productIds = new Set(products.map((product) => product.id));

export async function GET(request: NextRequest) {
  try {
    const identity = resolveIdentity(request);
    return attachIdentityCookies(
      apiResponse({ productIds: getWishlist(identity.ownerId) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/wishlist GET", error);
  }
}

export async function POST(request: NextRequest) {
  const identity = resolveIdentity(request);
  const body = await readJsonObject(request);
  if (!body || typeof body.productId !== "string" || !productIds.has(body.productId)) {
    return attachIdentityCookies(apiError("A valid product ID is required.", 400), identity);
  }
  try {
    return attachIdentityCookies(
      apiResponse({ productIds: addWishlistItem(identity.ownerId, body.productId) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/wishlist POST", error);
  }
}

export async function PUT(request: NextRequest) {
  const identity = resolveIdentity(request);
  const body = await readJsonObject(request);
  if (
    !body ||
    !Array.isArray(body.productIds) ||
    body.productIds.length > products.length ||
    !body.productIds.every((id) => typeof id === "string" && productIds.has(id)) ||
    new Set(body.productIds).size !== body.productIds.length
  ) {
    return attachIdentityCookies(apiError("The wishlist contents are invalid.", 400), identity);
  }
  try {
    return attachIdentityCookies(
      apiResponse({ productIds: replaceWishlist(identity.ownerId, body.productIds as string[]) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/wishlist PUT", error);
  }
}

export async function DELETE(request: NextRequest) {
  const identity = resolveIdentity(request);
  const body = await readJsonObject(request);
  if (!body || typeof body.productId !== "string" || !productIds.has(body.productId)) {
    return attachIdentityCookies(apiError("A valid product ID is required.", 400), identity);
  }
  try {
    return attachIdentityCookies(
      apiResponse({ productIds: removeWishlistItem(identity.ownerId, body.productId) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/wishlist DELETE", error);
  }
}
