"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Send, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { useShop } from "@/components/shop-provider";
import { products, type Product } from "@/data/products";

export default function AssistantPage() {
  const [prompt, setPrompt] = useState("");
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [reply, setReply] = useState("");
  const [feedback, setFeedback] = useState("");
  const { wishlist, toggleWishlist, addToCart } = useShop();

  function askAssistant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = prompt.trim().toLocaleLowerCase();
    if (!query) {
      setReply("Tell me what you're looking for, and I'll suggest a few products from our collection.");
      setRecommendations([]);
      return;
    }

    const terms = query.split(/\s+/).filter((term) => term.length > 2);
    const matches = products
      .map((product) => {
        const searchable = `${product.name} ${product.category} ${product.brand} ${product.description}`.toLocaleLowerCase();
        return {
          product,
          score: terms.reduce((total, term) => total + (searchable.includes(term) ? 1 : 0), 0),
        };
      })
      .filter((match) => match.score > 0)
      .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating)
      .slice(0, 3)
      .map((match) => match.product);

    if (matches.length) {
      setRecommendations(matches);
      setReply(`Here are a few ${matches.length === 1 ? "find" : "finds"} that match “${prompt.trim()}”.`);
    } else {
      setRecommendations(
        [...products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 3),
      );
      setReply("I couldn't find an exact match, so here are a few customer favourites to get you started.");
    }
  }

  function handleAddToCart(product: Product) {
    setFeedback(
      addToCart(product)
        ? `${product.name} added to your cart.`
        : `You have reached the available stock for ${product.name}.`,
    );
  }

  return (
    <main className="page-main">
      <section className="assistant-page">
        <div className="assistant-intro">
          <span className="assistant-mark"><Sparkles size={24} /></span>
          <span className="eyebrow">YOUR SHOPPING COMPANION</span>
          <h1>What are you looking for?</h1>
          <p>Share a product, category or occasion, and I’ll help you explore the ShopSmart collection.</p>
          <form className="assistant-form" onSubmit={askAssistant}>
            <input
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Try “comfortable headphones” or “a good book”"
              aria-label="Tell the shopping assistant what you need"
            />
            <button type="submit" aria-label="Ask the shopping assistant">
              <Send size={17} /> <span>Ask</span>
            </button>
          </form>
          <div className="prompt-suggestions">
            {["Work from home", "Fitness essentials", "Gifts under ₹1,000"].map((suggestion) => (
              <button type="button" key={suggestion} onClick={() => setPrompt(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
        </div>
        {reply && (
          <section className="assistant-results" aria-live="polite">
            <div className="assistant-reply">
              <Sparkles size={17} aria-hidden="true" />
              <p>{reply}</p>
            </div>
            <div className="product-grid">
              {recommendations.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlist.includes(product.id)}
                  priority={recommendations[0]?.id === product.id}
                  onToggleWishlist={toggleWishlist}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          </section>
        )}
        {reply && <p className="sr-only" role="status">{feedback}</p>}
        <Link href="/products" className="inline-link assistant-browse">Explore all products <ArrowRight size={15} /></Link>
      </section>
    </main>
  );
}
