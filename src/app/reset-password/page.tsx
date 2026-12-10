"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { identityApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import toast from "react-hot-toast";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-20" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Mật khẩu tối thiểu 6 ký tự");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Mật khẩu không khớp");
      return;
    }

    setLoading(true);
    try {
      await identityApi.resetPassword({ token, password });
      setDone(true);
      toast.success("Đặt lại mật khẩu thành công!");
    } catch {
      toast.error("Liên kết không hợp lệ hoặc đã hết hạn");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-8 text-center">
          <div className="text-4xl mb-4">❌</div>
          <h1 className="text-xl font-bold text-text-primary mb-2">Liên kết không hợp lệ</h1>
          <p className="text-sm text-text-secondary mb-6">
            Vui lòng kiểm tra lại email hoặc yêu cầu đặt lại mật khẩu mới.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-text-primary">Đặt lại mật khẩu</h1>
          <p className="text-sm text-text-secondary mt-1">Nhập mật khẩu mới của bạn</p>
        </div>

        {done ? (
          <div className="text-center">
            <div className="text-4xl mb-4">✅</div>
            <p className="text-sm text-text-secondary mb-6">Mật khẩu đã được đặt lại thành công</p>
            <Button onClick={() => router.push("/login")}>Đăng nhập</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Mật khẩu mới" type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder="Tối thiểu 6 ký tự" required />
            <Input label="Xác nhận mật khẩu" type="password" value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Nhập lại mật khẩu" required />
            <Button type="submit" loading={loading} className="w-full" size="lg">
              Đặt lại mật khẩu
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
