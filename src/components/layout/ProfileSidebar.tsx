"use client";

import { SidebarNav } from "@/components/layout/SidebarNav";
import { useAuth } from "@/lib/auth-context";

const PROFILE_NAV = [
  { href: "/profile", label: "Hồ sơ", icon: "👤", exact: true },
  { href: "/profile/addresses", label: "Địa chỉ", icon: "📍" },
  { href: "/profile/security", label: "Bảo mật", icon: "🔒" },
];

export function ProfileSidebar() {
  const { logout } = useAuth();

  return (
    <SidebarNav
      items={PROFILE_NAV}
      footer={
        <button
          onClick={logout}
          className="block w-full text-left px-4 py-2.5 rounded-lg text-red-600 hover:bg-red-50 text-sm transition-colors"
        >
          Đăng xuất
        </button>
      }
    />
  );
}
