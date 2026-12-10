"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { identityApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import AddressSelect from "@/components/address/AddressSelect";
import { ProfileSidebar } from "@/components/layout/ProfileSidebar";
import toast from "react-hot-toast";
import type { Address } from "@/types";

export default function AddressesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", street: "", ward: "", district: "", city: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  async function loadAddresses() {
    try {
      const data = await identityApi.getAddresses();
      setAddresses(data);
    } catch { /* ignore */ }
    setLoading(false);
  }

  useEffect(() => { if (user) loadAddresses(); }, [user]);

  function openCreate() {
    setEditingId(null);
    setForm({ name: "", phone: "", street: "", ward: "", district: "", city: "" });
    setModalOpen(true);
  }

  function openEdit(addr: Address) {
    setEditingId(addr.id);
    setForm({ name: addr.name, phone: addr.phone, street: addr.street, ward: addr.ward, district: addr.district, city: addr.city });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await identityApi.updateAddress(editingId, form);
        toast.success("Cập nhật địa chỉ thành công");
      } else {
        await identityApi.createAddress(form as Address);
        toast.success("Thêm địa chỉ thành công");
      }
      setModalOpen(false);
      loadAddresses();
    } catch {
      toast.error("Lưu thất bại");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Xóa địa chỉ này?")) return;
    try {
      await identityApi.deleteAddress(id);
      toast.success("Đã xóa địa chỉ");
      loadAddresses();
    } catch {
      toast.error("Xóa thất bại");
    }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Tài khoản của tôi</h1>

      <div className="grid md:grid-cols-[240px_1fr] gap-8">
        <ProfileSidebar />

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-text-primary">Sổ địa chỉ</h2>
            <Button size="sm" onClick={openCreate}>+ Thêm mới</Button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="skeleton h-24 rounded-xl" />
              ))}
            </div>
          ) : addresses.length === 0 ? (
            <Card className="p-8 text-center">
              <div className="text-4xl mb-3">📍</div>
              <p className="text-text-secondary text-sm">Chưa có địa chỉ nào. Thêm địa chỉ giao hàng đầu tiên.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <Card key={addr.id}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-text-primary">{addr.name}</span>
                        <span className="text-sm text-text-secondary">| {addr.phone}</span>
                        {addr.isDefault && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-primary-50 text-primary rounded-full">
                            Mặc định
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-text-secondary">{addr.street}, {addr.ward}, {addr.district}, {addr.city}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => openEdit(addr)} className="text-sm text-accent hover:text-accent-600">Sửa</button>
                      <button onClick={() => handleDelete(addr.id)} className="text-sm text-red-500 hover:text-red-600">Xóa</button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Sửa địa chỉ" : "Thêm địa chỉ"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Họ tên" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Số điện thoại" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </div>
          <Input label="Địa chỉ" value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} placeholder="Số nhà, tên đường" required />
          <AddressSelect
            province={form.city}
            ward={form.ward}
            onProvinceChange={(city) => setForm({ ...form, city, ward: "", district: "" })}
            onWardChange={(ward) => setForm({ ...form, ward })}
          />
          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving}>{editingId ? "Cập nhật" : "Thêm mới"}</Button>
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Hủy</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
