"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { products, type Product } from "@/data/products";
import { apiJson } from "@/lib/client-api";

export type CartItem = {
  productId: string;
  quantity: number;
};

export type ShopUser = {
  id: string;
  name: string;
  email: string;
};

type ShopContextValue = {
  cart: CartItem[];
  wishlist: string[];
  cartCount: number;
  isHydrated: boolean;
  user: ShopUser | null;
  backendError: string;
  addToCart: (product: Product) => boolean;
  setQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  toggleWishlist: (productId: string) => void;
  refreshUser: () => Promise<ShopUser | null>;
  refreshShopData: () => Promise<void>;
  signOut: () => Promise<void>;
};

type CartResponse = { items: CartItem[] };
type WishlistResponse = { productIds: string[] };
type AuthResponse = { user: ShopUser | null };

const CART_KEY = "shopsmart-cart";
const WISHLIST_KEY = "shopsmart-wishlist";
const MIGRATION_KEY = "shopsmart-backend-migrated";
const STORAGE_EVENT = "shopsmart-storage";
const EMPTY_STORAGE = "[]";
const ShopContext = createContext<ShopContextValue | null>(null);
const productIds = new Set(products.map((product) => product.id));
const productsById = new Map(products.map((product) => [product.id, product]));

function subscribeToStorage(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CART_KEY || event.key === WISHLIST_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getStorageSnapshot(key: string) {
  try {
    return window.localStorage.getItem(key) ?? EMPTY_STORAGE;
  } catch (error) {
    console.error(`Unable to read ${key} from local storage.`, error);
    return EMPTY_STORAGE;
  }
}

function getCartSnapshot() {
  return getStorageSnapshot(CART_KEY);
}

function getWishlistSnapshot() {
  return getStorageSnapshot(WISHLIST_KEY);
}

function getServerSnapshot() {
  return EMPTY_STORAGE;
}

function subscribeToHydration() {
  return () => {};
}

function getClientHydrationSnapshot() {
  return true;
}

function getServerHydrationSnapshot() {
  return false;
}

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(STORAGE_EVENT));
    return true;
  } catch (error) {
    console.error(`Unable to save ${key} to local storage.`, error);
    return false;
  }
}

function parseCart(stored: string): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((value): CartItem[] => {
      if (!value || typeof value !== "object") return [];
      const item = value as Record<string, unknown>;
      if (
        typeof item.productId !== "string" ||
        !productIds.has(item.productId) ||
        typeof item.quantity !== "number" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return [];
      }
      const product = productsById.get(item.productId);
      if (!product || product.stock < 1) return [];
      return [{
        productId: item.productId,
        quantity: Math.min(item.quantity, product.stock),
      }];
    });
  } catch (error) {
    console.error("Unable to parse the saved cart.", error);
    return [];
  }
}

function parseWishlist(stored: string): string[] {
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter(
      (id): id is string => typeof id === "string" && productIds.has(id),
    ))];
  } catch (error) {
    console.error("Unable to parse the saved wishlist.", error);
    return [];
  }
}

function validateCartResponse(items: unknown) {
  if (!Array.isArray(items)) {
    throw new Error("The server returned an invalid cart.");
  }
  return parseCart(JSON.stringify(items));
}

function validateWishlistResponse(productIdsFromServer: unknown) {
  if (
    !Array.isArray(productIdsFromServer) ||
    !productIdsFromServer.every((id) => typeof id === "string")
  ) {
    throw new Error("The server returned an invalid wishlist.");
  }
  return parseWishlist(JSON.stringify(productIdsFromServer));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The backend connection failed.";
}

