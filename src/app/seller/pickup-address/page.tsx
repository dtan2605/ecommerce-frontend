"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { identityApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import AddressSelect from "@/components/address/AddressSelect";
import toast from "react-hot-toast";
import type { PickupAddress } from "@/types";

export default function SellerPickupAddressPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [form, setForm] = useState<PickupAddress>({
    name: "", phone: "", street: "", ward: "", city: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "seller") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user?.role !== "seller") return;
    identityApi
      .getPickupAddress()
      .then((data) => {
        setForm({
          name: data.name || "",
          phone: data.phone || "",
          street: data.street || "",
          ward: data.ward || "",
          city: data.city || "",
        });
      })
      .catch(() => { /* chưa có địa chỉ lấy hàng */ })
      .finally(() => setLoading(false));
  }, [user]);

  const handleSave = async () => {
    if (!form.name || !form.phone || !form.street || !form.city || !form.ward) {
      toast.error("Vui lòng nhập đầy đủ thông tin địa chỉ lấy hàng");
      return;
    }
    setSaving(true);
    try {
      await identityApi.updatePickupAddress(form);
      toast.success("Đã lưu địa chỉ lấy hàng");
    } catch {
      toast.error("Lưu thất bại");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "seller") return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-1">Địa chỉ lấy hàng</h1>
      <p className="text-sm text-text-secondary mb-6">
        Địa chỉ nơi shipper đến lấy hàng để giao cho người mua.
      </p>

      <Card className="p-6">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton h-10 rounded-lg" />)}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Tên người liên hệ" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Nguyễn Văn A" required />
              <Input label="Số điện thoại" value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="VD: 0901234567" required />
            </div>
            <Input label="Địa chỉ (số nhà, tên đường)" value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })} placeholder="VD: 123 Nguyễn Huệ" required />
            <AddressSelect
              province={form.city}
              ward={form.ward}
              onProvinceChange={(city) => setForm({ ...form, city, ward: "" })}
              onWardChange={(ward) => setForm({ ...form, ward })}
            />
            <div className="pt-2">
              <Button onClick={handleSave} loading={saving}>Lưu địa chỉ lấy hàng</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
