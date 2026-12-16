"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownWideNarrow, Filter, Search, X } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { useShop } from "@/components/shop-provider";
import { categories, type Product } from "@/data/products";
import { apiJson } from "@/lib/client-api";

type ProductCatalogProps = {
  initialSearch?: string;
  initialCategory?: string;
};

export function ProductCatalog({
  initialSearch = "",
  initialCategory = "All",
}: ProductCatalogProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minimumRating, setMinimumRating] = useState("0");
  const [sortBy, setSortBy] = useState("popular");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [apiProducts, setApiProducts] = useState<Product[] | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const { wishlist, addToCart, toggleWishlist } = useShop();

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category !== "All") params.set("category", category);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    params.set("minimumRating", minimumRating);
    params.set("sort", sortBy);
    return params.toString();
  }, [search, category, minPrice, maxPrice, minimumRating, sortBy]);

  useEffect(() => {
    const controller = new AbortController();
    apiJson<{ products: Product[] }>(`/api/products?${queryString}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!Array.isArray(response.products)) {
          throw new Error("The server returned an invalid product list.");
        }
        setApiProducts(response.products);
        setCatalogError("");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Unable to load products from the backend.", error);
        setCatalogError(error instanceof Error ? error.message : "The product service is unavailable.");
      });

    return () => controller.abort();
  }, [queryString, retryCount]);

  const visibleProducts = apiProducts ?? [];

  function clearFilters() {
    setSearch("");
    setCategory("All");
    setMinPrice("");
    setMaxPrice("");
    setMinimumRating("0");
    setSortBy("popular");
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
      <section className="catalog-section" id="products">
        <div className="section-heading catalog-heading">
          <div>
            <span className="eyebrow">THE SHOPSMART EDIT</span>
            <h1>Discover products</h1>
          </div>
          <span className="muted-text">{apiProducts?.length ?? 0} products</span>
        </div>

        <div className="catalog-toolbar">
          <label className="search-box">
            <Search size={18} aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products..."
              aria-label="Search products by name"
            />
            {search && (
              <button type="button" className="icon-button compact" aria-label="Clear search" onClick={() => setSearch("")}>
                <X size={15} />
              </button>
            )}
          </label>
          <div className="catalog-actions">
            <button
              type="button"
              className={`secondary-button${filtersOpen ? " is-active" : ""}`}
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
            >
              {filtersOpen ? <X size={16} /> : <Filter size={16} />}
              Filters
            </button>
            <button
              type="button"
              className={`secondary-button${sortOpen ? " is-active" : ""}`}
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((open) => !open)}
            >
              <ArrowDownWideNarrow size={16} />
              Sort
            </button>
          </div>
        </div>

        {(filtersOpen || sortOpen) && (
          <div className="filter-panel">
            {filtersOpen && (
              <>
                <label className="filter-field filter-category">
                  <span>Category</span>
                  <select value={category} onChange={(event) => setCategory(event.target.value)}>
                    <option value="All">All categories</option>
                    {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <fieldset className="filter-field price-range">
                  <legend>Price range (₹)</legend>
                  <input
                    type="number"
                    min="0"
                    value={minPrice}
                    onChange={(event) => setMinPrice(event.target.value)}
                    placeholder="Min"
                    aria-label="Minimum price"
                  />
                  <span aria-hidden="true">to</span>
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(event.target.value)}
                    placeholder="Max"
                    aria-label="Maximum price"
                  />
                </fieldset>
                <label className="filter-field">
                  <span>Minimum rating</span>
                  <select value={minimumRating} onChange={(event) => setMinimumRating(event.target.value)}>
                    <option value="0">Any rating</option>
                    <option value="4">4+ stars</option>
                    <option value="4.5">4.5+ stars</option>
                    <option value="4.7">4.7+ stars</option>
                  </select>
                </label>
              </>
            )}
            {sortOpen && (
              <label className="filter-field sort-field">
                <span>Sort products</span>
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  <option value="popular">Popularity</option>
                  <option value="rating">Rating: high to low</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            )}
            {(category !== "All" || minPrice || maxPrice || minimumRating !== "0" || search) && (
              <button type="button" className="text-button clear-filters" onClick={clearFilters}>
                Clear all
              </button>
            )}
          </div>
        )}

        <div className="active-filter-row">
          {category !== "All" && <button type="button" onClick={() => setCategory("All")}>{category}<X size={13} /></button>}
          {minimumRating !== "0" && <button type="button" onClick={() => setMinimumRating("0")}>{minimumRating}+ stars<X size={13} /></button>}
        </div>

        {catalogError ? (
          <div className="empty-state" role="alert">
            <h2>Products couldn’t be loaded</h2>
            <p>{catalogError}</p>
            <button type="button" className="primary-button" onClick={() => setRetryCount((count) => count + 1)}>
              Try again
            </button>
          </div>
        ) : apiProducts === null ? (
          <div className="loading-state" role="status">Loading products...</div>
        ) : visibleProducts.length > 0 ? (
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                priority={visibleProducts[0]?.id === product.id}
                onToggleWishlist={toggleWishlist}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Search size={30} aria-hidden="true" />
            <h2>No products found</h2>
            <p>Try a different search or adjust your filters to see more products.</p>
            <button type="button" className="primary-button" onClick={clearFilters}>Show all products</button>
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">{feedback}</p>
        <div className="catalog-back-link"><Link href="/">Back to home</Link></div>
      </section>
    </main>
  );
}
