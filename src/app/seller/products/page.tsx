"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { catalogApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatPrice, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import type { ProductListItem } from "@/types";

const STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "draft", label: "Nháp" },
  { value: "pending", label: "Chờ duyệt" },
  { value: "approved", label: "Đã duyệt" },
  { value: "rejected", label: "Từ chối" },
];

export default function SellerProductsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "seller") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await catalogApi.getSellerProducts({ status: status || undefined });
        setProducts(res);
      } catch {
        toast.error("Không thể tải danh sách sản phẩm");
      }
      setLoading(false);
    }
    if (user?.role === "seller") load();
  }, [status, user]);

  const filtered = status
    ? products.filter((p) => p.status?.toLowerCase() === status)
    : products;

  async function handleDelete(id: string) {
    if (!confirm("Xóa sản phẩm này?")) return;
    try {
      await catalogApi.deleteProduct(id);
      toast.success("Đã xóa sản phẩm");
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      toast.error("Xóa thất bại");
    }
  }

  async function handleSubmit(id: string) {
    try {
      await catalogApi.submitProduct(id);
      toast.success("Đã gửi yêu cầu duyệt");
      setProducts((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: "Pending" as const } : p
        )
      );
    } catch {
      toast.error("Gửi duyệt thất bại");
    }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "seller") return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Sản phẩm</h1>
        <Link href="/seller/products/create">
          <Button>+ Thêm sản phẩm</Button>
        </Link>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatus(tab.value); }}
            className={`px-4 py-2 text-sm rounded-lg whitespace-nowrap transition-colors ${
              status === tab.value
                ? "bg-primary text-white"
                : "text-text-secondary hover:text-text-primary hover:bg-surface-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-20 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="text-5xl mb-4">📦</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">Chưa có sản phẩm nào</h3>
          <p className="text-sm text-text-secondary mb-4">Bắt đầu đăng bán sản phẩm đầu tiên của bạn</p>
          <Link href="/seller/products/create">
            <Button>Đăng sản phẩm</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((product) => (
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
                <span className={`px-2 py-1 text-xs font-medium rounded-full shrink-0 ${
                  product.status?.toLowerCase() === "approved" ? "bg-green-50 text-success" :
                  product.status?.toLowerCase() === "pending" ? "bg-yellow-50 text-warning" :
                  product.status?.toLowerCase() === "rejected" ? "bg-red-50 text-red-600" :
                  "bg-gray-50 text-text-secondary"
                }`}>
                  {product.status?.toLowerCase() === "approved" ? "Đã duyệt" :
                   product.status?.toLowerCase() === "pending" ? "Chờ duyệt" :
                   product.status?.toLowerCase() === "rejected" ? "Từ chối" :
                   "Nháp"}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {product.status?.toLowerCase() === "draft" && (
                    <Button size="sm" onClick={() => handleSubmit(product.id)}>Gửi duyệt</Button>
                  )}
                  <Link href={`/seller/products/${product.id}/edit`}>
                    <Button size="sm" variant="outline">Sửa</Button>
                  </Link>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(product.id)}>Xóa</Button>
                </div>
              </div>
              {product.status?.toLowerCase() === "rejected" && product.rejectReason && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-sm text-red-600">
                    <span className="font-medium">Lý do từ chối:</span> {product.rejectReason}
                  </p>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
