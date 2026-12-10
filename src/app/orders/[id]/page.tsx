"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { orderApi, reviewApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import { Button } from "@/components/ui/Button";
import { MultiFileUpload } from "@/components/ui/FileUpload";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types";
import type { Order, Review } from "@/types";
import toast from "react-hot-toast";

const RATING_LABELS: Record<number, string> = {
  1: "Rất tệ",
  2: "Tệ",
  3: "Bình thường",
  4: "Tốt",
  5: "Rất tốt",
};

const REVIEW_WINDOW_DAYS = 7;

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { connected, lastNotification } = useNotifications();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [reviewVideos, setReviewVideos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadOrder = useCallback(() => {
    if (!id || !user) return;
    orderApi
      .getById(id)
      .then((o) => {
        setOrder(o);
        return reviewApi
          .getMyOrderReview(id)
          .then((review) => setMyReview(review))
          .catch(() => setMyReview(null));
      })
      .catch(() => router.replace("/orders"))
      .finally(() => setLoading(false));
  }, [id, user, router]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!lastNotification || !id) return;
    const isThisOrder =
      lastNotification.referenceType === "Order" && lastNotification.referenceId === id;
    if (isThisOrder) loadOrder();
  }, [lastNotification, id, loadOrder]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await orderApi.cancel(order.id, "Khách hàng yêu cầu hủy");
      toast.success("Đã hủy đơn hàng");
      setOrder({ ...order, status: "Cancelled" });
    } catch {
      toast.error("Không thể hủy đơn hàng");
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!order) return;
    const firstItem = order.items[0];
    if (!firstItem) return;
    setSubmitting(true);
    try {
      await reviewApi.create({
        productId: firstItem.productId,
        orderId: order.id,
        rating,
        content,
        images: reviewImages.length > 0 ? reviewImages : undefined,
        videos: reviewVideos.length > 0 ? reviewVideos : undefined,
      });
      toast.success("Đã gửi đánh giá");
      const review = await reviewApi.getMyOrderReview(order.id).catch(() => null);
      if (review) setMyReview(review);
      setContent("");
      setReviewImages([]);
      setReviewVideos([]);
    } catch {
      toast.error("Không thể gửi đánh giá");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-surface-200 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-text-secondary mb-4">Không tìm thấy đơn hàng</p>
        <Link href="/orders"><Button>Quay lại</Button></Link>
      </div>
    );
  }

  const canCancel = ["Pending", "WaitingPayment"].includes(order.status);

  const deliveredAt = order.deliveredAt ? new Date(order.deliveredAt) : null;
  const reviewWindowOpen =
    order.status === "WaitingReview" &&
    deliveredAt !== null &&
    Date.now() - deliveredAt.getTime() <= REVIEW_WINDOW_DAYS * 24 * 60 * 60 * 1000;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Đơn hàng #{order.orderCode}</h1>
          <p className="text-text-secondary text-sm mt-1">
            Đặt lúc {formatDate(order.createdAt)}
          </p>
          {connected && (
            <p className="text-[11px] text-success mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              Cập nhật trạng thái trực tiếp
            </p>
          )}
        </div>
        <span className={cn("text-sm px-3 py-1 rounded-full font-medium", ORDER_STATUS_COLORS[order.status])}>
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      {/* Shipping Info */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
        <h2 className="font-semibold mb-2">Địa chỉ giao hàng</h2>
        <p className="text-sm">{order.customerName}</p>
        <p className="text-sm text-text-secondary">{order.customerPhone}</p>
        <p className="text-sm text-text-secondary">{order.shippingAddress}</p>
        {order.note && (
          <p className="text-sm text-text-secondary mt-2">
            <span className="font-medium">Ghi chú:</span> {order.note}
          </p>
        )}
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
        <h2 className="font-semibold mb-3">Sản phẩm</h2>
        <div className="divide-y divide-gray-50">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-surface-100 shrink-0">
                {item.thumbnailUrl ? (
                  <Image src={item.thumbnailUrl} alt={item.productName} fill className="object-cover" />
                ) : null}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{item.productName}</p>
                <p className="text-xs text-text-secondary mt-0.5">
                  SL: {item.quantity} x {formatPrice(item.unitPrice)}
                </p>
              </div>
              <p className="text-sm font-medium">{formatPrice(item.totalPrice)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 mb-6">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-text-secondary">Tạm tính</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Phí vận chuyển</span>
            <span>{formatPrice(order.shippingFee)}</span>
          </div>
          {order.discountAmount ? (
            <div className="flex justify-between">
              <span className="text-text-secondary">Giảm giá</span>
              <span className="text-success">-{formatPrice(order.discountAmount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span className="text-text-secondary">Thuế</span>
            <span>{formatPrice(order.taxAmount)}</span>
          </div>
          <hr className="border-gray-100" />
          <div className="flex justify-between font-semibold text-base">
            <span>Tổng cộng</span>
            <span className="text-primary">{formatPrice(order.totalAmount)}</span>
          </div>
        </div>

        {canCancel && (
          <Button
            variant="danger"
            className="w-full mt-4"
            loading={cancelling}
            onClick={handleCancel}
          >
            Hủy đơn hàng
          </Button>
        )}
      </div>

      {order.trackingNumber && (
        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
          <h2 className="font-semibold mb-2">Thông tin vận chuyển</h2>
          <p className="text-sm">Mã vận đơn: {order.trackingNumber}</p>
        </div>
      )}

      {/* Review window */}
      {reviewWindowOpen && !myReview && (
        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
          <h2 className="font-semibold mb-1">Đánh giá đơn hàng</h2>
          <p className="text-xs text-text-secondary mb-4">
            Hãy đánh giá trong vòng {REVIEW_WINDOW_DAYS} ngày kể từ khi nhận hàng. Nếu không đánh giá,
            hệ thống sẽ tự ghi nhận 5 sao.
          </p>
          <div className="flex items-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="text-2xl transition-colors"
                aria-label={`${star} sao`}
              >
                <span className={star <= rating ? "text-yellow-500" : "text-gray-200"}>★</span>
              </button>
            ))}
            <span className="ml-2 text-sm text-text-secondary">{RATING_LABELS[rating]}</span>
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Chia sẻ cảm nhận về sản phẩm (không bắt buộc)..."
            rows={3}
            className="w-full p-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <div className="mt-3 flex flex-wrap gap-4">
            <MultiFileUpload
              values={reviewImages}
              onValuesChange={setReviewImages}
              accept="image/*"
              label="Ảnh sản phẩm"
            />
            <MultiFileUpload
              values={reviewVideos}
              onValuesChange={setReviewVideos}
              accept="video/*"
              label="Video đánh giá"
            />
          </div>
          <Button
            className="mt-3"
            loading={submitting}
            onClick={handleSubmitReview}
          >
            Gửi đánh giá
          </Button>
        </div>
      )}

      {myReview && (
        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
          <h2 className="font-semibold mb-2">Đánh giá của bạn</h2>
          <div className="flex items-center gap-1 mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <span key={star} className={cn("text-lg", star <= myReview.rating ? "text-yellow-500" : "text-gray-200")}>★</span>
            ))}
            <span className="ml-2 text-sm text-text-secondary">{RATING_LABELS[myReview.rating]}</span>
          </div>
          {myReview.content && <p className="text-sm">{myReview.content}</p>}
          {myReview.images?.length > 0 && (
            <div className="flex gap-2 mt-2 overflow-x-auto">
              {myReview.images.map((img, i) => (
                <img key={i} src={img} alt="" className="w-16 h-16 object-cover rounded-lg" />
              ))}
            </div>
          )}
          {myReview.videos?.length > 0 && (
            <div className="flex gap-2 mt-2 overflow-x-auto">
              {myReview.videos.map((video, i) => (
                <video key={i} src={video} controls className="w-28 h-20 object-cover rounded-lg bg-black" />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
