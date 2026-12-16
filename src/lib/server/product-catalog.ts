import { database } from "@/lib/server/database";
import type { Product } from "@/data/products";

type ProductRow = {
  id: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  original_price: number;
  discount: number;
  rating: number;
  review_count: number;
  description: string;
  image: string;
  image_alt: string;
  stock: number;
  label: string | null;
  colors: string | null;
};

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    brand: row.brand,
    price: row.price,
    originalPrice: row.original_price,
    discount: row.discount,
    rating: row.rating,
    reviewCount: row.review_count,
    description: row.description,
    image: row.image,
    imageAlt: row.image_alt,
    stock: row.stock,
    ...(row.label ? { label: row.label } : {}),
    ...(row.colors ? { colors: row.colors } : {}),
  };
}

export function getCatalogProducts(): Product[] {
  const rows = database.prepare("SELECT * FROM products").all() as ProductRow[];
  return rows.map(mapProduct);
}

export function getCatalogProductById(id: string): Product | undefined {
  const row = database
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(id) as ProductRow | undefined;
  return row ? mapProduct(row) : undefined;
}
