"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { identityApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-20" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Token xác thực không hợp lệ");
      return;
    }

    identityApi
      .verifyEmail(token)
      .then((res) => {
        setStatus("success");
        setMessage(res.message || "Xác thực email thành công!");
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err?.error?.message || "Xác thực thất bại");
      });
  }, [token]);

  return (
    <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8 text-center">
        {status === "verifying" && (
          <>
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4" />
            <h1 className="text-xl font-bold text-text-primary">Đang xác thực...</h1>
          </>
        )}

        {status === "success" && (
          <>
            <div className="text-4xl mb-4">✅</div>
            <h1 className="text-xl font-bold text-text-primary mb-2">{message}</h1>
            <p className="text-sm text-text-secondary mb-6">
              Tài khoản của bạn đã được kích hoạt.
            </p>
            <Button onClick={() => router.push("/login")}>Đăng nhập ngay</Button>
          </>
        )}

        {status === "error" && (
          <>
            <div className="text-4xl mb-4">❌</div>
            <h1 className="text-xl font-bold text-text-primary mb-2">{message}</h1>
            <p className="text-sm text-text-secondary mb-6">
              Liên kết có thể đã hết hạn hoặc không hợp lệ.
            </p>
            <Button variant="outline" onClick={() => router.push("/login")}>
              Quay lại đăng nhập
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}
