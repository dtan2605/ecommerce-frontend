"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { SidebarNav } from "@/components/layout/SidebarNav";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: "📊", exact: true },
  { href: "/admin/users", label: "Người dùng", icon: "👥" },
  { href: "/admin/orders", label: "Đơn hàng", icon: "📦" },
  { href: "/admin/products", label: "Duyệt SP", icon: "✅" },
  { href: "/admin/flash-sales", label: "Flash Sale", icon: "⚡" },
  { href: "/admin/categories", label: "Danh mục", icon: "📂" },
  { href: "/admin/brands", label: "Thương hiệu", icon: "🏷️" },
  { href: "/admin/warehouses", label: "Kho hàng", icon: "🏭" },
  { href: "/admin/reviews", label: "Đánh giá", icon: "⭐" },
  { href: "/admin/audit-logs", label: "Audit logs", icon: "📜" },
  { href: "/admin/settings", label: "Cài đặt", icon: "⚙️" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") {
    router.push("/login");
    return null;
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <SidebarNav
        items={NAV_ITEMS}
        title="Quản trị"
        subtitle={user.email}
      />
      <main className="flex-1 min-w-0 bg-surface">
        {children}
      </main>
    </div>
  );
}
