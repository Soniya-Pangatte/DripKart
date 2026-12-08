import { create } from "zustand";
import { persist } from "zustand/middleware";

export const CART_STORAGE_KEY = "dripkart-cart-storage";

export function parsePrice(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value >= 0 ? value : 0;
  }
  const parsed = Number(String(value ?? "").replace(/[^0-9.-]+/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function formatAmount(value) {
  const numeric = parsePrice(value);
  const rounded = Math.round(numeric * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

export function createCartItemId(productId, color = null, size = null) {
  const baseId = String(productId ?? "").trim();
  const normalizedColor = color ? String(color).trim().toLowerCase() : "default";
  const normalizedSize = size ? String(size).trim().toLowerCase() : "default";
  return `${baseId}::${normalizedColor}::${normalizedSize}`;
}

export function normalizeCartItem(product, fallbackQty = 1) {
  if (!product || typeof product !== "object") return null;

  const rawProductId = product.productId ?? product.id;
  if (rawProductId === undefined || rawProductId === null || String(rawProductId).trim() === "") {
    return null;
  }

  const color = product.color ? String(product.color).trim() : null;
  const size = product.size ? String(product.size).trim() : null;
  const parsedQty = Math.floor(Number(product.qty ?? fallbackQty));
  const qty = Number.isFinite(parsedQty) && parsedQty >= 1 ? parsedQty : 1;

  return {
    id: createCartItemId(rawProductId, color, size),
    productId: rawProductId,
    name: String(product.name || "Untitled Product").trim(),
    image: typeof product.image === "string" ? product.image : "",
    price: parsePrice(product.price),
    color,
    size,
    qty,
  };
}

function sanitizeCartList(items) {
  if (!Array.isArray(items)) return [];

  const merged = new Map();
  for (const rawItem of items) {
    const normalized = normalizeCartItem(rawItem, rawItem?.qty ?? 1);
    if (!normalized) continue;

    const existing = merged.get(normalized.id);
    if (existing) {
      merged.set(normalized.id, {
        ...existing,
        qty: existing.qty + normalized.qty,
      });
    } else {
      merged.set(normalized.id, normalized);
    }
  }

  return Array.from(merged.values());
}

const safeCartStorage = {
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

export const useCartStore = create(
  persist(
    (set) => ({
      cart: [],

      addToCart: (product, quantity = 1) =>
        set((state) => {
          const normalized = normalizeCartItem(product, quantity);
          if (!normalized) return state;

          const existing = state.cart.find(
            (item) => item.id === normalized.id
          );

          if (existing) {
            return {
              cart: state.cart.map((item) =>
                item.id === normalized.id
                  ? { ...item, qty: item.qty + normalized.qty }
                  : item
              ),
            };
          }

          return {
            cart: [...state.cart, normalized],
          };
        }),

      increaseQty: (id) =>
        set((state) => ({
          cart: state.cart.map((item) =>
            item.id === id
              ? { ...item, qty: item.qty + 1 }
              : item
          ),
        })),

      decreaseQty: (id) =>
        set((state) => ({
          cart: state.cart.map((item) =>
            item.id === id && item.qty > 1
              ? { ...item, qty: item.qty - 1 }
              : item
          ),
        })),

      updateQuantity: (id, qty) =>
        set((state) => {
          const parsed = Math.floor(Number(qty));
          const safeQty = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
          return {
            cart: state.cart.map((item) =>
              item.id === id ? { ...item, qty: safeQty } : item
            ),
          };
        }),

      removeFromCart: (id) =>
        set((state) => ({
          cart: state.cart.filter((item) => item.id !== id),
        })),

      clearCart: () => set({ cart: [] }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: safeCartStorage,
      partialize: (state) => ({ cart: state.cart }),
      migrate: (persistedState) => ({
        cart: sanitizeCartList(persistedState?.cart),
      }),
      merge: (persistedState, currentState) => {
        const persistedCart = persistedState?.cart;
        if (!Array.isArray(persistedCart)) {
          return currentState;
        }
        return {
          ...currentState,
          cart: sanitizeCartList(persistedCart),
        };
      },
    }
  )
);