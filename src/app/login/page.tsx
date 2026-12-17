"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Icon } from "@/components/ui/Icon";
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
    <div className="container-shop py-6 md:py-10">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded bg-white shadow-card md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {/* Brand panel */}
        <div className="hidden flex-col justify-between bg-gradient-to-b from-primary to-[#ff7337] p-8 text-white md:flex">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold" aria-label="E-Commerce - Trang chủ">
            <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-white/15">
              <Icon name="cart" className="h-5 w-5" strokeWidth={2} />
            </span>
            E-Commerce
          </Link>

          <div>
            <h2 className="text-[26px] font-bold leading-tight">Mua sắm thông minh, giá tốt mỗi ngày</h2>
            <ul className="mt-6 space-y-3 text-sm text-white/90">
              <li className="flex items-center gap-2.5">
                <Icon name="tag" className="h-4 w-4 shrink-0" />
                Hàng ngàn sản phẩm, nhiều mức giá
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="truck" className="h-4 w-4 shrink-0" />
                Giao hàng toàn quốc, theo dõi đơn
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="shield" className="h-4 w-4 shrink-0" />
                Thanh toán COD hoặc VNPay an toàn
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="star" className="h-4 w-4 shrink-0" />
                Đánh giá thật từ người đã mua
              </li>
            </ul>
          </div>

          <p className="text-xs text-white/70">© {new Date().getFullYear()} E-Commerce</p>
        </div>

        {/* Form panel */}
        <div className="p-6 sm:p-8 md:p-10">
          <h1 className="text-xl font-semibold text-ink-primary">Đăng nhập</h1>
          <p className="mt-1 text-sm text-ink-secondary">Chào mừng bạn quay trở lại E-Commerce</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-sm border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-600">
                <Icon name="close" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            )}

            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="your@email.com"
              autoComplete="email"
              className="h-11 rounded-sm"
              required
            />

            <Input
              label="Mật khẩu"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              autoComplete="current-password"
              className="h-11 rounded-sm"
              required
            />

            <div className="flex items-center justify-end">
              <Link href="/forgot-password" className="text-[13px] font-medium text-primary hover:text-primary-700">
                Quên mật khẩu?
              </Link>
            </div>

            <Button type="submit" loading={loading} className="h-11 w-full rounded-sm text-sm" size="lg">
              Đăng nhập
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-ink-muted">
            <span className="h-px flex-1 bg-surface-200" />
            HOẶC
            <span className="h-px flex-1 bg-surface-200" />
          </div>

          <p className="text-center text-[13px] text-ink-secondary">
            Chưa có tài khoản?{" "}
            <Link href="/register" className="font-medium text-primary hover:text-primary-700">
              Đăng ký ngay
            </Link>
          </p>

          <div className="mt-6 rounded-sm bg-surface-50 px-3 py-2.5 text-center text-xs text-ink-secondary">
            Người bán?{" "}
            <Link href="/register" className="font-medium text-accent hover:underline">
              Đăng ký kênh bán hàng
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
