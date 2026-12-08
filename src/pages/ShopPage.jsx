import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import {
  SORT_OPTIONS,
  filterAndSortProducts,
  getUniqueCategories,
  useProductStore,
} from "@/lib/productStore";
import { formatAmount } from "@/lib/cartStore";

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";

  const products = useProductStore((state) => state.products);
  const loading = useProductStore((state) => state.loading);
  const error = useProductStore((state) => state.error);
  const fetchProducts = useProductStore((state) => state.fetchProducts);

  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Keep local search input synced when Navbar updates ?q=
  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);

  // Debounce syncing ShopPage search input back to URL ?q=
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchQuery.trim();
      const currentUrlTrimmed = urlQuery.trim();
      if (trimmed !== currentUrlTrimmed) {
        const next = new URLSearchParams(searchParams);
        if (trimmed) {
          next.set("q", trimmed);
        } else {
          next.delete("q");
        }
        setSearchParams(next, { replace: true });
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, urlQuery, searchParams, setSearchParams]);

  const categories = useMemo(() => getUniqueCategories(products), [products]);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        searchQuery,
        category: selectedCategory,
        minPrice,
        maxPrice,
        sortBy,
      }),
    [products, searchQuery, selectedCategory, minPrice, maxPrice, sortBy]
  );

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      selectedCategory !== "all" ||
      minPrice !== "" ||
      maxPrice !== "" ||
      sortBy !== "featured"
  );

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("featured");
    if (searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("q");
      setSearchParams(next, { replace: true });
    }
  };

  if (loading && products.length === 0) {
    return (
      <div className="flex h-[600px] items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <p className="text-sm font-medium tracking-widest uppercase text-[var(--text-secondary)]">
          Loading collection...
        </p>
      </div>
    );
  }

  if (error && products.length === 0) {
    return (
      <div className="flex h-[600px] items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] px-4">
        <p className="text-lg font-light text-red-700 bg-red-50 p-4 rounded-xl border border-red-200">
          Failed to load products: {error}
        </p>
      </div>
    );
  }

  return (
    <main className="grow bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full min-h-[80vh]">
      <div className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl font-serif font-light mb-4">Shop All</h1>
          <p className="text-[var(--text-secondary)] font-light text-lg">
            Discover our complete collection.
          </p>
        </div>
        <p className="text-sm text-[var(--text-muted)]">
          Showing {filteredProducts.length} of {products.length}{" "}
          {products.length === 1 ? "product" : "products"}
        </p>
      </div>

      {/* Search, Filters & Sorting Bar */}
      <section
        aria-label="Search and filter products"
        className="mb-12 rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-5 sm:p-6 shadow-[var(--shadow-soft)] space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Search Input */}
          <div className="md:col-span-4 relative">
            <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by name..."
              aria-label="Search products by name"
              className="luxury-input pl-10 pr-10 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="luxury-input text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range Filters */}
          <div className="md:col-span-3 grid grid-cols-2 gap-3">
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min ₹"
              aria-label="Minimum price"
              className="luxury-input text-sm"
            />
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max ₹"
              aria-label="Maximum price"
              className="luxury-input text-sm"
            />
          </div>

          {/* Sorting */}
          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="luxury-input text-sm"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-primary)]">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters active</span>
            </div>
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--text-secondary)]"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </section>

      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 px-6 rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-[var(--shadow-soft)] space-y-5">
          <p className="text-xl font-serif font-light text-[var(--text-primary)]">
            No matching products found.
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Try adjusting your search keywords, category, or price range.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="luxury-button-primary"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-12">
          {filteredProducts.map((product) => (
            <Link
              to={`/product/${product.id}`}
              key={product.id}
              className="luxury-card group cursor-pointer block p-5"
            >
              <div className="overflow-hidden mb-5 rounded-xl bg-[var(--bg-section)] border border-[var(--border-primary)] flex items-center justify-center">
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-[350px] md:h-[450px] object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
                />
              </div>
              {product.category && (
                <p className="text-[0.65rem] uppercase tracking-[0.2em] text-[var(--text-muted)] mb-1">
                  {product.category}
                </p>
              )}
              <h3 className="text-lg font-serif font-medium text-[var(--text-primary)] leading-tight hover:underline underline-offset-4 decoration-[var(--border-primary)] transition-all">
                {product.name}
              </h3>
              <p className="text-[var(--text-secondary)] mt-1.5 font-medium">
                ₹{formatAmount(product.price)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
