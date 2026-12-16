import "server-only";

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { products } from "@/data/products";

declare global {
  var shopSmartDatabase: DatabaseSync | undefined;
}

function openDatabase() {
  const dataDirectory = join(process.cwd(), ".data");
  mkdirSync(dataDirectory, { recursive: true });

  const database = globalThis.shopSmartDatabase
    ?? new DatabaseSync(join(dataDirectory, "shopsmart.sqlite"));
  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER NOT NULL,
      discount INTEGER NOT NULL,
      rating REAL NOT NULL,
      review_count INTEGER NOT NULL,
      description TEXT NOT NULL,
      image TEXT NOT NULL,
      image_alt TEXT NOT NULL,
      stock INTEGER NOT NULL,
      label TEXT,
      colors TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS cart_items (
      owner_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      PRIMARY KEY(owner_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      owner_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      PRIMARY KEY(owner_id, product_id)
    );
  `);

  const seedProduct = database.prepare(`
    INSERT INTO products (
      id, name, category, brand, price, original_price, discount, rating,
      review_count, description, image, image_alt, stock, label, colors
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      brand = excluded.brand,
      price = excluded.price,
      original_price = excluded.original_price,
      discount = excluded.discount,
      rating = excluded.rating,
      review_count = excluded.review_count,
      description = excluded.description,
      image = excluded.image,
      image_alt = excluded.image_alt,
      stock = excluded.stock,
      label = excluded.label,
      colors = excluded.colors
  `);
  for (const product of products) {
    seedProduct.run(
      product.id,
      product.name,
      product.category,
      product.brand,
      product.price,
      product.originalPrice,
      product.discount,
      product.rating,
      product.reviewCount,
      product.description,
      product.image,
      product.imageAlt,
      product.stock,
      product.label ?? null,
      product.colors ?? null,
    );
  }

  globalThis.shopSmartDatabase = database;
  return database;
}

export const database = openDatabase();
