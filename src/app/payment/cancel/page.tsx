"use client";

import Link from "next/link";

export const dynamic = "force-dynamic";

export default function PaymentCancelPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-warning/10 flex items-center justify-center">
        <svg className="w-10 h-10 text-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-text-primary mb-2">Thanh toán bị hủy</h1>
      <p className="text-text-secondary mb-8">
        Bạn đã hủy thanh toán. Đơn hàng chưa được tạo.
      </p>
      <div className="flex items-center justify-center gap-4">
        <Link href="/cart"
          className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg border border-gray-200 text-sm font-medium hover:bg-surface-100 transition-colors">
          Quay lại giỏ hàng
        </Link>
        <Link href="/checkout"
          className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition-colors">
          Thử lại
        </Link>
      </div>
    </div>
  );
}
