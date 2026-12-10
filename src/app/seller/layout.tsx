"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { ReactNode } from "react";
import { SidebarNav } from "@/components/layout/SidebarNav";

const NAV = [
  { href: "/seller/products", label: "Sản phẩm", icon: "📦" },
  { href: "/seller/flash-sales", label: "Flash Sale", icon: "⚡" },
  { href: "/seller/orders", label: "Đơn hàng", icon: "📋" },
  { href: "/seller/inventory", label: "Quản lý tồn kho", icon: "📊" },
  { href: "/seller/pickup-address", label: "Địa chỉ lấy hàng", icon: "🚚" },
];

export default function SellerLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  if (loading) {
    return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  }

  if (!user) {
    router.push("/login");
    return null;
  }

  if (user.role !== "seller") {
    router.push("/");
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex gap-8">
        <SidebarNav
          items={NAV}
          title="Kênh bán hàng"
          subtitle={user.email}
        />
        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
