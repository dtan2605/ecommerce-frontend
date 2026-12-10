"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi, orderApi } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { Order, OrderList, OrderStatus } from "@/types";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types";

export default function AdminOrdersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<OrderList | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState<OrderStatus>("Pending");
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await adminApi.getAllOrders({ page });
        setData(res);
      } catch { toast.error("Không thể tải đơn hàng"); }
      setLoading(false);
    }
    if (user?.role === "admin") load();
  }, [page, user]);

  async function loadDetail(id: string) {
    try {
      const res = await orderApi.getById(id);
      setDetail(res);
      setNewStatus(res.status);
    } catch { toast.error("Không thể tải chi tiết"); }
  }

  async function handleUpdateStatus() {
    if (!detail) return;
    setSavingStatus(true);
    try {
      await orderApi.updateStatus(detail.id, newStatus);
      toast.success("Cập nhật trạng thái thành công");
      setDetail(null);
      const res = await adminApi.getAllOrders({ page });
      setData(res);
    } catch {
      toast.error("Cập nhật trạng thái thất bại");
    } finally {
      setSavingStatus(false);
    }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Quản lý đơn hàng</h1>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : !data || data.orders.length === 0 ? (
        <Card className="p-12 text-center"><p className="text-text-secondary">Không có đơn hàng</p></Card>
      ) : (
        <div className="space-y-2">
          {data.orders.map((o) => (
            <button key={o.id} onClick={() => loadDetail(o.id)} className="w-full text-left">
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-sm">{o.orderCode}</p>
                  <p className="text-xs text-text-secondary">{o.customerName} - {formatDate(o.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", o.status === "Completed" || o.status === "Delivered" || o.status === "WaitingReview" ? "bg-green-50 text-success" : o.status === "Cancelled" || o.status === "Refunded" ? "bg-red-50 text-red-600" : "bg-yellow-50 text-warning")}>
                    {o.status === "Completed" ? "HT" : o.status === "Pending" ? "CXN" : o.status === "Shipping" ? "DG" : o.status === "Delivered" ? "ĐG" : o.status === "WaitingReview" ? "CĐG" : o.status === "Cancelled" ? "Hủy" : o.status === "Preparing" ? "CB" : o.status === "Paid" ? "ĐTT" : o.status}
                  </span>
                  <span className="font-medium text-sm">{formatPrice(o.totalAmount)}</span>
                </div>
              </div>
            </Card>
            </button>
          ))}
        </div>
      )}

      {data && data.totalCount > 20 && (
        <div className="flex justify-center gap-2 mt-6">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
          <span className="flex items-center text-sm text-text-secondary">Trang {page}/{Math.ceil(data.totalCount / 20)}</span>
          <Button variant="outline" size="sm" disabled={page >= Math.ceil(data.totalCount / 20)} onClick={() => setPage(page + 1)}>Sau</Button>
        </div>
      )}

      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Đơn hàng ${detail?.orderCode || ""}`}>
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-text-secondary">Khách hàng:</span> <span className="font-medium">{detail.customerName}</span></div>
              <div><span className="text-text-secondary">SĐT:</span> <span>{detail.customerPhone}</span></div>
              <div><span className="text-text-secondary">Địa chỉ:</span> <span>{detail.shippingAddress}</span></div>
              <div><span className="text-text-secondary">Trạng thái:</span> <span>{detail.status}</span></div>
              <div><span className="text-text-secondary">Tổng tiền:</span> <span className="font-bold">{formatPrice(detail.totalAmount)}</span></div>
              <div><span className="text-text-secondary">Phương thức:</span> <span>{detail.paymentMethod}</span></div>
            </div>
            {detail.items.length > 0 && (
              <div>
                <p className="font-medium mb-2">Sản phẩm:</p>
                {detail.items.map((item) => (
                  <div key={item.id} className="flex justify-between py-1">
                    <span>{item.productName} x{item.quantity}</span>
                    <span>{formatPrice(item.totalPrice)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-gray-100 pt-4">
              <p className="font-medium mb-2">Cập nhật trạng thái</p>
              <div className="flex items-center gap-2">
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                  className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((status) => (
                    <option key={status} value={status}>
                      {ORDER_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <Button size="sm" loading={savingStatus} onClick={handleUpdateStatus}>
                  Cập nhật
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
