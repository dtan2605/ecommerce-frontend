"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { orderApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { formatPrice, formatDate, cn, truncate } from "@/lib/utils";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types";
import type { Order, OrderStatus } from "@/types";
import toast from "react-hot-toast";

const TABS: { label: string; value: OrderStatus | "all" }[] = [
  { label: "Tất cả", value: "all" },
  { label: "Chờ xác nhận", value: "Pending" },
  { label: "Đã thanh toán", value: "Paid" },
  { label: "Đang chuẩn bị", value: "Preparing" },
  { label: "Đang giao", value: "Shipping" },
  { label: "Chờ đánh giá", value: "WaitingReview" },
  { label: "Đã hủy", value: "Cancelled" },
];

export default function SellerOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<OrderStatus | "all">("all");
  const [actionId, setActionId] = useState<string | null>(null);
  const [trackingInput, setTrackingInput] = useState<Record<string, string>>({});
  const [carrierInput, setCarrierInput] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user || user.role !== "seller") return;
    setLoading(true);
    orderApi
      .getSellerOrders({ pageSize: 50 })
      .then((data) => setOrders(data.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const filtered =
    activeTab === "all"
      ? orders
      : orders.filter((o) => o.status === activeTab);

  const handleConfirm = async (orderId: string) => {
    setActionId(orderId);
    try {
      await orderApi.updateStatus(orderId, "preparing");
      toast.success("Đã xác nhận đơn hàng");
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "Preparing" as OrderStatus } : o))
      );
    } catch {
      toast.error("Có lỗi xảy ra");
    } finally {
      setActionId(null);
    }
  };

  const handleShip = async (orderId: string) => {
    const tracking = trackingInput[orderId]?.trim();
    if (!tracking) {
      toast.error("Vui lòng nhập mã vận đơn");
      return;
    }
    setActionId(orderId);
    try {
      const carrier = carrierInput[orderId]?.trim() || undefined;
      await orderApi.ship(orderId, tracking, carrier);
      toast.success("Đã xác nhận giao hàng");
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "Shipping" as OrderStatus, trackingNumber: tracking } : o))
      );
    } catch {
      toast.error("Có lỗi xảy ra");
    } finally {
      setActionId(null);
    }
  };

  const handleDeliver = async (orderId: string) => {
    setActionId(orderId);
    try {
      await orderApi.deliver(orderId);
      toast.success("Đã xác nhận giao thành công");
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "WaitingReview" as OrderStatus } : o))
      );
    } catch {
      toast.error("Có lỗi xảy ra");
    } finally {
      setActionId(null);
    }
  };

  if (!user || user.role !== "seller") {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <p className="text-text-secondary">Bạn không có quyền truy cập trang này</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Đơn hàng</h1>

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
        <div className="space-y-4">
          {filtered.map((order) => (
            <div key={order.id} className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">#{order.orderCode}</span>
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", ORDER_STATUS_COLORS[order.status])}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <span className="text-xs text-text-secondary">{formatDate(order.createdAt)}</span>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {order.items.map((item) => (
                  <div key={item.id} className="relative w-12 h-12 rounded-lg overflow-hidden bg-surface-100 shrink-0">
                    {item.thumbnailUrl ? (
                      <Image src={item.thumbnailUrl} alt={item.productName} fill className="object-cover" />
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="grid md:grid-cols-3 gap-3 text-sm mt-2">
                <div>
                  <span className="text-text-secondary">Khách hàng:</span>{" "}
                  {order.customerName || "N/A"}
                </div>
                <div>
                  <span className="text-text-secondary">Địa chỉ:</span>{" "}
                  {truncate(order.shippingAddress, 40)}
                </div>
                <div className="font-semibold text-right">{formatPrice(order.totalAmount)}</div>
              </div>

              {/* Confirm */}
              {((order.status === "Pending" && order.paymentMethod === "COD") ||
                (order.status === "Paid" && order.paymentMethod !== "COD")) && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <Button
                    size="sm"
                    loading={actionId === order.id}
                    onClick={() => handleConfirm(order.id)}
                  >
                    Xác nhận đơn
                  </Button>
                </div>
              )}

              {/* Ship */}
              {order.status === "Preparing" && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="grid md:grid-cols-3 gap-2 items-end">
                    <div>
                      <label className="block text-xs text-text-secondary mb-1">Đơn vị vận chuyển</label>
                      <input
                        value={carrierInput[order.id] || ""}
                        onChange={(e) =>
                          setCarrierInput((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        placeholder="VD: GHTK, Viettel Post..."
                        className="w-full h-9 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-secondary mb-1">Mã vận đơn</label>
                      <input
                        value={trackingInput[order.id] || ""}
                        onChange={(e) =>
                          setTrackingInput((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        placeholder="Nhập mã vận đơn..."
                        className="w-full h-9 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <Button
                      size="sm"
                      loading={actionId === order.id}
                      onClick={() => handleShip(order.id)}
                    >
                      Xác nhận giao
                    </Button>
                  </div>
                </div>
              )}

              {/* Deliver */}
              {order.status === "Shipping" && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-4 text-xs text-text-secondary mb-2">
                    {order.trackingNumber && (
                      <span>Mã vận đơn: {order.trackingNumber}</span>
                    )}
                    {order.paymentMethod === "COD" && (
                      <span className="text-warning">COD - thu tiền khi giao hàng</span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={actionId === order.id}
                    onClick={() => handleDeliver(order.id)}
                  >
                    {order.paymentMethod === "COD"
                      ? "Xác nhận đã giao (thu tiền COD)"
                      : "Xác nhận đã giao"}
                  </Button>
                </div>
              )}

              {/* Waiting review */}
              {order.status === "WaitingReview" && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-4 text-xs text-text-secondary mb-2">
                    <span className="text-success">
                      Đã giao thành công{order.paymentMethod === "COD" ? " (đã thu tiền COD)" : ""}
                    </span>
                    <span>Chờ khách đánh giá trong vòng 7 ngày</span>
                  </div>
                </div>
              )}

              {order.status === "Cancelled" && order.cancelReason && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs text-red-500">Lý do hủy: {order.cancelReason}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
