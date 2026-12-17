"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "customer" as "customer" | "seller",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Vui lòng nhập họ tên";
    if (!form.email.includes("@")) errs.email = "Email không hợp lệ";
    if (form.password.length < 6) errs.password = "Mật khẩu tối thiểu 6 ký tự";
    if (form.password !== form.confirmPassword) errs.confirmPassword = "Mật khẩu không khớp";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    try {
      await register({ email: form.email, password: form.password, name: form.name, role: form.role });
      toast.success("Đăng ký thành công! Vui lòng kiểm tra email để xác thực.");
      router.push("/login");
    } catch (err: any) {
      toast.error(err?.error?.message || "Đăng ký thất bại");
    } finally {
      setLoading(false);
    }
  }

  const roleOptions = [
    {
      value: "customer" as const,
      icon: "cart" as const,
      title: "Người mua",
      hint: "Mua sắm, theo dõi đơn và đánh giá",
    },
    {
      value: "seller" as const,
      icon: "store" as const,
      title: "Người bán",
      hint: "Mở gian hàng và quản lý sản phẩm",
    },
  ];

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
            <h2 className="text-[26px] font-bold leading-tight">Tạo tài khoản chỉ trong vài phút</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/85">
              Tham gia cộng đồng mua sắm E-Commerce để lưu sản phẩm yêu thích, theo dõi đơn hàng và nhận gợi ý phù
              hợp với bạn.
            </p>
          </div>

          <p className="text-xs text-white/70">© {new Date().getFullYear()} E-Commerce</p>
        </div>

        {/* Form panel */}
        <div className="p-6 sm:p-8 md:p-10">
          <h1 className="text-xl font-semibold text-ink-primary">Đăng ký</h1>
          <p className="mt-1 text-sm text-ink-secondary">Tạo tài khoản để bắt đầu mua sắm</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Họ tên"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nguyễn Văn A"
              autoComplete="name"
              className="h-11 rounded-sm"
              error={errors.name}
              required
            />

            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="your@email.com"
              autoComplete="email"
              className="h-11 rounded-sm"
              error={errors.email}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Mật khẩu"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Tối thiểu 6 ký tự"
                autoComplete="new-password"
                className="h-11 rounded-sm"
                error={errors.password}
                required
              />

              <Input
                label="Xác nhận mật khẩu"
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                className="h-11 rounded-sm"
                error={errors.confirmPassword}
                required
              />
            </div>

            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink-primary">
                Bạn tham gia với vai trò <span className="text-primary">*</span>
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {roleOptions.map((opt) => {
                  const active = form.role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setForm({ ...form, role: opt.value })}
                      className={cn(
                        "flex items-start gap-2.5 rounded-sm border p-3 text-left transition-colors",
                        active
                          ? "border-primary bg-primary-50/70"
                          : "border-surface-300 hover:border-primary-300"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm",
                          active ? "bg-primary text-white" : "bg-surface-100 text-ink-secondary"
                        )}
                      >
                        <Icon name={opt.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            "block text-[13px] font-medium",
                            active ? "text-primary" : "text-ink-primary"
                          )}
                        >
                          {opt.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-4 text-ink-secondary">{opt.hint}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Button type="submit" loading={loading} className="h-11 w-full rounded-sm text-sm" size="lg">
              Đăng ký
            </Button>
          </form>

          <p className="mt-6 text-center text-[13px] text-ink-secondary">
            Đã có tài khoản?{" "}
            <Link href="/login" className="font-medium text-primary hover:text-primary-700">
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
