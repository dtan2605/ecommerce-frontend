"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/Card";
import { formatPrice, truncate, cn } from "@/lib/utils";
import { wishlistApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { SegmentBadge } from "@/components/product/SegmentBadge";
import toast from "react-hot-toast";
import type { ProductListItem } from "@/types";

interface ProductCardProps {
  product: ProductListItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const { user } = useAuth();
  const [wished, setWished] = useState(false);
  const [wishlistLoaded, setWishlistLoaded] = useState(false);

  useEffect(() => {
    if (!user) return;
    wishlistApi.getMyWishlist().then((items) => {
      setWished(items.some((i) => i.productId === product.id));
      setWishlistLoaded(true);
    }).catch(() => setWishlistLoaded(true));
  }, [user, product.id]);

  const handleWishToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { toast.error("Vui lòng đăng nhập"); return; }
    try {
      if (wished) {
        await wishlistApi.remove(product.id);
        setWished(false);
      } else {
        await wishlistApi.add(product.id, { productName: product.name, slug: product.slug, thumbnailUrl: product.thumbnailUrl, minPrice: product.minPrice });
        setWished(true);
      }
    } catch {
      toast.error("Không thể thực hiện");
    }
  };

  return (
    <div className="relative group">
      <Link href={`/products/${product.id}`}>
        <Card hover className="h-full flex flex-col">
          <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-100 mb-3">
            <img
              src={product.thumbnailUrl || "/placeholder.svg"}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
            {product.status === "pending" && (
              <span className="absolute top-2 left-2 px-2 py-0.5 text-xs font-medium bg-warning text-white rounded-full">
                Chờ duyệt
              </span>
            )}
            <div className="absolute bottom-2 left-2">
              <SegmentBadge segment={product.priceSegment} />
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-1">
            <h3 className="text-sm font-medium text-text-primary line-clamp-2 leading-5">
              {truncate(product.name, 50)}
            </h3>

            {product.category && (
              <span className="text-xs text-primary font-medium">{product.category.name}</span>
            )}

            <div className="flex items-center gap-1 text-xs text-text-secondary">
              <span className="text-yellow-500">★</span>
              <span>{product.rating.toFixed(1)}</span>
              <span>({product.reviewCount})</span>
            </div>

            <div className="mt-auto pt-2">
              {product.minPrice === product.maxPrice ? (
                <span className="text-base font-bold text-primary">
                  {formatPrice(product.minPrice)}
                </span>
              ) : (
                <span className="text-base font-bold text-primary">
                  {formatPrice(product.minPrice)} - {formatPrice(product.maxPrice)}
                </span>
              )}
            </div>
          </div>
        </Card>
      </Link>
      <button
        onClick={handleWishToggle}
        className={`absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full bg-white/80 shadow-sm transition-colors z-10 ${
          wished ? "text-red-500" : "text-text-secondary hover:text-red-400"
        }`}
      >
        <svg className="w-4 h-4" fill={wished ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      </button>
    </div>
  );
}
