import { wishlistApi } from "@/lib/api";

/**
 * Tiny shared store for the wishlist so a page with 20 product cards makes
 * one request instead of 20, and every card stays in sync when one is toggled.
 */
const EMPTY: Set<string> = new Set();
let ids: Set<string> = new Set();
let loadedFor: string | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeWishlist(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getWishlistSnapshot(): Set<string> {
  return ids;
}

export function getWishlistServerSnapshot(): Set<string> {
  return EMPTY;
}

export function resetWishlist(): void {
  ids = new Set();
  loadedFor = null;
  emit();
}

/** Loads the wishlist once per signed-in user. */
export async function ensureWishlist(userId: string): Promise<void> {
  if (loadedFor === userId) return;
  if (inflight) return inflight;
  inflight = wishlistApi
    .getMyWishlist()
    .then((items) => {
      ids = new Set(items.map((item) => item.productId));
      loadedFor = userId;
      emit();
    })
    .catch(() => {
      // Keep an empty set; the card simply renders as not-wished.
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export async function toggleWishlist(
  productId: string,
  info: { productName?: string; slug?: string; thumbnailUrl?: string; minPrice?: number }
): Promise<boolean> {
  if (ids.has(productId)) {
    await wishlistApi.remove(productId);
    const next = new Set(ids);
    next.delete(productId);
    ids = next;
    emit();
    return false;
  }
  await wishlistApi.add(productId, info);
  const next = new Set(ids);
  next.add(productId);
  ids = next;
  emit();
  return true;
}
