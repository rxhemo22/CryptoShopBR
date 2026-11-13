import axios from "axios";
import apiClient from "./client";
import { mockCategories, mockProducts } from "@/data/mockProducts";
import type { Category, Product } from "@/types/models";
import type { PaginatedResponse, ProductListQuery } from "@/types/api";

// Mock data is the default. Set VITE_USE_MOCKS=false to use the real API.
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export interface FilterOptions {
  sizes: string[];
  colors: Array<{ name: string; hex: string }>;
}

export function categorySlug(product: Product): string {
  return typeof product.category === "string"
    ? product.category
    : product.category.slug;
}

export function categoryName(product: Product, categories: Category[]): string {
  if (typeof product.category !== "string") return product.category.name;
  return (
    categories.find((c) => c.slug === product.category)?.name ??
    product.category
  );
}

// ─── List ─────────────────────────────────────────────────────────────────────

export async function listProducts(
  query: ProductListQuery = {},
): Promise<PaginatedResponse<Product>> {
  if (!USE_MOCKS) {
    const res = await apiClient.get<PaginatedResponse<Product>>(
      "/api/products",
      { params: query },
    );
    return res.data;
  }

  await delay();
  const {
    page = 1,
    limit = 12,
    category,
    search,
    minPrice,
    maxPrice,
    size,
    color,
    featured,
    sort = "newest",
  } = query;

  let items = mockProducts.filter((p) => p.isActive);

  if (category) items = items.filter((p) => categorySlug(p) === category);
  if (search) {
    const q = search.toLowerCase().trim();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }
  if (minPrice !== undefined)
    items = items.filter((p) => p.basePrice >= minPrice);
  if (maxPrice !== undefined)
    items = items.filter((p) => p.basePrice <= maxPrice);
  if (size)
    items = items.filter((p) =>
      p.variants.some((v) => v.size === size && v.stock > 0),
    );
  if (color) {
    items = items.filter((p) =>
      p.variants.some(
        (v) => v.color?.toLowerCase() === color.toLowerCase() && v.stock > 0,
      ),
    );
  }
  if (featured !== undefined)
    items = items.filter((p) => p.isFeatured === featured);

  switch (sort) {
    case "price_asc":
      items.sort((a, b) => a.basePrice - b.basePrice);
      break;
    case "price_desc":
      items.sort((a, b) => b.basePrice - a.basePrice);
      break;
    case "popular":
      items.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      break;
    default:
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  return {
    success: true,
    data: items.slice(start, start + limit),
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

// ─── Single product (null when not found) ─────────────────────────────────────

export async function getProduct(slug: string): Promise<Product | null> {
  if (!USE_MOCKS) {
    try {
      const res = await apiClient.get<{ success: boolean; data: Product }>(
        `/api/products/${encodeURIComponent(slug)}`,
      );
      return res.data.data ?? null;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) return null;
      throw err;
    }
  }

  await delay();
  return mockProducts.find((p) => p.slug === slug && p.isActive) ?? null;
}

// ─── Categories and filter options ────────────────────────────────────────────

export async function listCategories(): Promise<Category[]> {
  if (!USE_MOCKS) {
    const res = await apiClient.get<{ success: boolean; data: Category[] }>(
      "/api/categories",
    );
    return res.data.data ?? [];
  }
  await delay(100);
  return [...mockCategories].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getFilterOptions(): Promise<FilterOptions> {
  if (!USE_MOCKS) {
    const res = await apiClient.get<{ success: boolean; data: FilterOptions }>(
      "/api/products/filters",
    );
    return res.data.data ?? { sizes: [], colors: [] };
  }

  await delay(100);
  const sizeOrder = ["XS", "S", "M", "L", "XL", "28", "30", "32", "34", "36"];
  const sizes = new Set<string>();
  const colors = new Map<string, string>();

  for (const p of mockProducts) {
    for (const v of p.variants) {
      if (v.size && v.size !== "One size") sizes.add(v.size);
      if (v.color && v.colorHex) colors.set(v.color, v.colorHex);
    }
  }

  return {
    sizes: [...sizes].sort(
      (a, b) => sizeOrder.indexOf(a) - sizeOrder.indexOf(b),
    ),
    colors: [...colors].map(([name, hex]) => ({ name, hex })),
  };
}
