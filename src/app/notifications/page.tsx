"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { notificationApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import toast from "react-hot-toast";
import type { Notification } from "@/types";

const TYPE_LABELS: Record<string, string> = {
  System: "Hệ thống",
  Order: "Đơn hàng",
  Payment: "Thanh toán",
  Shipping: "Vận chuyển",
  Review: "Đánh giá",
  Promotion: "Khuyến mãi",
};

const TYPE_ICONS: Record<string, string> = {
  System: "⚙️",
  Order: "📦",
  Payment: "💳",
  Shipping: "🚚",
  Review: "⭐",
  Promotion: "🎉",
};

export default function NotificationsPage() {
  const { lastNotification, refresh } = useNotifications();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const pageSize = 20;

  const load = async (p: number) => {
    setLoading(true);
    try {
      const data = await notificationApi.getNotifications({ page: p, pageSize });
      setNotifications(data.items);
      setTotalCount(data.totalCount);
      setUnreadCount(data.unreadCount);
      setPage(data.page);
    } catch {
      toast.error("Không thể tải thông báo");
    }
    setLoading(false);
  };

  useEffect(() => { load(1); }, []);

  useEffect(() => {
    if (lastNotification) load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastNotification]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      refresh();
    } catch {
      toast.error("Không thể đánh dấu đã đọc");
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("Đã đánh dấu tất cả là đã đọc");
      refresh();
    } catch {
      toast.error("Không thể đánh dấu tất cả");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationApi.delete(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setTotalCount((prev) => prev - 1);
      refresh();
    } catch {
      toast.error("Không thể xóa thông báo");
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Thông báo</h1>
          {unreadCount > 0 && (
            <p className="text-sm text-text-secondary mt-1">{unreadCount} thông báo chưa đọc</p>
          )}
        </div>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead}>
            Đánh dấu tất cả đã đọc
          </Button>
        )}
      </div>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🔔</div>
          <h2 className="text-lg font-medium text-text-primary mb-2">Không có thông báo</h2>
          <p className="text-text-secondary">Bạn chưa có thông báo nào.</p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {notifications.map((n) => {
              const orderTarget =
                n.referenceType === "Order" && n.referenceId
                  ? `/orders/${n.referenceId}`
                  : null;
              return (
                <div
                  key={n.id}
                  className={`flex items-start gap-3 p-4 rounded-xl transition-colors ${
                    n.isRead ? "bg-white" : "bg-primary-50/40"
                  }`}
                >
                  <span className="text-xl shrink-0 mt-0.5">
                    {TYPE_ICONS[n.type] || "🔔"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-medium text-primary">
                        {TYPE_LABELS[n.type] || n.type}
                      </span>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <h3 className="text-sm font-medium text-text-primary">{n.title}</h3>
                    <p className="text-xs text-text-secondary mt-0.5 line-clamp-2">{n.message}</p>
                    <span className="text-[11px] text-text-secondary mt-1 block">
                      {new Date(n.createdAt).toLocaleDateString("vi-VN", {
                        day: "numeric",
                        month: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0 items-end">
                    {orderTarget && (
                      <Link href={orderTarget} className="text-xs text-primary hover:underline">
                        Xem đơn
                      </Link>
                    )}
                    {!n.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(n.id)}
                        className="text-xs text-primary hover:underline"
                      >
                        Đã đọc
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(n.id)}
                      className="text-xs text-text-secondary hover:text-red-500"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => load(page - 1)}
              >
                Trước
              </Button>
              <span className="text-sm text-text-secondary">
                Trang {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => load(page + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
