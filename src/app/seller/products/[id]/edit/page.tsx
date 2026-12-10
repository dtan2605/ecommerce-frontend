"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { catalogApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { FileUpload, MultiFileUpload } from "@/components/ui/FileUpload";
import { Skeleton } from "@/components/ui/Skeleton";
import toast from "react-hot-toast";
import type { Category, Brand } from "@/types";

function specsToText(specs: string): string {
  try {
    const arr = JSON.parse(specs);
    if (Array.isArray(arr)) return arr.map((s: any) => `${s.key || ""}: ${s.value || ""}`).join(", ");
  } catch { /* not json */ }
  return specs;
}

function galleryToArray(galleryUrls?: string): string[] {
  if (!galleryUrls) return [];
  return galleryUrls.split(",").map(s => s.trim()).filter(Boolean);
}

function findParentId(cats: Category[], childId: string): string | null {
  for (const c of cats) {
    if (c.children) {
      if (c.children.some((child) => child.id === childId)) return c.id;
      const found = findParentId(c.children, childId);
      if (found) return found;
    }
  }
  return null;
}

export default function EditProductPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    shortDescription: "",
    metaTitle: "",
    metaDescription: "",
    categoryId: "",
    brandId: "",
    thumbnailUrl: "",
    videoUrl: "",
    specsText: "",
    dimensions: "",
    weight: 0,
    origin: "",
    warranty: "",
    barcode: "",
    sku: "",
  });
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [hasVariants, setHasVariants] = useState(false);
  const [variants, setVariants] = useState([{ name: "", sku: "", price: 0, stock: 0 }]);
  const [defaultPrice, setDefaultPrice] = useState(0);
  const [defaultStock, setDefaultStock] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const parentCategories = useMemo(() => categories.filter((c) => !c.parentId), [categories]);
  const childCategories = useMemo(
    () => categories.find((c) => c.id === selectedParentId)?.children || [],
    [categories, selectedParentId]
  );

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "seller") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    async function loadAll() {
      try {
        const [cats, brds, product] = await Promise.all([
          catalogApi.getCategories(),
          catalogApi.getBrands(),
          catalogApi.getProductById(id),
        ]);
        setCategories(cats);
        setBrands(brds);

        const catId = product.category?.id || "";
        const parentId = catId ? findParentId(cats, catId) : null;
        setSelectedParentId(parentId || "");
        setForm({
          name: product.name,
          description: product.description || "",
          shortDescription: product.shortDescription || "",
          metaTitle: product.metaTitle || "",
          metaDescription: product.metaDescription || "",
          categoryId: catId,
          brandId: product.brand?.id || "",
          thumbnailUrl: product.thumbnailUrl || "",
          videoUrl: product.videoUrl || "",
          specsText: specsToText(product.specifications || ""),
          dimensions: product.dimensions || "",
          weight: product.weight || 0,
          origin: product.origin || "",
          warranty: product.warranty || "",
          barcode: product.barcode || "",
          sku: product.sku || "",
        });
        setGalleryUrls(galleryToArray(product.galleryUrls));
        const pv = product.variants || [];
        const isSingle = pv.length === 1 && pv[0].name === "Mặc định";
        setHasVariants(!isSingle);
        if (isSingle) {
          setDefaultPrice(pv[0].price);
          setDefaultStock(pv[0].stock);
        }
        setVariants(pv.map((v: any) => ({ name: v.name, sku: v.sku, price: v.price, stock: v.stock })));
      } catch {
        toast.error("Không thể tải thông tin sản phẩm");
      }
      setLoading(false);
    }
    if (user?.role === "seller") loadAll();
  }, [id, user]);

  function convertSpecs(text: string): string {
    const entries = text.split(",").map(s => s.trim()).filter(Boolean);
    const specs = entries.map(e => {
      const sep = e.includes(":") ? ":" : e.includes(":") ? ":" : "";
      if (!sep) return { key: e, value: "" };
      const idx = e.indexOf(sep);
      return { key: e.slice(0, idx).trim(), value: e.slice(idx + 1).trim() };
    });
    return JSON.stringify(specs);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Vui lòng nhập tên sản phẩm"); return; }
    if (!form.categoryId) { toast.error("Vui lòng chọn danh mục"); return; }
    if (!form.shortDescription.trim()) { toast.error("Vui lòng nhập mô tả ngắn"); return; }
    if (hasVariants) {
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        if (!v.name.trim()) { toast.error(`Vui lòng nhập tên phân loại ${i + 1}`); return; }
        if (!v.sku.trim()) { toast.error(`Vui lòng nhập SKU phân loại ${i + 1}`); return; }
        if (!v.price || v.price <= 0) { toast.error(`Giá phân loại ${i + 1} phải lớn hơn 0`); return; }
        if (v.stock < 0) { toast.error(`Tồn kho phân loại ${i + 1} không được âm`); return; }
      }
    } else {
      if (!defaultPrice || defaultPrice <= 0) { toast.error("Vui lòng nhập giá sản phẩm lớn hơn 0"); return; }
      if (defaultStock < 0) { toast.error("Tồn kho không được âm"); return; }
    }

    setSaving(true);
    try {
      const result = await catalogApi.updateProduct(id, {
        name: form.name,
        description: form.description || undefined,
        shortDescription: form.shortDescription || undefined,
        metaTitle: form.metaTitle || undefined,
        metaDescription: form.metaDescription || undefined,
        categoryId: form.categoryId || undefined,
        brandId: form.brandId || undefined,
        thumbnailUrl: form.thumbnailUrl || undefined,
        galleryUrls: galleryUrls.length > 0 ? galleryUrls.join(",") : undefined,
        videoUrl: form.videoUrl || undefined,
        specifications: form.specsText.trim() ? convertSpecs(form.specsText) : undefined,
        dimensions: form.dimensions || undefined,
        weight: form.weight,
        origin: form.origin || undefined,
        warranty: form.warranty || undefined,
        barcode: form.barcode || undefined,
        sku: form.sku || undefined,
        variants: hasVariants
          ? variants.map((v) => ({ name: v.name, sku: v.sku, price: v.price, stock: v.stock }))
          : [{ name: "Mặc định", sku: form.sku, price: defaultPrice, stock: defaultStock }],
      });
      if (result.status !== "Approved") {
        toast.success(result.message || "Sản phẩm đã được cập nhật và cần được duyệt lại.");
      } else {
        toast.success("Cập nhật sản phẩm thành công!");
      }
      router.push("/seller/products");
    } catch (err: any) {
      toast.error(err?.error?.message || "Cập nhật thất bại");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) return <div className="max-w-3xl mx-auto px-4 py-8"><Skeleton className="h-8 w-48 mb-6" /><div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-40" /></div></div>;
  if (!user || user.role !== "seller") return null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Sửa sản phẩm</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="p-6 space-y-4">
          <h2 className="font-semibold text-text-primary">Thông tin cơ bản</h2>

          <Input label="Tên sản phẩm" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="VD: MacBook Pro 14 inch M3 Pro" required />

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">Mô tả ngắn</label>
            <input value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              placeholder="VD: Chip M3 Pro - 18GB RAM - 512GB SSD"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary" />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">Mô tả chi tiết</label>
            <textarea value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={4}
              placeholder="Viết mô tả chi tiết về sản phẩm..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Tiêu đề SEO" value={form.metaTitle}
              onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
              placeholder="VD: MacBook Pro M3 Pro 2025" />
            <Input label="Mô tả SEO" value={form.metaDescription}
              onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
              placeholder="VD: MacBook Pro 14 inch với chip M3 Pro" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Danh mục</label>
              <select value={selectedParentId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setSelectedParentId(pid);
                  const parentCat = categories.find((c) => c.id === pid);
                  const hasChildren = parentCat?.children && parentCat.children.length > 0;
                  setForm({ ...form, categoryId: hasChildren ? "" : pid });
                }}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                required>
                <option value="">Chọn danh mục</option>
                {parentCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Thương hiệu</label>
              <select value={form.brandId}
                onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary">
                <option value="">Chọn thương hiệu</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
              </select>
            </div>
          </div>
          {childCategories.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Danh mục phụ</label>
              <select value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary">
                <option value="">Chọn danh mục phụ</option>
                {childCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-semibold text-text-primary">Hình ảnh & Video</h2>
          <FileUpload label="Ảnh đại diện" value={form.thumbnailUrl}
            onChange={(url) => setForm({ ...form, thumbnailUrl: url })} />
          <MultiFileUpload label="Ảnh gallery" values={galleryUrls}
            onValuesChange={setGalleryUrls} />
          <FileUpload label="Video" value={form.videoUrl}
            onChange={(url) => setForm({ ...form, videoUrl: url })} accept="video/*" />
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-semibold text-text-primary">Thông số kỹ thuật</h2>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Thông số kỹ thuật
              <span className="text-xs text-text-secondary ml-2">(nhập theo dạng: CPU: M3 Pro, RAM: 18GB, ...)</span>
            </label>
            <textarea value={form.specsText}
              onChange={(e) => setForm({ ...form, specsText: e.target.value })}
              rows={3}
              placeholder="VD: CPU: M3 Pro, RAM: 18GB, Ổ cứng: 512GB SSD"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary" />
          </div>
          <Input label="Kích thước" value={form.dimensions}
            onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
            placeholder="VD: 35.6 x 24.1 x 1.6 cm" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Cân nặng (kg)" type="number" value={form.weight || ""}
              onChange={(e) => setForm({ ...form, weight: Number(e.target.value) })} />
            <Input label="Xuất xứ" value={form.origin}
              onChange={(e) => setForm({ ...form, origin: e.target.value })}
              placeholder="VD: Việt Nam, Trung Quốc" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Bảo hành" value={form.warranty}
              onChange={(e) => setForm({ ...form, warranty: e.target.value })}
              placeholder="VD: 12 tháng" />
            <Input label="Mã vạch" value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              placeholder="VD: 8934567890123" />
          </div>
          <Input label="SKU sản phẩm" value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            placeholder="VD: MBP14-M3P" />
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h2 className="font-semibold text-text-primary">Phân loại / Biến thể</h2>
              <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
                <input type="checkbox" checked={hasVariants} onChange={(e) => setHasVariants(e.target.checked)}
                  className="rounded border-gray-300 text-primary focus:ring-primary/30" />
                Có phân loại
              </label>
            </div>
            {hasVariants && (
              <Button type="button" size="sm" variant="outline" onClick={() => setVariants([...variants, { name: "", sku: "", price: 0, stock: 0 }])}>+ Thêm</Button>
            )}
          </div>

          {!hasVariants && (
            <div className="grid grid-cols-2 gap-4">
              <Input label="Giá sản phẩm" type="number" value={defaultPrice || ""}
                onChange={(e) => setDefaultPrice(Number(e.target.value))} required />
              <Input label="Tồn kho" type="number" value={defaultStock || ""}
                onChange={(e) => setDefaultStock(Number(e.target.value))} required />
            </div>
          )}

          {hasVariants && (
            <div className="space-y-3">
              {variants.map((v, i) => (
                <div key={i} className="flex items-end gap-3 p-3 bg-surface-50 rounded-lg">
                  <Input label="Tên" value={v.name}
                    onChange={(e) => { const u = [...variants]; u[i].name = e.target.value; setVariants(u); }}
                    placeholder="VD: 128GB" className="flex-1" required />
                  <Input label="SKU" value={v.sku}
                    onChange={(e) => { const u = [...variants]; u[i].sku = e.target.value; setVariants(u); }}
                    placeholder="VD: PH-128" className="flex-1" required />
                  <Input label="Giá" type="number" value={v.price || ""}
                    onChange={(e) => { const u = [...variants]; u[i].price = Number(e.target.value); setVariants(u); }}
                    className="w-28" required />
                  <Input label="Kho" type="number" value={v.stock || ""}
                    onChange={(e) => { const u = [...variants]; u[i].stock = Number(e.target.value); setVariants(u); }}
                    className="w-20" required />
                  {variants.length > 1 && (
                    <button type="button" onClick={() => setVariants(variants.filter((_, idx) => idx !== i))}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg">✕</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="flex gap-3">
          <Button type="submit" loading={saving} size="lg">Lưu thay đổi</Button>
          <Button type="button" variant="ghost" onClick={() => router.push("/seller/products")}>Hủy</Button>
        </div>
      </form>
    </div>
  );
}
