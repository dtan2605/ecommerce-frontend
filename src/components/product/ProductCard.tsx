"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ProductImage } from "@/components/ui/ProductImage";
import { RatingStars } from "@/components/ui/RatingStars";
import { Icon } from "@/components/ui/Icon";
import { SegmentBadge } from "@/components/product/SegmentBadge";
import { useAuth } from "@/lib/auth-context";
import { discountPercent, formatCompact, formatPrice, cn } from "@/lib/utils";
import {
  ensureWishlist,
  getWishlistServerSnapshot,
  getWishlistSnapshot,
  subscribeWishlist,
  toggleWishlist,
} from "@/lib/wishlist-store";
import toast from "react-hot-toast";
import type { ProductListItem } from "@/types";

interface ProductCardProps {
  product: ProductListItem;
  /** Optional reason shown under the card (recommendation rows). */
  reason?: string;
}

export function ProductCard({ product, reason }: ProductCardProps) {
  const { user } = useAuth();
  const wished = useSyncExternalStore(subscribeWishlist, getWishlistSnapshot, getWishlistServerSnapshot).has(product.id);
  const [pendingWish, setPendingWish] = useState(false);

  useEffect(() => {
    if (user) ensureWishlist(user.id);
  }, [user]);

  const handleWishToggle = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!user) {
        toast.error("Vui lòng đăng nhập để lưu sản phẩm yêu thích");
        return;
      }
      setPendingWish(true);
      try {
        const added = await toggleWishlist(product.id, {
          productName: product.name,
          slug: product.slug,
          thumbnailUrl: product.thumbnailUrl,
          minPrice: product.minPrice,
        });
        toast.success(added ? "Đã thêm vào yêu thích" : "Đã xóa khỏi yêu thích");
      } catch {
        toast.error("Không thể thực hiện, vui lòng thử lại");
      } finally {
        setPendingWish(false);
      }
    },
    [product, user]
  );

  const discount = discountPercent(product.originalPrice, product.minPrice);
  const hasRange = product.maxPrice > product.minPrice;
  const ratingValue = product.rating || 0;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <Link href={`/products/${product.id}`} className="flex h-full flex-col">
        <div className="relative">
          <ProductImage
            src={product.thumbnailUrl}
            alt={product.name}
            categorySlug={product.category?.slug}
            className="aspect-square w-full"
            iconClassName="h-16 w-16"
          />

          {discount > 0 && (
            <span className="absolute right-0 top-0 flex flex-col items-center rounded-bl-sm bg-primary px-1.5 pb-1 pt-1.5 text-white">
              <span className="text-xs font-bold leading-none">{discount}%</span>
              <span className="mt-0.5 text-[9px] font-semibold uppercase leading-none">Giảm</span>
            </span>
          )}

          {product.status === "pending" && (
            <span className="absolute left-1.5 top-1.5 rounded-sm bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              Chờ duyệt
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-2.5">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-ink-primary transition-colors group-hover:text-primary">
            {product.name}
          </h3>

          <div className="mt-1.5 flex h-4 items-center gap-1.5 text-[11px] text-ink-secondary">
            {product.reviewCount > 0 ? (
              <>
                <RatingStars value={ratingValue} starClassName="h-3 w-3" />
                <span className="font-medium text-ink-primary">{ratingValue.toFixed(1)}</span>
                <span className="text-ink-muted">({product.reviewCount})</span>
              </>
            ) : (
              <span className="text-ink-muted">Chưa có đánh giá</span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-base font-semibold leading-none text-primary">
              {formatPrice(product.minPrice)}
            </span>
            {hasRange && (
              <span className="text-xs font-medium text-primary/90">
                - {formatPrice(product.maxPrice)}
              </span>
            )}
            {discount > 0 && product.originalPrice && (
              <span className="text-[11px] text-ink-muted line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between gap-1.5 pt-2">
            <SegmentBadge segment={product.priceSegment} />
            {product.soldCount && product.soldCount > 0 ? (
              <span className="ml-auto shrink-0 text-[11px] text-ink-secondary">
                Đã bán {formatCompact(product.soldCount)}
              </span>
            ) : product.brand?.name ? (
              <span className="ml-auto truncate text-[11px] text-ink-muted">{product.brand.name}</span>
            ) : null}
          </div>

          {reason && (
            <p className="mt-1.5 line-clamp-1 border-t border-surface-100 pt-1.5 text-[11px] text-ink-muted">
              {reason}
            </p>
          )}
        </div>
      </Link>

      <button
        type="button"
        onClick={handleWishToggle}
        disabled={pendingWish}
        aria-label={wished ? "Xóa khỏi yêu thích" : "Thêm vào yêu thích"}
        aria-pressed={wished}
        className={cn(
          "absolute left-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-card transition-colors",
          wished ? "text-primary" : "text-ink-secondary hover:text-primary"
        )}
      >
        <Icon name="heart" filled={wished} className="h-4 w-4" />
      </button>
    </div>
  );
}
