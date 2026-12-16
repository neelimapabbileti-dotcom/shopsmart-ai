import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="footer">
      <div>
        <Link href="/" className="brand">
          SHOPSMART<span>AI.</span>
        </Link>
        <p>Discover better. Choose smarter. Shop confidently.</p>
      </div>
      <nav aria-label="Footer navigation">
        <Link href="/products">Products</Link>
        <Link href="/wishlist">Wishlist</Link>
        <Link href="/assistant">AI Assistant</Link>
      </nav>
      <span>© 2026 ShopSmart AI. All rights reserved.</span>
    </footer>
  );
}
