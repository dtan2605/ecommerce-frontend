"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await login(form.email, form.password);
      toast.success("Đăng nhập thành công!");
      // Full page navigation so the app fully re-initializes with the new
      // account (fresh state for admin/seller guards and page data).
      window.location.href = user.role === "admin" ? "/admin" : "/";
    } catch (err: any) {
      setError(err?.error?.message || "Email hoặc mật khẩu không đúng");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-text-primary">Đăng nhập</h1>
          <p className="text-sm text-text-secondary mt-1">
            Chào mừng bạn quay trở lại
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg">
              {error}
            </div>
          )}

          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="your@email.com"
            required
          />

          <Input
            label="Mật khẩu"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
            required
          />

          <div className="flex items-center justify-end">
            <Link
              href="/forgot-password"
              className="text-sm text-accent hover:text-accent-600 transition-colors"
            >
              Quên mật khẩu?
            </Link>
          </div>

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Đăng nhập
          </Button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-6">
          Chưa có tài khoản?{" "}
          <Link href="/register" className="text-accent hover:text-accent-600 font-medium">
            Đăng ký ngay
          </Link>
        </p>
      </Card>
    </div>
  );
}
