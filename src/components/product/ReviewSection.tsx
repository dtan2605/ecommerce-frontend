"use client";

import { useState, useEffect, useCallback } from "react";
import { reviewApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import toast from "react-hot-toast";
import type { Review } from "@/types";

interface ReviewSectionProps {
  productId: string;
}

const RATING_LABELS: Record<number, string> = {
  1: "Rất tệ",
  2: "Tệ",
  3: "Bình thường",
  4: "Tốt",
  5: "Rất tốt",
};

export function ReviewSection({ productId }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<"newest" | "helpful">("newest");
  const pageSize = 10;

  const loadReviews = useCallback(async (p: number, s: string = sort) => {
    setLoading(true);
    try {
      const data = await reviewApi.getProductReviews(productId, { page: p, pageSize, sort: s });
      setReviews(data.items);
      setAverageRating(data.averageRating);
      setTotalCount(data.totalCount);
      setPage(data.page);
    } catch {
      // silent
    }
    setLoading(false);
  }, [productId, sort]);

  useEffect(() => { loadReviews(1, sort); }, [loadReviews, sort]);

  const totalPages = Math.ceil(totalCount / pageSize);

  const handleLike = async (reviewId: string) => {
    try {
      const result = await reviewApi.toggleLike(reviewId);
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, likedByMe: result.liked, likeCount: result.likeCount } : r
        )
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
    <div className="mt-8">
      <h2 className="text-xl font-bold text-text-primary mb-4">Đánh giá sản phẩm</h2>

      <div className="flex items-center gap-4 mb-6 p-4 bg-surface-100 rounded-xl">
        <div className="text-center">
          <div className="text-3xl font-bold text-primary">{averageRating.toFixed(1)}</div>
          <div className="flex items-center gap-0.5 mt-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <span key={star} className={`text-sm ${star <= Math.round(averageRating) ? "text-yellow-500" : "text-gray-200"}`}>★</span>
            ))}
          </div>
          <div className="text-xs text-text-secondary mt-1">{totalCount} đánh giá</div>
        </div>
        <div className="ml-auto">
          <label className="sr-only" htmlFor="review-sort">Sắp xếp đánh giá</label>
          <select
            id="review-sort"
            value={sort}
            onChange={(e) => { setSort(e.target.value as "newest" | "helpful"); setPage(1); }}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-surface-0 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="newest">Mới nhất</option>
            <option value="helpful">Hữu ích nhất</option>
          </select>
        </div>
      </div>

      {loading && page === 1 ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
              <div className="h-3 w-48 bg-gray-200 rounded mb-2" />
              <div className="h-16 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-text-secondary text-center py-8">Chưa có đánh giá nào.</p>
      ) : (
        <>
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="p-4 border border-gray-100 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                      {review.customerName?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div>
                      <span className="text-sm font-medium text-text-primary">{review.customerName || "Ẩn danh"}</span>
                      {review.isVerifiedPurchase && (
                        <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] font-medium text-green-700 bg-green-50 border border-green-200 rounded-full px-1.5 py-0.5 align-middle">
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                            <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                          </svg>
                          Đã mua
                        </span>
                      )}
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span key={star} className={`text-xs ${star <= review.rating ? "text-yellow-500" : "text-gray-200"}`}>★</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-text-secondary">
                    {new Date(review.createdAt).toLocaleDateString("vi-VN")}
                  </span>
                </div>

                <p className="text-sm text-text-primary mb-2">{review.content}</p>

                {review.images.length > 0 && (
                  <div className="flex gap-2 mb-2 overflow-x-auto">
                    {review.images.map((img, i) => (
                      <img key={i} src={img} alt="" className="w-16 h-16 object-cover rounded-lg" />
                    ))}
                  </div>
                )}

                {review.videos.length > 0 && (
                  <div className="flex gap-2 mb-2 overflow-x-auto">
                    {review.videos.map((video, i) => (
                      <video key={i} src={video} controls className="w-28 h-20 object-cover rounded-lg bg-black" />
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleLike(review.id)}
                    className={`flex items-center gap-1 text-xs transition-colors ${
                      review.likedByMe ? "text-primary" : "text-text-secondary hover:text-primary"
                    }`}
                  >
                    <svg className="w-4 h-4" fill={review.likedByMe ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                    </svg>
                    <span>{review.likeCount > 0 ? review.likeCount : "Thích"}</span>
                  </button>

                  <button
                    onClick={() => handleHelpful(review.id)}
                    className={`flex items-center gap-1 text-xs transition-colors ${
                      review.helpfulByMe ? "text-green-600" : "text-text-secondary hover:text-green-600"
                    }`}
                  >
                    <svg className="w-4 h-4" fill={review.helpfulByMe ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                    </svg>
                    <span>{review.helpfulCount > 0 ? `${review.helpfulCount} hữu ích` : "Hữu ích"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => loadReviews(page - 1)}>
                Trước
              </Button>
              <span className="text-sm text-text-secondary">Trang {page} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => loadReviews(page + 1)}>
                Sau
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
