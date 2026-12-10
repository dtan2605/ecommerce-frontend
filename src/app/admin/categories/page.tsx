"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi, catalogApi } from "@/lib/api";
import { slugify, cn } from "@/lib/utils";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import toast from "react-hot-toast";
import type { Category } from "@/types";

const ICON_OPTIONS = ["⚡", "👕", "👗", "👟", "📚", "📱", "💻", "🏠", "🛋️", "🍜", "🍎", "⚽", "🚗", "💄", "🧸", "⌚", "🎧", "💍"];

export default function AdminCategoriesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", description: "", icon: "", parentId: "" });

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  const load = async () => {
    setLoading(true);
    try {
      const data = await catalogApi.getCategories();
      setCategories(data);
    } catch { toast.error("Không thể tải danh mục"); }
    setLoading(false);
  };

  useEffect(() => { if (user?.role === "admin") load(); }, [user]);

  async function handleSave() {
    if (!form.name) { toast.error("Vui lòng nhập tên"); return; }
    try {
      const payload = {
        name: form.name,
        slug: form.slug || slugify(form.name),
        description: form.description,
        icon: form.icon,
        parentId: form.parentId || null,
      };
      if (editing) {
        await adminApi.updateCategory(editing.id, payload as any);
        toast.success("Đã cập nhật danh mục");
      } else {
        await adminApi.createCategory(payload as any);
        toast.success("Đã tạo danh mục");
      }
      setShowModal(false);
      setEditing(null);
      setForm({ name: "", slug: "", description: "", icon: "", parentId: "" });
      load();
    } catch { toast.error("Thao tác thất bại"); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Xóa danh mục này?")) return;
    try {
      await adminApi.deleteCategory(id);
      toast.success("Đã xóa");
      load();
    } catch { toast.error("Xóa thất bại"); }
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, description: cat.description || "", icon: cat.icon || "", parentId: cat.parentId || "" });
    setShowModal(true);
  }

  function openCreate() {
    setEditing(null);
    setForm({ name: "", slug: "", description: "", icon: "", parentId: "" });
    setShowModal(true);
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Danh mục</h1>
        <Button onClick={openCreate}>+ Thêm danh mục</Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : categories.length === 0 ? (
        <Card className="p-12 text-center"><p className="text-text-secondary">Chưa có danh mục</p></Card>
      ) : (
        <div className="space-y-2">
          {categories.map((cat) => (
            <Card key={cat.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-surface-100 flex items-center justify-center text-xl">{cat.icon || "📦"}</span>
                  <div>
                    <p className="font-medium">{cat.name}</p>
                    <p className="text-xs text-text-secondary">/{cat.slug} - {cat.productCount} SP</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(cat)}>Sửa</Button>
                  <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDelete(cat.id)}>Xóa</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "Sửa danh mục" : "Thêm danh mục"}>
        <div className="space-y-4">
          <Input label="Tên" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} />
          <Input label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <div>
            <label className="block text-sm font-medium mb-1">Biểu tượng (logo)</label>
            <div className="flex flex-wrap gap-1.5">
              {ICON_OPTIONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setForm({ ...form, icon })}
                  className={cn(
                    "w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-colors",
                    form.icon === icon
                      ? "bg-primary text-white ring-2 ring-primary/30"
                      : "bg-surface-100 hover:bg-surface-200"
                  )}
                >
                  {icon}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setForm({ ...form, icon: "" })}
                className={cn(
                  "h-9 px-2 rounded-lg text-xs flex items-center justify-center transition-colors",
                  !form.icon ? "bg-primary text-white" : "bg-surface-100 hover:bg-surface-200 text-text-secondary"
                )}
              >
                Không có
              </button>
            </div>
          </div>
          <Input label="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div>
            <label className="block text-sm font-medium mb-1">Danh mục cha</label>
            <select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm">
              <option value="">Không (danh mục gốc)</option>
              {categories.filter(c => !c.parentId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <Button onClick={handleSave} className="w-full">{editing ? "Cập nhật" : "Tạo mới"}</Button>
        </div>
      </Modal>
    </div>
  );
}
