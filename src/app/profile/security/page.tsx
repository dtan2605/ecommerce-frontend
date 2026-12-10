"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { identityApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { ProfileSidebar } from "@/components/layout/ProfileSidebar";
import toast from "react-hot-toast";

export default function SecurityPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (form.newPassword.length < 6) { toast.error("Mật khẩu tối thiểu 6 ký tự"); return; }
    if (form.newPassword !== form.confirmPassword) { toast.error("Mật khẩu không khớp"); return; }

    setSaving(true);
    try {
      await identityApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success("Đổi mật khẩu thành công");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err: any) {
      toast.error(err?.error?.message || "Đổi mật khẩu thất bại");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Tài khoản của tôi</h1>

      <div className="grid md:grid-cols-[240px_1fr] gap-8">
        <ProfileSidebar />

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-6">Bảo mật</h2>

          <div className="max-w-md space-y-6">
            <div className="flex items-center justify-between p-4 bg-surface-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-text-primary">Email</p>
                <p className="text-sm text-text-secondary">{user.email}</p>
              </div>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${user.emailVerified ? "bg-green-50 text-success" : "bg-yellow-50 text-warning"}`}>
                {user.emailVerified ? "Đã xác thực" : "Chưa xác thực"}
              </span>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h3 className="text-base font-medium text-text-primary mb-4">Đổi mật khẩu</h3>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Input label="Mật khẩu hiện tại" type="password" value={form.currentPassword}
                  onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required />
                <Input label="Mật khẩu mới" type="password" value={form.newPassword}
                  onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                  placeholder="Tối thiểu 6 ký tự" required />
                <Input label="Xác nhận mật khẩu mới" type="password" value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required />
                <Button type="submit" loading={saving}>Đổi mật khẩu</Button>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
