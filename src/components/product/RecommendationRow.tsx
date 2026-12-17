"use client";

import Link from "next/link";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { Icon } from "@/components/ui/Icon";
import type { ProductListItem, RecommendedProduct } from "@/types";

function toProductListItem(r: RecommendedProduct): ProductListItem {
  return {
    id: r.productId,
    name: r.name,
    slug: r.slug || "",
    thumbnailUrl: r.thumbnailUrl,
    minPrice: r.price,
    maxPrice: r.price,
    originalPrice: r.originalPrice,
    soldCount: r.soldCount,
    rating: r.rating,
    reviewCount: r.reviewCount,
  };
}

interface RecommendationRowProps {
  title: string;
  products: RecommendedProduct[];
  loading?: boolean;
  viewAllHref?: string;
  /** Smaller heading used when embedded in another white section. */
  compact?: boolean;
}

export function RecommendationRow({ title, products, loading, viewAllHref, compact = false }: RecommendationRowProps) {
  if (loading) {
    return (
      <section className={compact ? "" : "container-shop py-4"}>
        <div className="mb-3 h-5 w-40 animate-pulse rounded bg-surface-200" />
        <div className="flex gap-2.5 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="w-[168px] shrink-0 sm:w-[190px]">
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className={compact ? "" : "container-shop py-4"}>
      {(title || viewAllHref) && (
        <div className="mb-3 flex items-end justify-between gap-3">
          {title ? (
            <h2 className="text-base font-bold uppercase tracking-tight text-ink-primary">{title}</h2>
          ) : (
            <span />
          )}
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary transition-colors hover:text-primary-700"
            >
              Xem tất cả
              <Icon name="chevron-right" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}
      <div className="shop-scroll -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-2">
        {products.map((r) => (
          <div key={r.productId} className="w-[168px] shrink-0 snap-start sm:w-[190px]">
            <ProductCard product={toProductListItem(r)} reason={r.reason} />
          </div>
        ))}
      </div>
    </section>
  );
}
