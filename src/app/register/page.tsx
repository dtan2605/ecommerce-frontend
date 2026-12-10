"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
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

  return (
    <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-text-primary">Đăng ký</h1>
          <p className="text-sm text-text-secondary mt-1">
            Tạo tài khoản để bắt đầu mua sắm
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Họ tên"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nguyễn Văn A"
            error={errors.name}
            required
          />

          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="your@email.com"
            error={errors.email}
            required
          />

          <Input
            label="Mật khẩu"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Tối thiểu 6 ký tự"
            error={errors.password}
            required
          />

          <Input
            label="Xác nhận mật khẩu"
            type="password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            placeholder="Nhập lại mật khẩu"
            error={errors.confirmPassword}
            required
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-text-primary">
              Bạn là?
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, role: "customer" })}
                className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium border-2 transition-all ${
                  form.role === "customer"
                    ? "border-primary bg-primary-50 text-primary"
                    : "border-gray-200 text-text-secondary hover:border-gray-300"
                }`}
              >
                Người mua
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, role: "seller" })}
                className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium border-2 transition-all ${
                  form.role === "seller"
                    ? "border-primary bg-primary-50 text-primary"
                    : "border-gray-200 text-text-secondary hover:border-gray-300"
                }`}
              >
                Người bán
              </button>
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Đăng ký
          </Button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-6">
          Đã có tài khoản?{" "}
          <Link href="/login" className="text-accent hover:text-accent-600 font-medium">
            Đăng nhập
          </Link>
        </p>
      </Card>
    </div>
  );
}
