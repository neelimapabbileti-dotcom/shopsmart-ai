"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { useShop } from "@/components/shop-provider";
import { categories, products, type Product } from "@/data/products";

const featuredProducts = [
  products[0],
  products[10],
  products[15],
  products[19],
  products[24],
  products[29],
];

export function Storefront() {
  const { wishlist, addToCart, toggleWishlist } = useShop();
  const [feedback, setFeedback] = useState("");

  function handleAddToCart(product: Product) {
    setFeedback(
      addToCart(product)
        ? `${product.name} added to your cart.`
        : `You have reached the available stock for ${product.name}.`,
    );
  }

  return (
    <main>
      <section className="hero" id="home">
        <div className="hero-content">
          <div className="eyebrow">
            <Sparkles size={15} aria-hidden="true" />
            THE FUTURE OF SHOPPING
          </div>
          <h1>
            Find what you love.
            <br />
            <span>Shop smarter.</span>
          </h1>
          <p>
            Discover thoughtful finds for every part of your life.
            A simpler way to shop, with a little help from AI.
          </p>
          <Link href="/products" className="primary-button">
            Explore products <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <div className="hero-note">
            <span>01 — DISCOVER</span>
            <span>02 — COMPARE</span>
            <span>03 — CHOOSE</span>
          </div>
        </div>
        <div className="hero-image">
          <Image
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400&auto=format&fit=crop&q=85"
            alt="Warm, modern retail boutique"
            fill
            unoptimized
            sizes="(max-width: 760px) 90vw, 50vw"
            priority
            className="hero-cover"
            onError={(event) => {
              event.currentTarget.src = "/product-fallback.svg";
            }}
          />
          <div className="image-label">
            <span>SHOPPING, REIMAGINED</span>
            <strong>Made for your everyday.</strong>
          </div>
        </div>
      </section>

      <section className="category-section" id="categories">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE OUR WORLD</span>
            <h2>Shop by category</h2>
          </div>
          <Link href="/products" className="inline-link">View all products <ArrowRight size={15} /></Link>
        </div>
        <div className="category-grid">
          {categories.map((category) => {
            const image = products.find((product) => product.category === category);
            return (
              <Link
                key={category}
                href={`/products?category=${encodeURIComponent(category)}`}
                className="category-tile"
              >
                {image && (
                  <Image
                    src={image.image}
                    alt=""
                    fill
                    unoptimized
                    sizes="(max-width: 760px) 45vw, 30vw"
                    className="category-cover"
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.src = "/product-fallback.svg";
                    }}
                  />
                )}
                <span>{category}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="products-section" id="products">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CURATED FOR YOU</span>
            <h2>Discover something good</h2>
          </div>
          <Link href="/products" className="inline-link">Shop all {products.length} finds <ArrowRight size={15} /></Link>
        </div>
        <div className="product-grid">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlist.includes(product.id)}
              priority={featuredProducts[0]?.id === product.id}
              onToggleWishlist={toggleWishlist}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
        <p className="sr-only" role="status" aria-live="polite">{feedback}</p>
      </section>

      <section className="ai-banner" id="about">
        <div>
          <span className="eyebrow">A SMARTER WAY TO SHOP</span>
          <h2>Your next favourite find is closer than you think.</h2>
          <p>
            Tell our shopping assistant what you have in mind and get
            considered suggestions from the ShopSmart collection.
          </p>
          <Link href="/assistant" className="primary-button">
            Meet your AI assistant <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <Sparkles size={65} strokeWidth={1} aria-hidden="true" />
      </section>
    </main>
  );
}
