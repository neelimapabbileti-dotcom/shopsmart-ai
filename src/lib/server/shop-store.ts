import { products } from "@/data/products";
import { database } from "@/lib/server/database";

export type StoredCartItem = {
  productId: string;
  quantity: number;
};

type CartRow = {
  product_id: string;
  quantity: number;
};

const productsById = new Map(products.map((product) => [product.id, product]));

function inTransaction<T>(operation: () => T): T {
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

export function getCart(ownerId: string): StoredCartItem[] {
  const rows = database
    .prepare("SELECT product_id, quantity FROM cart_items WHERE owner_id = ? ORDER BY rowid")
    .all(ownerId) as CartRow[];

  return rows.flatMap((row) => {
    const product = productsById.get(row.product_id);
    if (!product || product.stock < 1) return [];
    return [{
      productId: row.product_id,
      quantity: Math.min(row.quantity, product.stock),
    }];
  });
}

export function replaceCart(ownerId: string, items: StoredCartItem[]) {
  inTransaction(() => {
    database.prepare("DELETE FROM cart_items WHERE owner_id = ?").run(ownerId);
    const insert = database.prepare(
      "INSERT INTO cart_items (owner_id, product_id, quantity) VALUES (?, ?, ?)",
    );
    for (const item of items) {
      insert.run(ownerId, item.productId, item.quantity);
    }
  });
  return getCart(ownerId);
}

export function addCartItem(ownerId: string, productId: string, quantity: number) {
  const product = productsById.get(productId);
  if (!product || product.stock < 1) return false;

  const current = database
    .prepare("SELECT quantity FROM cart_items WHERE owner_id = ? AND product_id = ?")
    .get(ownerId, productId) as { quantity: number } | undefined;
  const nextQuantity = (current?.quantity ?? 0) + quantity;
  if (nextQuantity > product.stock) return false;

  database
    .prepare(`
      INSERT INTO cart_items (owner_id, product_id, quantity) VALUES (?, ?, ?)
      ON CONFLICT(owner_id, product_id) DO UPDATE SET quantity = excluded.quantity
    `)
    .run(ownerId, productId, nextQuantity);
  return true;
}

export function setCartItemQuantity(ownerId: string, productId: string, quantity: number) {
  const product = productsById.get(productId);
  if (!product || quantity > product.stock) return false;
  database
    .prepare(`
      INSERT INTO cart_items (owner_id, product_id, quantity) VALUES (?, ?, ?)
      ON CONFLICT(owner_id, product_id) DO UPDATE SET quantity = excluded.quantity
    `)
    .run(ownerId, productId, quantity);
  return true;
}

export function removeCartItem(ownerId: string, productId: string) {
  database
    .prepare("DELETE FROM cart_items WHERE owner_id = ? AND product_id = ?")
    .run(ownerId, productId);
  return getCart(ownerId);
}

export function getWishlist(ownerId: string): string[] {
  return (database
    .prepare("SELECT product_id FROM wishlist_items WHERE owner_id = ? ORDER BY rowid")
    .all(ownerId) as { product_id: string }[])
    .map((row) => row.product_id)
    .filter((id) => productsById.has(id));
}

export function replaceWishlist(ownerId: string, productIds: string[]) {
  inTransaction(() => {
    database.prepare("DELETE FROM wishlist_items WHERE owner_id = ?").run(ownerId);
    const insert = database.prepare(
      "INSERT INTO wishlist_items (owner_id, product_id) VALUES (?, ?)",
    );
    for (const productId of productIds) {
      insert.run(ownerId, productId);
    }
  });
  return getWishlist(ownerId);
}

export function addWishlistItem(ownerId: string, productId: string) {
  database
    .prepare("INSERT OR IGNORE INTO wishlist_items (owner_id, product_id) VALUES (?, ?)")
    .run(ownerId, productId);
  return getWishlist(ownerId);
}

export function removeWishlistItem(ownerId: string, productId: string) {
  database
    .prepare("DELETE FROM wishlist_items WHERE owner_id = ? AND product_id = ?")
    .run(ownerId, productId);
  return getWishlist(ownerId);
}

export function mergeGuestData(guestId: string | null, userId: string) {
  if (!guestId) return;
  const guestOwner = `guest:${guestId}`;
  const userOwner = `user:${userId}`;
  if (guestOwner === userOwner) return;

  inTransaction(() => {
    const guestCart = database
      .prepare("SELECT product_id, quantity FROM cart_items WHERE owner_id = ?")
      .all(guestOwner) as CartRow[];
    const findQuantity = database.prepare(
      "SELECT quantity FROM cart_items WHERE owner_id = ? AND product_id = ?",
    );
    const upsert = database.prepare(`
      INSERT INTO cart_items (owner_id, product_id, quantity) VALUES (?, ?, ?)
      ON CONFLICT(owner_id, product_id) DO UPDATE SET quantity = excluded.quantity
    `);

    for (const item of guestCart) {
      const product = productsById.get(item.product_id);
      if (!product || product.stock < 1) continue;
      const existing = findQuantity.get(userOwner, item.product_id) as
        | { quantity: number }
        | undefined;
      upsert.run(
        userOwner,
        item.product_id,
        Math.min((existing?.quantity ?? 0) + item.quantity, product.stock),
      );
    }

    database.prepare(`
      INSERT OR IGNORE INTO wishlist_items (owner_id, product_id)
      SELECT ?, product_id FROM wishlist_items WHERE owner_id = ?
    `).run(userOwner, guestOwner);
    database.prepare("DELETE FROM cart_items WHERE owner_id = ?").run(guestOwner);
    database.prepare("DELETE FROM wishlist_items WHERE owner_id = ?").run(guestOwner);
  });
}
