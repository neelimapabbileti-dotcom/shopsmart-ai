"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  House,
  Menu,
  Search,
  ShoppingCart,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { useShop } from "@/components/shop-provider";

const navigation = [
  { label: "Home", href: "/", icon: House },
  { label: "Products", href: "/products" },
  { label: "Categories", href: "/#categories" },
  { label: "AI Assistant", href: "/assistant", icon: Sparkles },
];

export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderFallback />}>
      <SiteHeaderContent />
    </Suspense>
  );
}

function SiteHeaderFallback() {
  return (
    <>
      <div className="announcement" aria-hidden="true">
        <span>WELCOME TO SHOPSMART AI</span>
        <span>SMARTER SHOPPING STARTS HERE</span>
      </div>
      <header className="navbar" aria-hidden="true">
        <span className="brand">SHOPSMART<span>AI.</span></span>
      </header>
    </>
  );
}

function SiteHeaderContent() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlist, user } = useShop();

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    setSearchOpen(false);
    if (!query) {
      router.push("/products");
      return;
    }
    router.push(`/products?search=${encodeURIComponent(query)}`);
  }

  return (
    <>
      <div className="announcement">
        <span>WELCOME TO SHOPSMART AI</span>
        <span>SMARTER SHOPPING STARTS HERE</span>
      </div>
      <header className="navbar">
        <Link href="/" className="brand" aria-label="ShopSmart AI home">
          SHOPSMART<span>AI.</span>
        </Link>

        <nav className={`nav-links${menuOpen ? " open" : ""}`} aria-label="Main navigation">
          {navigation.map(({ label, href, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(false);
              }}
              className={pathname === href ? "is-current" : ""}
            >
              {Icon && <Icon size={15} aria-hidden="true" />}
              {label}
            </Link>
          ))}
          <Link href="/wishlist" onClick={() => setMenuOpen(false)}>Wishlist</Link>
          <Link href="/cart" onClick={() => setMenuOpen(false)}>Cart</Link>
          <Link href="/login" onClick={() => setMenuOpen(false)}>Login</Link>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="icon-button"
            aria-label={searchOpen ? "Close search" : "Search products"}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
          >
            {searchOpen ? <X size={19} /> : <Search size={19} />}
          </button>
          <Link className="icon-button header-account" href="/login" aria-label={user ? `Account for ${user.name}` : "Login or register"} onClick={() => setSearchOpen(false)}>
            <UserRound size={19} />
          </Link>
          <Link className="icon-button header-wishlist" href="/wishlist" aria-label={`Wishlist, ${wishlist.length} saved`} onClick={() => setSearchOpen(false)}>
            <Heart size={19} />
            {wishlist.length > 0 && <span className="count">{wishlist.length}</span>}
          </Link>
          <Link className="icon-button" href="/cart" aria-label={`Shopping cart, ${cartCount} items`} onClick={() => setSearchOpen(false)}>
            <ShoppingCart size={19} />
            <span className="count">{cartCount}</span>
          </Link>
          <button
            type="button"
            className="icon-button menu-button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {searchOpen && (
          <form className="header-search" role="search" onSubmit={submitSearch}>
            <Search size={17} aria-hidden="true" />
            <input
              ref={searchInput}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSearchOpen(false);
              }}
              placeholder="Search products..."
              aria-label="Search products"
            />
            <button type="submit" className="text-button">Search</button>
            <button
              type="button"
              className="icon-button search-close"
              aria-label="Close search"
              onClick={() => setSearchOpen(false)}
            >
              <X size={17} />
            </button>
          </form>
        )}
      </header>
    </>
  );
}