async function fetchShopData(migrateLocalData: boolean) {
  const [cartResponse, wishlistResponse] = await Promise.all([
    apiJson<CartResponse>("/api/cart"),
    apiJson<WishlistResponse>("/api/wishlist"),
  ]);
  let cart = validateCartResponse(cartResponse.items);
  let wishlist = validateWishlistResponse(wishlistResponse.productIds);

  let migrationDone = true;
  if (migrateLocalData) {
    try {
      migrationDone = window.localStorage.getItem(MIGRATION_KEY) === "complete";
    } catch (error) {
      console.error("Unable to check the local cart migration status.", error);
    }
  }

  if (migrateLocalData && !migrationDone) {
    const legacyCart = parseCart(getCartSnapshot());
    const legacyWishlist = parseWishlist(getWishlistSnapshot());
    if (cart.length === 0 && legacyCart.length > 0) {
      const migrated = await apiJson<CartResponse>("/api/cart", {
        method: "PUT",
        body: JSON.stringify({ items: legacyCart }),
      });
      cart = validateCartResponse(migrated.items);
    }
    if (wishlist.length === 0 && legacyWishlist.length > 0) {
      const migrated = await apiJson<WishlistResponse>("/api/wishlist", {
        method: "PUT",
        body: JSON.stringify({ productIds: legacyWishlist }),
      });
      wishlist = validateWishlistResponse(migrated.productIds);
    }
    try {
      window.localStorage.setItem(MIGRATION_KEY, "complete");
    } catch (error) {
      console.error("Unable to save the local cart migration status.", error);
    }
  }

  if (!writeStorage(CART_KEY, cart) || !writeStorage(WISHLIST_KEY, wishlist)) {
    throw new Error("The browser could not update its local cart cache.");
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const cartSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getCartSnapshot,
    getServerSnapshot,
  );
  const wishlistSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getWishlistSnapshot,
    getServerSnapshot,
  );
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const cart = useMemo(() => parseCart(cartSnapshot), [cartSnapshot]);
  const wishlist = useMemo(() => parseWishlist(wishlistSnapshot), [wishlistSnapshot]);
  const [user, setUser] = useState<ShopUser | null>(null);
  const [backendError, setBackendError] = useState("");
  const bootstrapRef = useRef<Promise<void>>(Promise.resolve());
  const mutationQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const authResponse = await apiJson<AuthResponse>("/api/auth/me");
        if (active) setUser(authResponse.user);
        await fetchShopData(true);
        if (active) setBackendError("");
      } catch (error) {
        console.error("Unable to connect the storefront to its backend.", error);
        if (active) setBackendError(getErrorMessage(error));
      }
    };
    bootstrapRef.current = bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const enqueueBackendMutation = useCallback((operation: () => Promise<void>) => {
    mutationQueueRef.current = mutationQueueRef.current
      .then(() => bootstrapRef.current)
      .then(operation)
      .then(() => setBackendError(""))
      .catch((error: unknown) => {
        console.error("Unable to sync storefront changes with the backend.", error);
        setBackendError(getErrorMessage(error));
      });
  }, []);

  const addToCart = useCallback((product: Product) => {
    if (product.stock < 1) return false;
    const existing = cart.find((item) => item.productId === product.id);
    if (existing && existing.quantity >= product.stock) return false;
    const nextCart = existing
      ? cart.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      : [...cart, { productId: product.id, quantity: 1 }];
    if (!writeStorage(CART_KEY, nextCart)) return false;
    enqueueBackendMutation(async () => {
      const result = await apiJson<CartResponse>("/api/cart", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      if (!writeStorage(CART_KEY, validateCartResponse(result.items))) {
        throw new Error("The browser could not update its local cart cache.");
      }
    });
    return true;
  }, [cart, enqueueBackendMutation]);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    const product = productsById.get(productId);
    if (!product || !Number.isInteger(quantity)) return;
    const nextCart = quantity < 1
      ? cart.filter((item) => item.productId !== productId)
      : cart.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(quantity, product.stock) }
            : item,
        );
    if (!writeStorage(CART_KEY, nextCart)) return;
    enqueueBackendMutation(async () => {
      const result = quantity < 1
        ? await apiJson<CartResponse>("/api/cart", {
            method: "DELETE",
            body: JSON.stringify({ productId }),
          })
        : await apiJson<CartResponse>("/api/cart", {
            method: "PATCH",
            body: JSON.stringify({
              productId,
              quantity: Math.min(quantity, product.stock),
            }),
          });
      if (!writeStorage(CART_KEY, validateCartResponse(result.items))) {
        throw new Error("The browser could not update its local cart cache.");
      }
    });
  }, [cart, enqueueBackendMutation]);

  const removeFromCart = useCallback((productId: string) => {
    const nextCart = cart.filter((item) => item.productId !== productId);
    if (!writeStorage(CART_KEY, nextCart)) return;
    enqueueBackendMutation(async () => {
      const result = await apiJson<CartResponse>("/api/cart", {
        method: "DELETE",
        body: JSON.stringify({ productId }),
      });
      if (!writeStorage(CART_KEY, validateCartResponse(result.items))) {
        throw new Error("The browser could not update its local cart cache.");
      }
    });
  }, [cart, enqueueBackendMutation]);

  const toggleWishlist = useCallback((productId: string) => {
    if (!productIds.has(productId)) return;
    const nextWishlist = wishlist.includes(productId)
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];
    if (!writeStorage(WISHLIST_KEY, nextWishlist)) return;
    enqueueBackendMutation(async () => {
      const result = await apiJson<WishlistResponse>("/api/wishlist", {
        method: "PUT",
        body: JSON.stringify({ productIds: nextWishlist }),
      });
      if (!writeStorage(WISHLIST_KEY, validateWishlistResponse(result.productIds))) {
        throw new Error("The browser could not update its local wishlist cache.");
      }
    });
  }, [wishlist, enqueueBackendMutation]);

  const refreshUser = useCallback(async () => {
    await bootstrapRef.current;
    const result = await apiJson<AuthResponse>("/api/auth/me");
    setUser(result.user);
    return result.user;
  }, []);

  const refreshShopData = useCallback(async () => {
    await bootstrapRef.current;
    await fetchShopData(false);
  }, []);

  const signOut = useCallback(async () => {
    await bootstrapRef.current;
    await apiJson<{ success: boolean }>("/api/auth/logout", { method: "POST" });
    setUser(null);
    await fetchShopData(false);
  }, []);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const value = useMemo(
    () => ({
      cart,
      wishlist,
      cartCount,
      isHydrated,
      user,
      backendError,
      addToCart,
      setQuantity,
      removeFromCart,
      toggleWishlist,
      refreshUser,
      refreshShopData,
      signOut,
    }),
    [
      cart,
      wishlist,
      cartCount,
      isHydrated,
      user,
      backendError,
      addToCart,
      setQuantity,
      removeFromCart,
      toggleWishlist,
      refreshUser,
      refreshShopData,
      signOut,
    ],
  );

  return (
    <ShopContext.Provider value={value}>
      {backendError && (
        <p className="backend-error" role="alert">
          Backend connection issue: {backendError} Cart and wishlist updates may not be saved.
        </p>
      )}
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error("useShop must be used within a ShopProvider.");
  }
  return context;
}
