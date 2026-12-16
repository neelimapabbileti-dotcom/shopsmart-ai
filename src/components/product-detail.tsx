"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Heart, ShoppingBag, Star } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { apiJson } from "@/lib/client-api";
import type { Product } from "@/data/products";

type ProductResponse = { product: Product };
type ProductLoadState =
  | { productId: string; status: "loading" }
  | { productId: string; status: "success"; product: Product }
  | { productId: string; status: "error"; message: string };

export function ProductDetail({ productId }: { productId: string }) {
  const [loadState, setLoadState] = useState<ProductLoadState>({
    productId,
    status: "loading",
  });
  const [feedback, setFeedback] = useState<{ productId: string; message: string } | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [imageErrorProductId, setImageErrorProductId] = useState<string | null>(null);
  const { wishlist, addToCart, toggleWishlist } = useShop();
  const currentLoadState = loadState.productId === productId
    ? loadState
    : { productId, status: "loading" as const };
  const product = currentLoadState.status === "success" ? currentLoadState.product : null;
  const isWishlisted = product ? wishlist.includes(product.id) : false;

  useEffect(() => {
    const controller = new AbortController();
    apiJson<ProductResponse>(`/api/products/${encodeURIComponent(productId)}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.product || response.product.id !== productId) {
          throw new Error("The server returned an invalid product.");
        }
        setLoadState({ productId, status: "success", product: response.product });
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Unable to load product details from the backend.", requestError);
        setLoadState({
          productId,
          status: "error",
          message: requestError instanceof Error
            ? requestError.message
            : "The product service is unavailable.",
        });
      });

    return () => controller.abort();
  }, [productId, retryCount]);

  function handleAddToCart() {
    if (!product) return;
    setFeedback({
      productId,
      message: addToCart(product)
        ? `${product.name} added to your cart.`
        : `You have reached the available stock for ${product.name}.`,
    });
  }

  function retryProductLoad() {
    setLoadState({ productId, status: "loading" });
    setRetryCount((count) => count + 1);
  }

  return (
    <main className="page-main">
      <section className="content-page product-detail-page">
        <Link href="/products" className="product-detail-back">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to products
        </Link>
        {currentLoadState.status === "loading" ? (
          <div className="loading-state" role="status">Loading product details...</div>
        ) : currentLoadState.status === "error" || !product ? (
          <div className="empty-state" role="alert">
            <h1>Product unavailable</h1>
            <p>{currentLoadState.status === "error" ? currentLoadState.message : "This product could not be found."}</p>
            <button type="button" className="primary-button" onClick={retryProductLoad}>
              Try again
            </button>
          </div>
        ) : (
          <article className="product-detail-layout">
            <div className="product-detail-image">
              <Image
                src={imageErrorProductId === product.id ? "/product-fallback.svg" : product.image}
                alt={product.imageAlt}
                fill
                unoptimized
                sizes="(max-width: 760px) 90vw, 50vw"
                priority
                onError={() => setImageErrorProductId(product.id)}
              />
            </div>
            <div className="product-detail-content">
              <p className="product-detail-category">{product.category} · {product.brand}</p>
              <h1>{product.name}</h1>
              <p className="product-detail-rating">
                <Star size={15} fill="currentColor" aria-hidden="true" />
                {product.rating} <span>({product.reviewCount} reviews)</span>
              </p>
              <p className="product-detail-description">{product.description}</p>
              {product.colors && <p className="product-detail-colors">Available in: {product.colors}</p>}
              <div className="product-detail-price">
                <strong>₹{product.price.toLocaleString("en-IN")}</strong>
                <del>₹{product.originalPrice.toLocaleString("en-IN")}</del>
                <span>{product.discount}% off</span>
              </div>
              <p className={`product-detail-stock${product.stock < 6 ? " low-stock" : ""}`}>
                {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
              </p>
              <div className="product-detail-actions">
                <button
                  type="button"
                  className="primary-button"
                  disabled={product.stock < 1}
                  onClick={handleAddToCart}
                >
                  <ShoppingBag size={16} aria-hidden="true" />
                  Add to cart
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  aria-pressed={isWishlisted}
                  onClick={() => toggleWishlist(product.id)}
                >
                  <Heart size={16} fill={isWishlisted ? "currentColor" : "none"} aria-hidden="true" />
                  {isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                </button>
              </div>
              <p className="sr-only" role="status" aria-live="polite">
                {feedback?.productId === productId ? feedback.message : ""}
              </p>
            </div>
          </article>
        )}
      </section>
    </main>
  );
}
