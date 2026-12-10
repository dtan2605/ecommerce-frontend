"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi, catalogApi } from "@/lib/api";
import { slugify } from "@/lib/utils";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import toast from "react-hot-toast";
import type { Brand } from "@/types";

export default function AdminBrandsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", description: "", logoUrl: "" });

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  const load = async () => {
    setLoading(true);
    try {
      const data = await catalogApi.getBrands();
      setBrands(data);
    } catch { toast.error("Không thể tải thương hiệu"); }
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
        logoUrl: form.logoUrl,
      };
      if (editing) {
        await adminApi.updateBrand(editing.id, payload);
        toast.success("Đã cập nhật thương hiệu");
      } else {
        await adminApi.createBrand(payload);
        toast.success("Đã tạo thương hiệu");
      }
      setShowModal(false);
      setEditing(null);
      setForm({ name: "", slug: "", description: "", logoUrl: "" });
      load();
    } catch { toast.error("Thao tác thất bại"); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Xóa thương hiệu này?")) return;
    try {
      await adminApi.deleteBrand(id);
      toast.success("Đã xóa");
      load();
    } catch { toast.error("Xóa thất bại"); }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Thương hiệu</h1>
        <Button onClick={() => { setEditing(null); setForm({ name: "", slug: "", description: "", logoUrl: "" }); setShowModal(true); }}>+ Thêm</Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : brands.length === 0 ? (
        <Card className="p-12 text-center"><p className="text-text-secondary">Chưa có thương hiệu</p></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {brands.map((b) => (
            <Card key={b.id}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{b.name}</p>
                  <p className="text-xs text-text-secondary">/{b.slug} - {b.productCount} SP</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => { setEditing(b); setForm({ name: b.name, slug: b.slug, description: b.description || "", logoUrl: b.logoUrl || "" }); setShowModal(true); }}>Sửa</Button>
                  <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDelete(b.id)}>Xóa</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "Sửa thương hiệu" : "Thêm thương hiệu"}>
        <div className="space-y-4">
          <Input label="Tên" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} />
          <Input label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <Input label="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Input label="Logo URL" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
          <Button onClick={handleSave} className="w-full">{editing ? "Cập nhật" : "Tạo mới"}</Button>
        </div>
      </Modal>
    </div>
  );
}
