"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { inventoryApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { formatDate, formatDateTime, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { Warehouse, WarehouseOrder } from "@/types";

export default function AdminWarehousesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [ordersByWarehouse, setOrdersByWarehouse] = useState<Record<string, WarehouseOrder[]>>({});
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", address: "", city: "" });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  const loadWarehouses = async () => {
    setLoading(true);
    try {
      const data = await inventoryApi.getWarehouses();
      setWarehouses(data);
      const ordersMap: Record<string, WarehouseOrder[]> = {};
      await Promise.allSettled(
        data.map(async (w) => {
          try {
            ordersMap[w.id] = await inventoryApi.getWarehouseOrders(w.id);
          } catch {
            ordersMap[w.id] = [];
          }
        })
      );
      setOrdersByWarehouse(ordersMap);
    } catch { toast.error("Không thể tải danh sách kho"); }
    setLoading(false);
  };

  useEffect(() => { if (user?.role === "admin") loadWarehouses(); }, [user]);

  const handleCreate = async () => {
    if (!form.name || !form.address || !form.city) {
      toast.error("Vui lòng nhập đầy đủ thông tin");
      return;
    }
    setCreating(true);
    try {
      await inventoryApi.createWarehouse(form);
      toast.success("Tạo kho thành công");
      setShowCreate(false);
      setForm({ name: "", address: "", city: "" });
      loadWarehouses();
    } catch { toast.error("Tạo kho thất bại"); }
    setCreating(false);
  };

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Kho hàng & theo dõi đơn hàng</h1>
        <Button onClick={() => setShowCreate(true)}>+ Thêm kho</Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-20 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : warehouses.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-text-secondary">Chưa có kho hàng nào</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {warehouses.map((w) => {
            const orders = ordersByWarehouse[w.id] ?? [];
            return (
              <Card key={w.id}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-medium">{w.name}</h3>
                    <p className="text-sm text-text-secondary mt-1">{w.address}</p>
                    <p className="text-sm text-text-secondary">{w.city}</p>
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded-full font-medium",
                      w.isActive ? "bg-green-50 text-success" : "bg-gray-50 text-text-secondary"
                    )}>
                      {w.isActive ? "Hoạt động" : "Ngưng"}
                    </span>
                    <p className="text-xs text-text-secondary mt-2">Tạo: {formatDate(w.createdAt)}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-text-primary mb-2">
                    Đơn hàng đang chứa trong kho ({orders.length})
                  </h4>
                  {orders.length === 0 ? (
                    <p className="text-sm text-text-secondary">Hiện chưa có đơn hàng nào nằm trong kho này.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-100 bg-surface-50">
                            <th className="text-left px-3 py-2 font-medium text-text-secondary">Mã đơn</th>
                            <th className="text-left px-3 py-2 font-medium text-text-secondary">Sản phẩm</th>
                            <th className="text-center px-3 py-2 font-medium text-text-secondary">SL giữ</th>
                            <th className="text-center px-3 py-2 font-medium text-text-secondary">Trạng thái</th>
                            <th className="text-right px-3 py-2 font-medium text-text-secondary">Thời gian</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.map((o, idx) => (
                            <tr key={idx} className="border-b border-gray-50">
                              <td className="px-3 py-2">{o.orderId.slice(0, 8)}...</td>
                              <td className="px-3 py-2">{o.productId.slice(0, 8)}...</td>
                              <td className="px-3 py-2 text-center">{o.quantity}</td>
                              <td className="px-3 py-2 text-center">{o.status}</td>
                              <td className="px-3 py-2 text-right">{formatDateTime(o.reservedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {showCreate && (
        <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Thêm kho hàng">
          <div className="space-y-4">
            <Input label="Tên kho" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Kho Trung tâm" />
            <Input label="Địa chỉ" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="VD: 123 Nguyễn Huệ" />
            <Input label="Thành phố" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="VD: Hồ Chí Minh" />
            <Button onClick={handleCreate} loading={creating} className="w-full">Tạo kho</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
