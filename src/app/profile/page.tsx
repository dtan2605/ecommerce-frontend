"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { identityApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { ProfileSidebar } from "@/components/layout/ProfileSidebar";
import { TierBadge } from "@/components/product/TierBadge";
import toast from "react-hot-toast";

const ROLE_LABELS: Record<string, string> = {
  customer: "Khách hàng",
  seller: "Người bán",
  admin: "Quản trị viên",
  staff: "Nhân viên",
};

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "" });

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) setForm({ name: user.name, phone: user.phone || "" });
  }, [user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await identityApi.updateProfile(form);
      toast.success("Cập nhật thông tin thành công");
    } catch {
      toast.error("Cập nhật thất bại");
    } finally {
      setSaving(false);
    }
  }

  const initials = user?.name?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Tài khoản của tôi</h1>

      <div className="grid md:grid-cols-[240px_1fr] gap-8">
        <ProfileSidebar />

        <div className="space-y-6">
          {/* User info card */}
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-bold">
                {initials}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-text-primary">{user.name}</h2>
                <p className="text-sm text-text-secondary">{user.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                  <TierBadge tier={user.tier} />
                  {user.emailVerified ? (
                    <span className="text-xs text-success">✅ Đã xác thực</span>
                  ) : (
                    <span className="text-xs text-warning">⚠️ Chưa xác thực</span>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Seller portal */}
          {user.role === "seller" && (
            <Card className="p-6 border-accent/20">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Kênh bán hàng</h2>
                  <p className="text-sm text-text-secondary mt-1">
                    Quản lý đơn hàng, sản phẩm và tồn kho
                  </p>
                </div>
                <Link href="/seller/products">
                  <Button>Vào kênh bán</Button>
                </Link>
              </div>
            </Card>
          )}

          {/* Edit profile */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-text-primary mb-6">Chỉnh sửa hồ sơ</h2>
            <form onSubmit={handleSave} className="space-y-4 max-w-md">
              <Input label="Email" value={user.email} disabled helperText="Email không thể thay đổi" />
              <Input label="Họ tên" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <Input label="Số điện thoại" type="tel" value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0912345678" />
              <Button type="submit" loading={saving}>Lưu thay đổi</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
