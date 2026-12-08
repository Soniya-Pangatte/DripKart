import { parsePrice } from "./cartStore.js";

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "name-desc", label: "Name: Z to A" },
];

export function getUniqueCategories(products) {
  if (!Array.isArray(products)) return [];
  const seen = new Map();

  for (const product of products) {
    const rawCategory =
      typeof product?.category === "string" ? product.category.trim() : "";
    if (!rawCategory) continue;
    const key = rawCategory.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, rawCategory);
    }
  }

  return Array.from(seen.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
}

export function filterAndSortProducts(
  products,
  {
    searchQuery = "",
    category = "all",
    minPrice = "",
    maxPrice = "",
    sortBy = "featured",
  } = {}
) {
  if (!Array.isArray(products)) return [];

  const normalizedQuery = String(searchQuery ?? "").trim().toLowerCase();
  const normalizedCategory = String(category ?? "all").trim().toLowerCase();

  const hasMin =
    minPrice !== "" && minPrice !== null && minPrice !== undefined;
  const hasMax =
    maxPrice !== "" && maxPrice !== null && maxPrice !== undefined;
  const parsedMin = hasMin ? Number(minPrice) : null;
  const parsedMax = hasMax ? Number(maxPrice) : null;

  const filtered = products.filter((product) => {
    if (!product || typeof product !== "object") return false;

    if (normalizedQuery) {
      const name = String(product.name ?? "").toLowerCase();
      if (!name.includes(normalizedQuery)) {
        return false;
      }
    }

    if (normalizedCategory && normalizedCategory !== "all") {
      const productCategory = String(product.category ?? "").trim().toLowerCase();
      if (productCategory !== normalizedCategory) {
        return false;
      }
    }

    const numericPrice = parsePrice(product.price);

    if (parsedMin !== null && Number.isFinite(parsedMin) && numericPrice < parsedMin) {
      return false;
    }

    if (parsedMax !== null && Number.isFinite(parsedMax) && numericPrice > parsedMax) {
      return false;
    }

    return true;
  });

  if (sortBy === "featured" || !sortBy) {
    return [...filtered];
  }

  return [...filtered].sort((a, b) => {
    if (sortBy === "price-asc") {
      return parsePrice(a.price) - parsePrice(b.price);
    }
    if (sortBy === "price-desc") {
      return parsePrice(b.price) - parsePrice(a.price);
    }
    if (sortBy === "name-asc") {
      return String(a.name ?? "").localeCompare(String(b.name ?? ""), undefined, {
        sensitivity: "base",
      });
    }
    if (sortBy === "name-desc") {
      return String(b.name ?? "").localeCompare(String(a.name ?? ""), undefined, {
        sensitivity: "base",
      });
    }
    return 0;
  });
}
