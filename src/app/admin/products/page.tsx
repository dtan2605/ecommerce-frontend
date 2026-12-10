"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { catalogApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { formatPrice, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import type { ProductListItem } from "@/types";

export default function AdminProductsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await catalogApi.getPendingProducts();
        setProducts(res);
      } catch {
        toast.error("Không thể tải danh sách");
      }
      setLoading(false);
    }
    if (user?.role === "admin") load();
  }, [user]);

  async function handleApprove(id: string) {
    try {
      await catalogApi.approveProduct(id);
      toast.success("Đã duyệt sản phẩm");
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      toast.error("Duyệt thất bại");
    }
  }

  async function handleReject() {
    if (!rejectModal || !rejectReason.trim()) return;
    try {
      await catalogApi.rejectProduct(rejectModal, rejectReason);
      toast.success("Đã từ chối sản phẩm");
      setProducts((prev) => prev.filter((p) => p.id !== rejectModal));
      setRejectModal(null);
      setRejectReason("");
    } catch {
      toast.error("Từ chối thất bại");
    }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Quản lý duyệt sản phẩm</h1>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
      ) : products.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="text-5xl mb-4">✅</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">Không có sản phẩm chờ duyệt</h3>
          <p className="text-sm text-text-secondary">Tất cả sản phẩm đã được xử lý.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {products.map((product) => (
            <Card key={product.id}>
              <div className="flex items-center gap-4">
                <img src={product.thumbnailUrl || "/placeholder.svg"} alt={product.name}
                  className="w-16 h-16 rounded-lg object-cover bg-surface-100 shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-text-primary truncate">{product.name}</h3>
                  <p className="text-sm text-text-secondary">
                    {formatPrice(product.minPrice)}
                    {product.maxPrice !== product.minPrice && ` - ${formatPrice(product.maxPrice)}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" onClick={() => handleApprove(product.id)}>Duyệt</Button>
                  <Button size="sm" variant="danger" onClick={() => setRejectModal(product.id)}>Từ chối</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!rejectModal} onClose={() => { setRejectModal(null); setRejectReason(""); }}
        title="Từ chối sản phẩm">
        <div className="space-y-4">
          <Input label="Lý do từ chối" value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Nhập lý do từ chối..." required />
          <div className="flex gap-3">
            <Button onClick={handleReject} variant="danger">Xác nhận từ chối</Button>
            <Button variant="ghost" onClick={() => { setRejectModal(null); setRejectReason(""); }}>Hủy</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
