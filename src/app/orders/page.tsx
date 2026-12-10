"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { orderApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types";
import type { Order, OrderStatus } from "@/types";

const TABS: { label: string; value: OrderStatus | "all" }[] = [
  { label: "Tất cả", value: "all" },
  { label: "Chờ xác nhận", value: "Pending" },
  { label: "Đang giao", value: "Shipping" },
  { label: "Chờ đánh giá", value: "WaitingReview" },
  { label: "Hoàn thành", value: "Completed" },
  { label: "Đã hủy", value: "Cancelled" },
];

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<OrderStatus | "all">("all");

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    orderApi
      .getMyOrders({ pageSize: 50 })
      .then((data) => setOrders(data.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const filtered =
    activeTab === "all"
      ? orders
      : orders.filter((o) => o.status === activeTab);

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-text-secondary mb-4">Vui lòng đăng nhập để xem đơn hàng</p>
        <Link href="/login"><Button>Đăng nhập</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Đơn hàng của tôi</h1>

      <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={cn(
              "px-4 py-2 text-sm rounded-lg whitespace-nowrap transition-colors",
              activeTab === tab.value
                ? "bg-primary text-white"
                : "bg-surface-100 text-text-secondary hover:bg-surface-200"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-surface-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-text-secondary">Chưa có đơn hàng nào</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="block bg-white rounded-xl border border-gray-100 p-4 hover:border-primary/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">#{order.orderCode}</span>
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", ORDER_STATUS_COLORS[order.status])}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <span className="text-xs text-text-secondary">{formatDate(order.createdAt)}</span>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {order.items.slice(0, 4).map((item) => (
                  <div key={item.id} className="relative w-14 h-14 rounded-lg overflow-hidden bg-surface-100 shrink-0">
                    {item.thumbnailUrl ? (
                      <Image src={item.thumbnailUrl} alt={item.productName} fill className="object-cover" />
                    ) : null}
                  </div>
                ))}
                {order.items.length > 4 && (
                  <div className="w-14 h-14 rounded-lg bg-surface-100 flex items-center justify-center text-xs text-text-secondary shrink-0">
                    +{order.items.length - 4}
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center mt-3">
                <span className="text-xs text-text-secondary">
                  {order.items.length} sản phẩm
                </span>
                <span className="font-semibold text-sm">{formatPrice(order.totalAmount)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
