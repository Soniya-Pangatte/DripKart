import { create } from "zustand";
import { persist } from "zustand/middleware";
import { parsePrice } from "./cartStore.js";

export const WISHLIST_STORAGE_KEY = "dripkart-wishlist-storage";

export function normalizeWishlistItem(product) {
  if (!product || typeof product !== "object") return null;

  const rawId = product.productId ?? product.id;
  if (rawId === undefined || rawId === null || String(rawId).trim() === "") {
    return null;
  }

  return {
    id: rawId,
    name: String(product.name || "Untitled Product").trim(),
    image: typeof product.image === "string" ? product.image : "",
    price: parsePrice(product.price),
    category: typeof product.category === "string" ? product.category : "",
    rating: product.rating ?? null,
  };
}

function sanitizeWishlist(items) {
  if (!Array.isArray(items)) return [];

  const seen = new Map();
  for (const raw of items) {
    const normalized = normalizeWishlistItem(raw);
    if (!normalized) continue;
    const key = String(normalized.id);
    if (!seen.has(key)) {
      seen.set(key, normalized);
    }
  }

  return Array.from(seen.values());
}

const safeWishlistStorage = {
  getItem: (name) => {
    try {
      if (typeof window === "undefined" || !window.localStorage) {
        return null;
      }
      const raw = window.localStorage.getItem(name);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      if (typeof window === "undefined" || !window.localStorage) {
        return;
      }
      window.localStorage.setItem(name, JSON.stringify(value));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  },
  removeItem: (name) => {
    try {
      if (typeof window === "undefined" || !window.localStorage) {
        return;
      }
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage removal errors
    }
  },
};

export const useWishlistStore = create(
  persist(
    (set, get) => ({
      wishlist: [],

      addToWishlist: (product) =>
        set((state) => {
          const normalized = normalizeWishlistItem(product);
          if (!normalized) return state;

          const exists = state.wishlist.some(
            (item) => String(item.id) === String(normalized.id)
          );
          if (exists) return state;

          return {
            wishlist: [...state.wishlist, normalized],
          };
        }),

      removeFromWishlist: (productId) =>
        set((state) => ({
          wishlist: state.wishlist.filter(
            (item) => String(item.id) !== String(productId)
          ),
        })),

      toggleWishlist: (product) => {
        const normalized = normalizeWishlistItem(product);
        if (!normalized) return false;

        const exists = get().wishlist.some(
          (item) => String(item.id) === String(normalized.id)
        );

        if (exists) {
          get().removeFromWishlist(normalized.id);
          return false;
        }

        get().addToWishlist(normalized);
        return true;
      },

      isInWishlist: (productId) =>
        get().wishlist.some(
          (item) => String(item.id) === String(productId)
        ),

      clearWishlist: () => set({ wishlist: [] }),
    }),
    {
      name: WISHLIST_STORAGE_KEY,
      version: 1,
      storage: safeWishlistStorage,
      partialize: (state) => ({ wishlist: state.wishlist }),
      migrate: (persistedState) => ({
        wishlist: sanitizeWishlist(persistedState?.wishlist),
      }),
      merge: (persistedState, currentState) => {
        const persistedWishlist = persistedState?.wishlist;
        if (!Array.isArray(persistedWishlist)) {
          return currentState;
        }
        return {
          ...currentState,
          wishlist: sanitizeWishlist(persistedWishlist),
        };
      },
    }
  )
);
