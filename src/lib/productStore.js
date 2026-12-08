import { create } from "zustand";
import { supabase } from "./supabaseClient";
export {
  SORT_OPTIONS,
  getUniqueCategories,
  filterAndSortProducts,
} from "./productUtils";

let fetchPromise = null;

export const useProductStore = create((set, get) => ({
  products: [],
  loading: false,
  error: null,
  hasLoaded: false,

  fetchProducts: async ({ force = false } = {}) => {
    const state = get();
    if (state.hasLoaded && !force && state.products.length > 0) {
      return state.products;
    }
    if (fetchPromise && !force) {
      return fetchPromise;
    }

    set({ loading: true, error: null });

    fetchPromise = (async () => {
      try {
        const { data, error } = await supabase.from("products").select("*");
        if (error) {
          set({ error: error.message, loading: false, hasLoaded: false });
          return [];
        }
        const rows = Array.isArray(data) ? data : [];
        set({ products: rows, loading: false, error: null, hasLoaded: true });
        return rows;
      } catch (err) {
        set({
          error: err?.message || "Failed to load products.",
          loading: false,
          hasLoaded: false,
        });
        return [];
      } finally {
        fetchPromise = null;
      }
    })();

    return fetchPromise;
  },
}));
