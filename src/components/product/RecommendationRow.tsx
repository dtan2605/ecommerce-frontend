"use client";

import Link from "next/link";
import { ProductCard } from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ProductListItem, RecommendedProduct } from "@/types";

function toProductListItem(r: RecommendedProduct): ProductListItem {
  return {
    id: r.productId,
    name: r.name,
    slug: r.slug || "",
    thumbnailUrl: r.thumbnailUrl,
    minPrice: r.price,
    maxPrice: r.price,
    rating: r.rating,
    reviewCount: r.reviewCount,
  };
}

interface RecommendationRowProps {
  title: string;
  products: RecommendedProduct[];
  loading?: boolean;
  viewAllHref?: string;
}

export function RecommendationRow({ title, products, loading, viewAllHref }: RecommendationRowProps) {
  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-4 py-8">
        <Skeleton className="h-6 w-48 mb-4" />
        <div className="flex gap-3 overflow-x-auto pb-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="w-52 shrink-0 h-72 bg-gray-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-text-primary">{title}</h2>
        {viewAllHref && (
          <Link href={viewAllHref} className="text-sm text-primary font-medium hover:underline">
            Xem thêm →
          </Link>
        )}
      </div>
      <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 scroll-smooth">
        {products.map((r) => (
          <div key={r.productId} className="w-44 md:w-48 shrink-0">
            <ProductCard product={toProductListItem(r)} />
            <p className="text-[11px] text-text-secondary mt-1.5 line-clamp-1 text-center">
              {r.reason}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
