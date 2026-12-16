"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Product } from "@/data/products";

type ProductCardProps = {
  product: Product;
  isWishlisted: boolean;
  priority?: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
};

export function ProductCard({
  product,
  isWishlisted,
  priority = false,
  onToggleWishlist,
  onAddToCart,
}: ProductCardProps) {
  const [imageSource, setImageSource] = useState(product.image);

  return (
    <article className="product-card group">
      <div className="product-card__image">
        <Image
          src={imageSource}
          alt={product.imageAlt}
          fill
          unoptimized
          sizes="(max-width: 520px) 46vw, (max-width: 980px) 45vw, 30vw"
          className="object-cover"
          loading={priority ? "eager" : "lazy"}
          onError={() => setImageSource("/product-fallback.svg")}
        />
        {product.label && <span className="product-card__label">{product.label}</span>}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          onClick={() => onToggleWishlist(product.id)}
          className={`product-card__heart ${isWishlisted ? "is-saved" : ""}`}
        >
          <Heart size={17} fill={isWishlisted ? "currentColor" : "none"} />
        </Button>
        <Button
          type="button"
          onClick={() => onAddToCart(product)}
          className="product-card__quick-add"
          disabled={product.stock < 1}
        >
          <ShoppingBag size={15} />
          {product.stock > 0 ? "Add to cart" : "Out of stock"}
        </Button>
      </div>
      <div className="product-card__content">
        <div className="product-card__eyebrow">
          <span>{product.brand}</span>
          <span className="product-rating">
            <Star size={13} fill="currentColor" />
            {product.rating} <span>({product.reviewCount})</span>
          </span>
        </div>
        <h3><Link href={`/products/${product.id}`}>{product.name}</Link></h3>
        <p className="product-description">{product.description}</p>
        <div className="product-card__bottom">
          <div className="product-price">
            <strong>₹{product.price.toLocaleString("en-IN")}</strong>
            <del>₹{product.originalPrice.toLocaleString("en-IN")}</del>
            <span>{product.discount}% off</span>
          </div>
          {product.colors && <span className="product-colors">{product.colors}</span>}
        </div>
        <span className={`stock-status${product.stock < 6 ? " low-stock" : ""}`}>
          {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
        </span>
        <span className="sr-only">
          Rated {product.rating} out of 5 from {product.reviewCount} reviews. {product.stock} in stock.
        </span>
      </div>
    </article>
  );
}
