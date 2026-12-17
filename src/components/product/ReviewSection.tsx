"use client";

import { useState, useEffect, useCallback } from "react";
import { reviewApi } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import { RatingStars } from "@/components/ui/RatingStars";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { Review } from "@/types";

interface ReviewSectionProps {
  productId: string;
}

export function ReviewSection({ productId }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<"newest" | "helpful">("newest");
  const pageSize = 10;

  const loadReviews = useCallback(
    async (p: number, s: "newest" | "helpful" = sort) => {
      setLoading(true);
      try {
        const data = await reviewApi.getProductReviews(productId, { page: p, pageSize, sort: s });
        setReviews(data.items || []);
        setAverageRating(data.averageRating || 0);
        setTotalCount(data.totalCount || 0);
        setPage(data.page || p);
      } catch {
        setReviews([]);
        setAverageRating(0);
        setTotalCount(0);
      }
      setLoading(false);
    },
    [productId, sort]
  );

  useEffect(() => {
    loadReviews(1, sort);
  }, [loadReviews, sort]);

  const totalPages = Math.ceil(totalCount / pageSize);

  const handleLike = async (reviewId: string) => {
    try {
      const result = await reviewApi.toggleLike(reviewId);
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, likedByMe: result.liked, likeCount: result.likeCount } : r))
      );
    } catch {
      toast.error("Không thể thực hiện");
    }
  };

  const handleHelpful = async (reviewId: string) => {
    try {
      const result = await reviewApi.toggleHelpful(reviewId);
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, helpfulByMe: result.helpful, helpfulCount: result.helpfulCount } : r
        )
      );
    } catch {
      toast.error("Không thể thực hiện");
    }
  };

  return (
    <section aria-label="Đánh giá sản phẩm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink-primary">Đánh giá sản phẩm</h2>
        {totalCount > 0 && (
          <label className="flex items-center gap-2 text-xs text-ink-secondary">
            <span className="hidden sm:inline">Sắp xếp:</span>
            <select
              aria-label="Sắp xếp đánh giá"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as "newest" | "helpful");
                setPage(1);
              }}
              className="h-8 rounded-sm border border-surface-300 bg-white px-2 text-xs text-ink-primary focus:border-primary focus:outline-none"
            >
              <option value="newest">Mới nhất</option>
              <option value="helpful">Hữu ích nhất</option>
            </select>
          </label>
        )}
      </div>

      {loading && page === 1 ? (
        <div className="space-y-5">
          <div className="skeleton h-20 w-full" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="skeleton h-9 w-9 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-40" />
                <div className="skeleton h-3 w-24" />
                <div className="skeleton h-12 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 rounded-sm bg-primary-50/60 px-4 py-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-primary">
                {totalCount > 0 ? averageRating.toFixed(1) : "--"}
              </span>
              <span className="text-sm text-ink-secondary">trên 5</span>
            </div>
            <div>
              <RatingStars value={averageRating} starClassName="h-4 w-4" />
              <p className="mt-0.5 text-xs text-ink-secondary">
                {totalCount > 0 ? `${totalCount} đánh giá từ người đã mua` : "Chưa có đánh giá nào"}
              </p>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-100 text-ink-muted">
                <Icon name="chat" className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-ink-primary">Chưa có đánh giá nào</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Hãy mua sản phẩm và chia sẻ cảm nhận của bạn với người mua khác.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-surface-100">
              {reviews.map((review) => (
                <article key={review.id} className="flex gap-3 py-4 first:pt-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-100 text-xs font-bold text-ink-secondary">
                    {review.customerName?.charAt(0)?.toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-medium text-ink-primary">
                        {review.customerName || "Ẩn danh"}
                      </span>
                      {review.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-0.5 rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium leading-none text-emerald-700">
                          <Icon name="check" className="h-3 w-3" strokeWidth={2.4} />
                          Đã mua
                        </span>
                      )}
                      <span className="ml-auto text-xs text-ink-muted">
                        {new Date(review.createdAt).toLocaleDateString("vi-VN")}
                      </span>
                    </div>

                    <div className="mt-1">
                      <RatingStars value={review.rating} starClassName="h-3.5 w-3.5" />
                    </div>

                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-primary">
                      {review.content}
                    </p>

                    {review.images.length > 0 && (
                      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                        {review.images.map((img, i) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={i}
                            src={img}
                            alt={`Ảnh đánh giá ${i + 1}`}
                            className="h-16 w-16 shrink-0 rounded-sm border border-surface-100 object-cover"
                          />
                        ))}
                      </div>
                    )}

                    {review.videos.length > 0 && (
                      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                        {review.videos.map((video, i) => (
                          <video
                            key={i}
                            src={video}
                            controls
                            className="h-20 w-28 shrink-0 rounded-sm bg-black object-cover"
                          />
                        ))}
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center gap-5">
                      <button
                        type="button"
                        onClick={() => handleLike(review.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs transition-colors",
                          review.likedByMe ? "text-primary" : "text-ink-secondary hover:text-primary"
                        )}
                      >
                        <Icon name="heart" filled={review.likedByMe} className="h-3.5 w-3.5" />
                        {review.likeCount > 0 ? review.likeCount : "Thích"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHelpful(review.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs transition-colors",
                          review.helpfulByMe ? "text-emerald-600" : "text-ink-secondary hover:text-emerald-600"
                        )}
                      >
                        <Icon name="check" className="h-3.5 w-3.5" />
                        {review.helpfulCount > 0 ? `${review.helpfulCount} hữu ích` : "Hữu ích"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <Pagination className="mt-4" page={page} totalPages={totalPages} onChange={(next) => loadReviews(next)} />
          )}
        </>
      )}
    </section>
  );
}
