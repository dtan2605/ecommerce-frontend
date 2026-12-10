"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { flashDealApi, catalogApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { FlashDeal, ProductListItem, Product } from "@/types";

const EMPTY_FORM = {
  productId: "",
  variantId: "",
  flashPrice: "",
  quantity: "",
  startAt: "",
  endAt: "",
};

export default function AdminFlashSalesPage() {
  const { user, loading: authLoading } = useAuth();
  const [deals, setDeals] = useState<FlashDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [productDetail, setProductDetail] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FlashDeal | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [d, p] = await Promise.all([
        flashDealApi.getAllAdmin(),
        catalogApi.getProducts({ pageSize: 100 }),
      ]);
      setDeals(d);
      setProducts(p.items);
    } catch { setDeals([]); setProducts([]); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setProductDetail(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (deal: FlashDeal) => {
    setEditing(deal);
    setForm({
      productId: deal.productId,
      variantId: deal.variantId || "",
      flashPrice: String(deal.flashPrice),
      quantity: String(deal.quantity),
      startAt: deal.startAt.slice(0, 16),
      endAt: deal.endAt.slice(0, 16),
    });
    catalogApi.getProductById(deal.productId).then(setProductDetail).catch(() => setProductDetail(null));
    setModalOpen(true);
  };

  const onProductChange = async (productId: string) => {
    setForm((f) => ({ ...f, productId, variantId: "" }));
    if (!productId) { setProductDetail(null); return; }
    try {
      const detail = await catalogApi.getProductById(productId);
      setProductDetail(detail);
      setForm((f) => ({
        ...f,
        productId,
        variantId: detail.variants.length === 1 ? detail.variants[0].id : "",
        flashPrice: f.flashPrice || String(detail.minPrice),
      }));
    } catch { setProductDetail(null); }
  };

  async function handleSave() {
    if (!form.productId || !form.flashPrice || !form.quantity || !form.startAt || !form.endAt) {
      toast.error("Vui lòng điền đầy đủ thông tin");
      return;
    }
    const payload = {
      productId: form.productId,
      variantId: form.variantId || undefined,
      flashPrice: Number(form.flashPrice),
      quantity: Number(form.quantity),
      startAt: new Date(form.startAt).toISOString(),
      endAt: new Date(form.endAt).toISOString(),
    };
    setSaving(true);
    try {
      if (editing) {
        await flashDealApi.update(editing.id, {
          variantId: payload.variantId,
          flashPrice: payload.flashPrice,
          quantity: payload.quantity,
          startAt: payload.startAt,
          endAt: payload.endAt,
        });
        toast.success("Đã cập nhật flash sale");
      } else {
        await flashDealApi.create(payload);
        toast.success("Đã tạo flash sale");
      }
      setModalOpen(false);
      load();
    } catch {
      toast.error("Lưu thất bại");
    } finally { setSaving(false); }
  }

  async function handleToggle(deal: FlashDeal) {
    try {
      await flashDealApi.toggle(deal.id);
      toast.success(deal.isActive ? "Đã tạm tắt" : "Đã kích hoạt");
      load();
    } catch { toast.error("Thao tác thất bại"); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Xóa flash sale này?")) return;
    try {
      await flashDealApi.remove(id);
      toast.success("Đã xóa");
      load();
    } catch { toast.error("Xóa thất bại"); }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Quản lý Flash Sale</h1>
          <p className="text-sm text-text-secondary mt-1">Tạo chương trình flash sale trên toàn hệ thống</p>
        </div>
        <Button onClick={openCreate}>+ Tạo flash sale</Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />)}</div>
      ) : deals.length === 0 ? (
        <Card className="text-center py-16 text-text-secondary">
          <div className="text-5xl mb-4">⚡</div>
          <p className="text-lg mb-4">Chưa có flash sale nào</p>
          <Button variant="secondary" onClick={openCreate}>Tạo ngay</Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {deals.map((deal) => (
            <Card key={deal.id} className="p-4 flex items-center gap-4">
              <img src={deal.product?.thumbnailUrl || "/placeholder.svg"} alt="" className="w-16 h-16 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{deal.product?.name}</p>
                <div className="flex items-center gap-3 mt-1 text-sm">
                  <span className="text-red-500 font-semibold">{formatPrice(deal.flashPrice)}</span>
                  <span className="text-text-secondary line-through">{deal.originalPrice ? formatPrice(deal.originalPrice) : ""}</span>
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full",
                    deal.state === "active" && "bg-red-50 text-red-600",
                    deal.state === "upcoming" && "bg-blue-50 text-blue-600",
                    deal.state === "ended" && "bg-gray-100 text-text-secondary"
                  )}>
                    {deal.state === "active" && "Đang diễn ra"}
                    {deal.state === "upcoming" && "Sắp diễn ra"}
                    {deal.state === "ended" && "Đã kết thúc"}
                  </span>
                  {!deal.isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-600">Đã tắt</span>}
                </div>
                <div className="text-xs text-text-secondary mt-1">
                  Đã bán {deal.soldCount}/{deal.quantity} · {formatDate(deal.startAt)} → {formatDate(deal.endAt)}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={() => openEdit(deal)}>Sửa</Button>
                <Button variant="secondary" size="sm" onClick={() => handleToggle(deal)}>
                  {deal.isActive ? "Tắt" : "Bật"}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleDelete(deal.id)}>Xóa</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Sửa flash sale" : "Tạo flash sale"}>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-text-primary mb-1 block">Sản phẩm</label>
            <select
              value={form.productId}
              onChange={(e) => onProductChange(e.target.value)}
              disabled={!!editing}
              className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm disabled:bg-gray-50"
            >
              <option value="">Chọn sản phẩm</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {productDetail && productDetail.variants.length > 1 && (
            <div>
              <label className="text-sm font-medium text-text-primary mb-1 block">Phân loại</label>
              <select
                value={form.variantId}
                onChange={(e) => setForm((f) => ({ ...f, variantId: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm"
              >
                <option value="">Toàn bộ sản phẩm</option>
                {productDetail.variants.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-text-primary mb-1 block">Giá flash (₫)</label>
              <Input value={form.flashPrice} onChange={(e) => setForm((f) => ({ ...f, flashPrice: e.target.value }))} type="number" placeholder="0" />
            </div>
            <div>
              <label className="text-sm font-medium text-text-primary mb-1 block">Số lượng</label>
              <Input value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))} type="number" placeholder="10" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-text-primary mb-1 block">Bắt đầu</label>
              <Input value={form.startAt} onChange={(e) => setForm((f) => ({ ...f, startAt: e.target.value }))} type="datetime-local" />
            </div>
            <div>
              <label className="text-sm font-medium text-text-primary mb-1 block">Kết thúc</label>
              <Input value={form.endAt} onChange={(e) => setForm((f) => ({ ...f, endAt: e.target.value }))} type="datetime-local" />
            </div>
          </div>

          <Button onClick={handleSave} loading={saving} className="w-full">Lưu</Button>
        </div>
      </Modal>
    </div>
  );
}
