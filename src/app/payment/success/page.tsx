"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { cartApi } from "@/lib/api";

function SuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [countdown, setCountdown] = useState(5);
  const [done, setDone] = useState(false);
  const orderCode = searchParams.get("orderCode") || searchParams.get("id") || "";

  useEffect(() => {
    if (done) return;
    setDone(true);

    const orderId = sessionStorage.getItem("checkout_orderId");
    if (orderId) {
      const cartId = sessionStorage.getItem("checkout_cartId");
      if (cartId) cartApi.clearCart(cartId).catch(() => {});
      sessionStorage.removeItem("checkout_orderId");
      sessionStorage.removeItem("checkout_cartId");
    }

    const interval = setInterval(() => {
      setCountdown((c) => Math.max(c - 1, 0));
    }, 1000);

    const timer = setTimeout(() => {
      clearInterval(interval);
      if (orderId) router.push(`/orders/${orderId}`);
      else router.push("/orders");
    }, 5000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [done, router]);

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-success/10 flex items-center justify-center">
        <svg className="w-10 h-10 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-text-primary mb-2">Thanh toán thành công!</h1>
      <p className="text-text-secondary mb-8">
        Cảm ơn bạn đã đặt hàng. Đơn hàng của bạn đang được xử lý.
      </p>
      {orderCode && (
        <p className="text-sm text-text-secondary mb-6">
          Mã giao dịch: <span className="font-medium text-text-primary">{orderCode}</span>
        </p>
      )}
      <p className="text-sm text-text-secondary mb-8">
        Tự động chuyển đến trang đơn hàng sau {countdown} giây...
      </p>
      <Link href="/orders"
        className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition-colors">
        Xem đơn hàng
      </Link>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto" />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}
