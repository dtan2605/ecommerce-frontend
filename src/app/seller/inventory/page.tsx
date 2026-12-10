"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { catalogApi, inventoryApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { formatDate, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { ProductListItem, InventoryItem, StockMovement, Warehouse, LowStockItem } from "@/types";

type Tab = "stock" | "import" | "adjust" | "low-stock" | "movements";

export default function SellerInventoryPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("stock");
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [stockMap, setStockMap] = useState<Record<string, InventoryItem[]>>({});
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([]);
  const [movementPage, setMovementPage] = useState(1);
  const [movementTotal, setMovementTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Import form
  const [importForm, setImportForm] = useState({
    productId: "", warehouseId: "", quantity: 1, note: "",
  });
  const [importing, setImporting] = useState(false);

  // Adjust form
  const [adjustForm, setAdjustForm] = useState({
    productId: "", warehouseId: "", delta: 0, note: "",
  });
  const [adjusting, setAdjusting] = useState(false);

  // Threshold form
  const [thresholdForm, setThresholdForm] = useState({
    productId: "", warehouseId: "", threshold: 5,
  });

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "seller") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user?.role !== "seller") return;
    setLoading(true);
    Promise.all([
      catalogApi.getSellerProducts({}),
      inventoryApi.getWarehouses(),
      inventoryApi.getMovements({ page: movementPage, pageSize: 20 }),
      inventoryApi.getLowStockItems(),
    ])
      .then(([prodRes, whRes, movRes, lowRes]) => {
        setProducts(prodRes);
        setWarehouses(whRes);
        setMovements(movRes.items);
        setMovementTotal(movRes.totalCount);
        setLowStockItems(lowRes);
        return Promise.allSettled(
          prodRes.map((p) =>
            inventoryApi.getProductStock(p.id).then((stock) => ({ id: p.id, stock }))
          )
        );
      })
      .then((results) => {
        const map: Record<string, InventoryItem[]> = {};
        results.forEach((r) => {
          if (r.status === "fulfilled") map[r.value.id] = r.value.stock;
        });
        setStockMap(map);
      })
      .catch(() => toast.error("Không thể tải dữ liệu tồn kho"))
      .finally(() => setLoading(false));
  }, [user, movementPage]);

  const reload = () => {
    if (user?.role !== "seller") return;
    setLoading(true);
    Promise.all([
      catalogApi.getSellerProducts({}),
      inventoryApi.getMovements({ page: movementPage, pageSize: 20 }),
      inventoryApi.getLowStockItems(),
    ])
      .then(([prodRes, movRes, lowRes]) => {
        setProducts(prodRes);
        setMovements(movRes.items);
        setMovementTotal(movRes.totalCount);
        setLowStockItems(lowRes);
        return Promise.allSettled(
          prodRes.map((p) =>
            inventoryApi.getProductStock(p.id).then((stock) => ({ id: p.id, stock }))
          )
        );
      })
      .then((results) => {
        const map: Record<string, InventoryItem[]> = {};
        results.forEach((r) => {
          if (r.status === "fulfilled") map[r.value.id] = r.value.stock;
        });
        setStockMap(map);
      })
      .catch(() => toast.error("Không thể tải lại dữ liệu"))
      .finally(() => setLoading(false));
  };

  const handleImport = async () => {
    if (!importForm.productId || !importForm.warehouseId || importForm.quantity <= 0) {
      toast.error("Vui lòng nhập đầy đủ thông tin");
      return;
    }
    setImporting(true);
    try {
      await inventoryApi.importStock(importForm);
      toast.success("Nhập kho thành công");
      setImportForm({ productId: "", warehouseId: "", quantity: 1, note: "" });
      reload();
    } catch (err) {
      const msg = (err as { error?: string })?.error;
      toast.error(msg || "Nhập kho thất bại");
    }
    setImporting(false);
  };

  const handleAdjust = async () => {
    if (!adjustForm.productId || !adjustForm.warehouseId || adjustForm.delta === 0) {
      toast.error("Vui lòng nhập đầy đủ thông tin");
      return;
    }
    setAdjusting(true);
    try {
      const res = await inventoryApi.adjustStock(adjustForm);
      toast.success(`Đã điều chỉnh. SL mới: ${res.newQuantity}`);
      setAdjustForm({ productId: "", warehouseId: "", delta: 0, note: "" });
      reload();
    } catch { toast.error("Điều chỉnh thất bại"); }
    setAdjusting(false);
  };

  const handleSetThreshold = async () => {
    if (!thresholdForm.productId || !thresholdForm.warehouseId) {
      toast.error("Vui lòng nhập đầy đủ thông tin");
      return;
    }
    try {
      await inventoryApi.setLowStockThreshold(thresholdForm);
      toast.success("Đã cập nhật ngưỡng tồn thấp");
      setThresholdForm({ productId: "", warehouseId: "", threshold: 5 });
      reload();
    } catch { toast.error("Cập nhật ngưỡng thất bại"); }
  };

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "seller") return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Quản lý tồn kho</h1>
        <Link href="/seller/products">
          <Button variant="outline" size="sm">Quản lý sản phẩm</Button>
        </Link>
      </div>

      <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
        {[
          { value: "stock" as Tab, label: "Tồn kho sản phẩm" },
          { value: "import" as Tab, label: "Nhập kho" },
          { value: "adjust" as Tab, label: "Điều chỉnh" },
          { value: "low-stock" as Tab, label: `Tồn thấp (${lowStockItems.length})` },
          { value: "movements" as Tab, label: "Lịch sử nhập/xuất" },
        ].map((t) => (
          <button
            key={t.value}
            onClick={() => { setTab(t.value); setMovementPage(1); }}
            className={cn(
              "px-4 py-2 text-sm rounded-lg whitespace-nowrap transition-colors",
              tab === t.value
                ? "bg-primary text-white"
                : "bg-surface-100 text-text-secondary hover:bg-surface-200"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-surface-200 rounded-xl animate-pulse" />)}
        </div>
      ) : tab === "stock" ? (
        <div className="space-y-3">
          <Card className="overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-surface-50">
                  <th className="text-left px-4 py-3 font-medium text-text-secondary">Sản phẩm</th>
                  <th className="text-center px-4 py-3 font-medium text-text-secondary">Tồn</th>
                  <th className="text-center px-4 py-3 font-medium text-text-secondary">Đã giữ</th>
                  <th className="text-center px-4 py-3 font-medium text-text-secondary">Khả dụng</th>
                  <th className="text-center px-4 py-3 font-medium text-text-secondary">Ngưỡng</th>
                  <th className="text-right px-4 py-3 font-medium text-text-secondary">Kho</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const stocks = stockMap[product.id];
                  if (!stocks || stocks.length === 0) {
                    return (
                      <tr key={product.id} className="border-b border-gray-50">
                        <td className="px-4 py-3">{product.name}</td>
                        <td colSpan={5} className="px-4 py-3 text-center text-text-secondary">Chưa có dữ liệu</td>
                      </tr>
                    );
                  }
                  return stocks.map((s, idx) => (
                    <tr key={`${product.id}-${s.warehouseId}`} className={cn("border-b border-gray-50", s.isLowStock && "bg-red-50")}>
                      {idx === 0 && (
                        <td className="px-4 py-3" rowSpan={stocks.length}>{product.name}</td>
                      )}
                      <td className="px-4 py-3 text-center">{s.quantity}</td>
                      <td className="px-4 py-3 text-center">{s.reservedQuantity}</td>
                      <td className={cn("px-4 py-3 text-center font-medium", s.isLowStock ? "text-red-500" : "text-success")}>
                        {s.availableQuantity}
                      </td>
                      <td className="px-4 py-3 text-center">{s.lowStockThreshold}</td>
                      <td className="px-4 py-3 text-right">{s.warehouseName}</td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </Card>
        </div>
      ) : tab === "import" ? (
        <Card className="p-6 max-w-lg">
          <h3 className="font-semibold mb-4">Nhập kho</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Sản phẩm</label>
              <select
                value={importForm.productId}
                onChange={(e) => setImportForm({ ...importForm, productId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Chọn sản phẩm</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Kho</label>
              <select
                value={importForm.warehouseId}
                onChange={(e) => setImportForm({ ...importForm, warehouseId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Chọn kho</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} - {w.city}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Số lượng</label>
              <Input type="number" min={1} value={importForm.quantity} onChange={(e) => setImportForm({ ...importForm, quantity: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ghi chú</label>
              <Input value={importForm.note} onChange={(e) => setImportForm({ ...importForm, note: e.target.value })} placeholder="Ghi chú (không bắt buộc)" />
            </div>
            <Button onClick={handleImport} loading={importing} className="w-full">Nhập kho</Button>
          </div>
        </Card>
      ) : tab === "adjust" ? (
        <Card className="p-6 max-w-lg">
          <h3 className="font-semibold mb-4">Điều chỉnh tồn kho</h3>
          <p className="text-sm text-text-secondary mb-4">Nhập số dương để thêm, số âm để bớt.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Sản phẩm</label>
              <select
                value={adjustForm.productId}
                onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Chọn sản phẩm</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Kho</label>
              <select
                value={adjustForm.warehouseId}
                onChange={(e) => setAdjustForm({ ...adjustForm, warehouseId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Chọn kho</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} - {w.city}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Delta</label>
              <Input type="number" value={adjustForm.delta} onChange={(e) => setAdjustForm({ ...adjustForm, delta: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Lý do</label>
              <Input value={adjustForm.note} onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })} placeholder="Lý do điều chỉnh" />
            </div>
            <Button onClick={handleAdjust} loading={adjusting} variant="outline" className="w-full">Điều chỉnh</Button>
          </div>
        </Card>
      ) : tab === "low-stock" ? (
        <div className="space-y-3">
          <Card className="p-6 max-w-lg mb-4">
            <h3 className="font-semibold mb-4">Cập nhật ngưỡng tồn thấp</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Sản phẩm</label>
                <select
                  value={thresholdForm.productId}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, productId: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Chọn sản phẩm</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Kho</label>
                <select
                  value={thresholdForm.warehouseId}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, warehouseId: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Chọn kho</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} - {w.city}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ngưỡng</label>
                <Input type="number" min={0} value={thresholdForm.threshold} onChange={(e) => setThresholdForm({ ...thresholdForm, threshold: Number(e.target.value) })} />
              </div>
              <Button onClick={handleSetThreshold} variant="outline" className="w-full">Cập nhật ngưỡng</Button>
            </div>
          </Card>

          {lowStockItems.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-text-secondary">Không có sản phẩm nào tồn thấp</p>
            </Card>
          ) : (
            lowStockItems.map((item, idx) => (
              <Card key={idx}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{products.find((p) => p.id === item.productId)?.name ?? item.productId}</p>
                    <p className="text-xs text-text-secondary">Kho: {item.warehouseName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-red-500">{item.currentStock}</p>
                    <p className="text-xs text-text-secondary">Ngưỡng: {item.threshold}</p>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {movements.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-text-secondary">Chưa có giao dịch nào</p>
            </Card>
          ) : (
            movements.map((m) => (
              <Card key={m.id}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded-full font-medium",
                      m.type === "Import" ? "bg-green-50 text-success" :
                      m.type === "Export" ? "bg-red-50 text-red-600" :
                      m.type === "Adjustment" ? "bg-yellow-50 text-warning" :
                      "bg-blue-50 text-accent"
                    )}>
                      {m.type === "Import" ? "Nhập" :
                       m.type === "Export" ? "Xuất" :
                       m.type === "Adjustment" ? "Điều chỉnh" :
                       m.type === "Reserve" ? "Giữ chỗ" :
                       m.type === "Release" ? "Giải phóng" : "Hoàn"}
                    </span>
                    <span className="text-sm font-medium">
                      {m.type === "Import" ? `+${m.quantity}` : m.type === "Export" ? `-${m.quantity}` : m.quantity > 0 ? `+${m.quantity}` : `${m.quantity}`}
                    </span>
                    {m.note && <span className="text-sm text-text-secondary">{m.note}</span>}
                  </div>
                  <span className="text-xs text-text-secondary">{formatDate(m.createdAt)}</span>
                </div>
              </Card>
            ))
          )}
          {movementTotal > 20 && (
            <div className="flex justify-center gap-2 pt-4">
              <Button variant="outline" size="sm" disabled={movementPage <= 1}
                onClick={() => setMovementPage(movementPage - 1)}>Trước</Button>
              <span className="flex items-center text-sm text-text-secondary">
                Trang {movementPage}/{Math.ceil(movementTotal / 20)}
              </span>
              <Button variant="outline" size="sm" disabled={movementPage >= Math.ceil(movementTotal / 20)}
                onClick={() => setMovementPage(movementPage + 1)}>Sau</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
