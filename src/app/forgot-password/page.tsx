"use client";

import { useState } from "react";
import Link from "next/link";
import { identityApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      await identityApi.forgotPassword(email);
      setSent(true);
      toast.success("Email đặt lại mật khẩu đã được gửi!");
    } catch {
      toast.error("Gửi email thất bại. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-text-primary">Quên mật khẩu</h1>
          <p className="text-sm text-text-secondary mt-1">
            Nhập email để nhận hướng dẫn đặt lại mật khẩu
          </p>
        </div>

        {sent ? (
          <div className="text-center">
            <div className="text-4xl mb-4">✅</div>
            <p className="text-sm text-text-secondary mb-6">
              Email đặt lại mật khẩu đã được gửi đến <strong>{email}</strong>.
              Vui lòng kiểm tra hộp thư đến và spam.
            </p>
            <Link href="/login">
              <Button variant="outline">Quay lại đăng nhập</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
            />
            <Button type="submit" loading={loading} className="w-full" size="lg">
              Gửi yêu cầu
            </Button>
          </form>
        )}

        <p className="text-center text-sm text-text-secondary mt-6">
          <Link href="/login" className="text-accent hover:text-accent-600">
            Quay lại đăng nhập
          </Link>
        </p>
      </Card>
    </div>
  );
}
