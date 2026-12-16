import { NextRequest } from "next/server";
import { products } from "@/data/products";
import { apiError, apiResponse, readJsonObject, reportApiFailure } from "@/lib/server/api-response";
import { attachIdentityCookies, resolveIdentity } from "@/lib/server/identity";
import {
  addCartItem,
  getCart,
  removeCartItem,
  replaceCart,
  setCartItemQuantity,
  type StoredCartItem,
} from "@/lib/server/shop-store";

const productIds = new Set(products.map((product) => product.id));

function validCartItems(value: unknown): value is StoredCartItem[] {
  if (!Array.isArray(value) || value.length > products.length) return false;
  const seen = new Set<string>();
  return value.every((item) => {
    if (!item || typeof item !== "object") return false;
    const record = item as Record<string, unknown>;
    if (
      typeof record.productId !== "string" ||
      !productIds.has(record.productId) ||
      typeof record.quantity !== "number" ||
      !Number.isInteger(record.quantity) ||
      record.quantity < 1 ||
      seen.has(record.productId)
    ) {
      return false;
    }
    const product = products.find((entry) => entry.id === record.productId);
    if (!product || record.quantity > product.stock) return false;
    seen.add(record.productId);
    return true;
  });
}

export async function GET(request: NextRequest) {
  try {
    const identity = resolveIdentity(request);
    return attachIdentityCookies(
      apiResponse({ items: getCart(identity.ownerId) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/cart GET", error);
  }
}

export async function POST(request: NextRequest) {
  const identity = resolveIdentity(request);
  const body = await readJsonObject(request);
  if (!body || typeof body.productId !== "string" || !productIds.has(body.productId)) {
    return attachIdentityCookies(apiError("A valid product ID is required.", 400), identity);
  }
  const quantity = body.quantity === undefined ? 1 : body.quantity;
  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) {
    return attachIdentityCookies(apiError("Quantity must be a positive whole number.", 400), identity);
  }
  try {
    if (!addCartItem(identity.ownerId, body.productId, quantity)) {
      return attachIdentityCookies(
        apiError("The requested quantity exceeds available stock.", 409),
        identity,
      );
    }
    return attachIdentityCookies(
      apiResponse({ items: getCart(identity.ownerId) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/cart POST", error);
  }
}

export async function PUT(request: NextRequest) {
  const identity = resolveIdentity(request);
  const body = await readJsonObject(request);
  if (!body || !validCartItems(body.items)) {
    return attachIdentityCookies(apiError("The cart contents are invalid.", 400), identity);
  }
  try {
    return attachIdentityCookies(
      apiResponse({ items: replaceCart(identity.ownerId, body.items) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/cart PUT", error);
  }
}

export async function PATCH(request: NextRequest) {
  const identity = resolveIdentity(request);
  const body = await readJsonObject(request);
  if (
    !body ||
    typeof body.productId !== "string" ||
    !productIds.has(body.productId) ||
    typeof body.quantity !== "number" ||
    !Number.isInteger(body.quantity) ||
    body.quantity < 1
  ) {
    return attachIdentityCookies(apiError("A valid product ID and positive quantity are required.", 400), identity);
  }
  try {
    if (!setCartItemQuantity(identity.ownerId, body.productId, body.quantity)) {
      return attachIdentityCookies(
        apiError("The requested quantity exceeds available stock.", 409),
        identity,
      );
    }
    return attachIdentityCookies(
      apiResponse({ items: getCart(identity.ownerId) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/cart PATCH", error);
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
      apiResponse({ items: removeCartItem(identity.ownerId, body.productId) }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/cart DELETE", error);
  }
}
