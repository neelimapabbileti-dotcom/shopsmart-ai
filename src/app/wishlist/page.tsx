"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { useShop } from "@/components/shop-provider";
import { products, type Product } from "@/data/products";
import { useState } from "react";

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart, isHydrated } = useShop();
  const [feedback, setFeedback] = useState("");
  const savedProducts = products.filter((product) => wishlist.includes(product.id));

  function handleAddToCart(product: Product) {
    setFeedback(
      addToCart(product)
        ? `${product.name} added to your cart.`
        : `You have reached the available stock for ${product.name}.`,
    );
  }

  return (
    <main className="page-main">
      <section className="content-page wishlist-page">
        <div className="section-heading">
          <div className="page-title">
            <span className="eyebrow">SAVED FOR LATER</span>
            <h1>Your wishlist</h1>
          </div>
          <span className="muted-text">{savedProducts.length} saved</span>
        </div>
        {!isHydrated ? (
          <div className="loading-state" role="status">Loading your saved wishlist...</div>
        ) : savedProducts.length > 0 ? (
          <div className="product-grid">
            {savedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted
                priority={savedProducts[0]?.id === product.id}
                onToggleWishlist={toggleWishlist}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Heart size={30} aria-hidden="true" />
            <h2>Your wishlist is empty</h2>
            <p>Tap the heart on a product to keep it close.</p>
            <Link href="/products" className="primary-button">Browse products</Link>
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">{feedback}</p>
      </section>
    </main>
  );
}
