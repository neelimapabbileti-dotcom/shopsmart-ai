"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { products } from "@/data/products";

const productsById = new Map(products.map((product) => [product.id, product]));

export default function CartPage() {
  const { cart, setQuantity, removeFromCart, isHydrated } = useShop();
  const cartProducts = cart.flatMap((item) => {
    const product = productsById.get(item.productId);
    return product ? [{ product, quantity: item.quantity }] : [];
  });
  const subtotal = cartProducts.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  );

  return (
    <main className="page-main">
      <section className="content-page cart-page">
        <div className="page-title">
          <span className="eyebrow">YOUR SELECTION</span>
          <h1>Shopping cart</h1>
          <p>{cartProducts.length} {cartProducts.length === 1 ? "product" : "products"} · {cart.reduce((sum, item) => sum + item.quantity, 0)} items</p>
        </div>
        {!isHydrated ? (
          <div className="loading-state" role="status">Loading your saved cart...</div>
        ) : cartProducts.length === 0 ? (
          <div className="empty-state">
            <ShoppingBag size={30} aria-hidden="true" />
            <h2>Your cart is waiting</h2>
            <p>Explore the collection and add something you love.</p>
            <Link href="/products" className="primary-button">Explore products</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {cartProducts.map(({ product, quantity }) => (
                <article className="cart-item" key={product.id}>
                  <Image
                    src={product.image}
                    alt={product.imageAlt}
                    width={126}
                    height={124}
                    unoptimized
                    className="cart-product-image"
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.src = "/product-fallback.svg";
                    }}
                  />
                  <div className="cart-item__details">
                    <span className="product-category">{product.category}</span>
                    <h2>{product.name}</h2>
                    <p>{product.stock} available · ₹{product.price.toLocaleString("en-IN")} each</p>
                    <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name} quantity`}
                        onClick={() => setQuantity(product.id, quantity - 1)}
                      >
                        <Minus size={15} />
                      </button>
                      <span aria-live="polite">{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name} quantity`}
                        disabled={quantity >= product.stock}
                        onClick={() => setQuantity(product.id, quantity + 1)}
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="cart-item__end">
                    <strong>₹{(product.price * quantity).toLocaleString("en-IN")}</strong>
                    <button
                      type="button"
                      className="remove-button"
                      aria-label={`Remove ${product.name} from cart`}
                      onClick={() => removeFromCart(product.id)}
                    >
                      <Trash2 size={16} /> Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <aside className="order-summary">
              <h2>Order summary</h2>
              <div><span>Subtotal</span><strong>₹{subtotal.toLocaleString("en-IN")}</strong></div>
              <div><span>Delivery</span><strong className="free-delivery">Free</strong></div>
              <div className="summary-total"><span>Total</span><strong>₹{subtotal.toLocaleString("en-IN")}</strong></div>
              <p>Taxes included. Delivery calculated at checkout.</p>
              <p className="checkout-note">Checkout isn’t available in this demo.</p>
              <Link href="/products" className="continue-shopping">Continue shopping</Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
