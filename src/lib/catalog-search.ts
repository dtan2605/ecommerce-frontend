import { catalogApi } from "@/lib/api";
import type {
  ProductListItem,
  SearchHit,
  SearchResult,
  SearchFacets,
  PriceSegment,
} from "@/types";

export interface CatalogSearchParams {
  q?: string;
  categoryId?: string;
  brandId?: string;
  segment?: string;
  priceFrom?: number;
  priceTo?: number;
  rating?: number;
  sort?: string;
  page?: number;
  pageSize?: number;
}

/** Lowercases and strips Vietnamese diacritics so "dien thoai" matches "Điện thoại". */
export function normalizeText(text: string): string {
  return (text || "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const PRICE_BUCKETS: { from: number; to?: number; label: string }[] = [
  { from: 0, to: 5_000_000, label: "Dưới 5 triệu" },
  { from: 5_000_000, to: 15_000_000, label: "5 - 15 triệu" },
  { from: 15_000_000, to: 30_000_000, label: "15 - 30 triệu" },
  { from: 30_000_000, to: undefined, label: "Trên 30 triệu" },
];

export function toSearchHit(product: ProductListItem): SearchHit {
  return {
    productId: product.id,
    name: product.name,
    slug: product.slug,
    description: "",
    categoryName: product.category?.name,
    categorySlug: product.category?.slug,
    brandName: product.brand?.name,
    minPrice: product.minPrice,
    maxPrice: product.maxPrice,
    priceSegment: product.priceSegment,
    thumbnailUrl: product.thumbnailUrl,
    rating: product.rating,
    reviewCount: product.reviewCount,
    soldCount: product.soldCount ?? 0,
  };
}

let catalogCache: { items: ProductListItem[]; at: number } | null = null;

async function fetchAllCatalogProducts(): Promise<ProductListItem[]> {
  if (catalogCache && Date.now() - catalogCache.at < 60_000) return catalogCache.items;
  const first = await catalogApi.getProducts({ page: 1, pageSize: 100, sortBy: "newest" });
  let items = [...first.items];
  const maxPages = Math.min(first.totalPages || 1, 10);
  for (let page = 2; page <= maxPages; page += 1) {
    const next = await catalogApi.getProducts({ page, pageSize: 100, sortBy: "newest" });
    items = items.concat(next.items);
  }
  catalogCache = { items, at: Date.now() };
  return items;
}

/**
 * Client-side search suggestions built from the catalogue, used when the
 * search service's autocomplete endpoint is unavailable or returns nothing.
 */
export async function fallbackAutocomplete(q: string, limit = 8): Promise<{ text: string; type: string; id?: string }[]> {
  const needle = normalizeText(q).trim();
  if (!needle) return [];
  const tokens = needle.split(/\s+/);
  const all = await fetchAllCatalogProducts();
  const matched = all
    .filter((p) => {
      const haystack = normalizeText(
        [p.name, p.category?.name, p.brand?.name].filter(Boolean).join(" ")
      );
      return tokens.every((t) => haystack.includes(t));
    })
    .map((p) => {
      const name = normalizeText(p.name);
      const rank = name.startsWith(needle) ? 0 : name.includes(needle) ? 1 : 2;
      return { product: p, rank };
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, Math.max(1, limit));

  return matched.map(({ product }) => ({
    id: product.id,
    text: product.name,
    type: "product",
  }));
}

function matchesQuery(product: ProductListItem, q: string): boolean {
  const needle = normalizeText(q).trim();
  if (!needle) return true;
  const haystack = normalizeText(
    [product.name, product.category?.name, product.brand?.name, product.slug].filter(Boolean).join(" ")
  );
  return needle.split(/\s+/).every((token) => haystack.includes(token));
}

/**
 * Client-side catalogue search used when the Elasticsearch search service is
 * unavailable. It mirrors the same filters/sorting contract as /api/v1/search
 * so the search page keeps working instead of showing an empty result.
 */
export async function fallbackSearch(params: CatalogSearchParams): Promise<SearchResult> {
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize || 20));
  const all = await fetchAllCatalogProducts();

  // Facets are computed on the query-matched set (before refining filters),
  // similar to how a faceted search engine behaves.
  const queryMatched = all.filter((p) => matchesQuery(p, params.q || ""));

  const countBy = <T,>(items: T[], key: (item: T) => string | undefined) => {
    const map = new Map<string, number>();
    items.forEach((item) => {
      const k = key(item);
      if (!k) return;
      map.set(k, (map.get(k) || 0) + 1);
    });
    return map;
  };

  const catCounts = countBy(queryMatched, (p) => p.category?.id);
  const brandCounts = countBy(queryMatched, (p) => p.brand?.id);
  const segCounts = countBy(queryMatched, (p) => p.priceSegment as string | undefined);

  const facets: SearchFacets = {
    categories: Array.from(catCounts.entries()).map(([key, count]) => ({
      key,
      label: all.find((p) => p.category?.id === key)?.category?.name || key,
      count,
    })),
    brands: Array.from(brandCounts.entries()).map(([key, count]) => ({
      key,
      label: all.find((p) => p.brand?.id === key)?.brand?.name || key,
      count,
    })),
    segments: Array.from(segCounts.entries()).map(([key, count]) => ({ key, count })),
    ratings: [5, 4, 3, 2, 1].map((star) => ({
      key: String(star),
      label: `${star} sao`,
      count: queryMatched.filter((p) => (p.rating || 0) >= star).length,
    })),
    priceRanges: PRICE_BUCKETS.map((bucket) => ({
      from: bucket.from,
      to: bucket.to,
      label: bucket.label,
      count: queryMatched.filter(
        (p) =>
          p.maxPrice >= bucket.from && (bucket.to === undefined || p.minPrice <= bucket.to)
      ).length,
    })),
  };

  let filtered = queryMatched.filter((p) => {
    if (params.categoryId && p.category?.id !== params.categoryId) return false;
    if (params.brandId && p.brand?.id !== params.brandId) return false;
    if (params.segment && p.priceSegment !== (params.segment as PriceSegment)) return false;
    if (params.priceFrom !== undefined && p.maxPrice < params.priceFrom) return false;
    if (params.priceTo !== undefined && p.minPrice > params.priceTo) return false;
    if (params.rating !== undefined && (p.rating || 0) < params.rating) return false;
    return true;
  });

  const q = normalizeText(params.q || "").trim();
  const score = (p: ProductListItem) => {
    if (!q) return 0;
    const name = normalizeText(p.name);
    if (name === q) return 3;
    if (name.startsWith(q)) return 2;
    if (normalizeText(`${p.name} ${p.category?.name || ""} ${p.brand?.name || ""}`).includes(q)) return 1;
    return 0;
  };

  const sort = params.sort || "-relevance";
  filtered = [...filtered];
  filtered.sort((a, b) => {
    switch (sort) {
      case "price_asc":
      case "+price":
        return a.minPrice - b.minPrice;
      case "price_desc":
      case "-price":
        return b.minPrice - a.minPrice;
      case "rating":
      case "-rating":
        return (b.rating || 0) - (a.rating || 0) || b.reviewCount - a.reviewCount;
      case "soldCount":
      case "-soldCount":
        return (b.soldCount ?? 0) - (a.soldCount ?? 0) || (b.rating || 0) - (a.rating || 0);
      case "newest":
      case "-createdAt":
        return 0; // catalogue order is already newest-first
      default: {
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        return (b.rating || 0) - (a.rating || 0);
      }
    }
  });

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  return {
    data: pageItems.map((p) => toSearchHit(p)),
    meta: {
      totalCount,
      page: safePage,
      pageSize,
      totalPages,
      facets,
    },
  };
}
