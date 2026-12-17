import type { PriceSegment } from "@/types";

/**
 * Locally remembered products the shopper opened, so the home and detail pages
 * can show a "Sản phẩm đã xem" shelf without needing a backend history API.
 */
export interface RecentProduct {
  id: string;
  name: string;
  minPrice: number;
  maxPrice: number;
  thumbnailUrl?: string;
  rating: number;
  reviewCount: number;
  priceSegment?: PriceSegment;
  categorySlug?: string;
}

const KEY = "ecom.recently_viewed";
const MAX = 12;

export function getRecentlyViewed(): RecentProduct[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as RecentProduct[]) : [];
  } catch {
    return [];
  }
}

export function rememberViewed(product: RecentProduct): void {
  if (typeof window === "undefined") return;
  try {
    const current = getRecentlyViewed().filter((item) => item.id !== product.id);
    window.localStorage.setItem(KEY, JSON.stringify([product, ...current].slice(0, MAX)));
  } catch {
    // storage full or disabled — non critical
  }
}
