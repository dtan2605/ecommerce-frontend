"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/contexts/CartContext";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { SearchBar } from "@/components/search/SearchBar";
import { SEGMENTS, visibleSegmentKeys } from "@/lib/segments";

const POPULAR_KEYWORDS = ["iPhone 15 Pro Max", "MacBook Pro", "Nike Air Max", "Samsung Galaxy S24", "Bàn làm việc"];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { unreadCount: notifUnread } = useNotifications();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isPlatinum = user?.tier === "Platinum";
  const segmentKeys = visibleSegmentKeys(isPlatinum);
  const sellerHref = user && (user.role === "seller" || user.role === "admin") ? "/seller/products" : "/register";

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navLink = (href: string, label: string, icon: "zap" | "grid" | "tag" | "star" | "shield" | null, extra?: string) => {
    const active = href === "/products" ? pathname === "/products" : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        className={cn(
          "flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 text-[13px] font-medium transition-colors sm:px-3",
          active
            ? "border-primary text-primary"
            : "border-transparent text-ink-primary hover:text-primary",
          extra
        )}
      >
        {icon && <Icon name={icon} className="h-4 w-4" />}
        <span>{label}</span>
      </Link>
    );
  };

  const topLink = "inline-flex items-center gap-1 whitespace-nowrap text-white/95 transition-colors hover:text-white";

  return (
    <header className="bg-gradient-to-b from-[#ee4d2d] to-[#ff7337] text-white">
      {/* Utility bar */}
      <div className="hidden border-b border-white/10 md:block">
        <div className="container-shop flex h-8 items-center justify-between text-xs">
          <nav className="flex items-center gap-5" aria-label="Liên kết nhanh">
            <Link href={sellerHref} className={topLink}>
              Kênh người bán
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin" className={topLink}>
                Quản trị
              </Link>
            )}
            <Link href="/flash-sale" className={topLink}>
              Flash Sale
            </Link>
            <Link href="/products" className={topLink}>
              Sản phẩm
            </Link>
          </nav>

          <nav className="flex items-center gap-5" aria-label="Tài khoản">
            {user ? (
              <>
                <Link href="/notifications" className={topLink}>
                  <Icon name="bell" className="h-3.5 w-3.5" />
                  Thông báo
                  {notifUnread > 0 && (
                    <span className="ml-0.5 rounded-full bg-white px-1.5 text-[10px] font-bold leading-4 text-primary">
                      {notifUnread > 99 ? "99+" : notifUnread}
                    </span>
                  )}
                </Link>
                {user.role === "customer" && (
                  <Link href="/orders" className={topLink}>
                    Đơn hàng
                  </Link>
                )}
                <Link href="/wishlist" className={topLink}>
                  Yêu thích
                </Link>
                <Link href="/profile" className={cn(topLink, "font-medium")}>
                  <Icon name="user" className="h-3.5 w-3.5" />
                  {user.name}
                </Link>
                <button type="button" onClick={() => logout()} className={cn(topLink, "cursor-pointer")}>
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link href="/register" className={cn(topLink, "font-semibold")}>
                  Đăng ký
                </Link>
                <span className="h-3 w-px bg-white/30" />
                <Link href="/login" className={cn(topLink, "font-semibold")}>
                  Đăng nhập
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>

      {/* Main row */}
      <div className="container-shop flex items-center gap-3 py-3 md:gap-6 md:py-4">
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-white/95 transition-colors hover:bg-white/10 md:hidden"
          aria-label="Mở menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <Icon name={menuOpen ? "close" : "menu"} className="h-6 w-6" />
        </button>

        <Link href="/" className="flex shrink-0 items-center gap-2 text-white" aria-label="E-Commerce - Trang chủ">
          <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-white/15 md:h-10 md:w-10">
            <Icon name="cart" className="h-5 w-5 md:h-6 md:w-6" strokeWidth={2} />
          </span>
          <span className="text-xl font-bold leading-none tracking-tight md:text-[22px]">E-Commerce</span>
        </Link>

        <div className="hidden min-w-0 flex-1 flex-col items-center md:flex">
          <div className="w-full max-w-[640px]">
            <SearchBar variant="header" />
          </div>
          <div className="mt-1.5 flex w-full max-w-[640px] items-center gap-3 overflow-hidden whitespace-nowrap text-[11px] text-white/85">
            <span className="shrink-0 font-medium text-white/95">Phổ biến:</span>
            {POPULAR_KEYWORDS.map((kw) => (
              <Link
                key={kw}
                href={`/search?q=${encodeURIComponent(kw)}`}
                className="shrink-0 transition-colors hover:text-white hover:underline"
              >
                {kw}
              </Link>
            ))}
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Link
            href="/cart"
            aria-label={`Giỏ hàng${itemCount > 0 ? ` (${itemCount} sản phẩm)` : ""}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-sm text-white transition-colors hover:bg-white/10 md:h-11 md:w-11"
          >
            <Icon name="cart" className="h-6 w-6 md:h-7 md:w-7" strokeWidth={1.9} />
            {itemCount > 0 && (
              <span className="absolute right-0 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-primary bg-white px-1 text-[10px] font-bold leading-none text-primary">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile search */}
      <div className="container-shop pb-3 md:hidden">
        <SearchBar variant="header" placeholder="Tìm sản phẩm, thương hiệu..." />
      </div>

      {/* Category strip */}
      <div className="bg-white text-ink-primary shadow-header">
        <nav className="container-shop no-scrollbar flex items-center overflow-x-auto" aria-label="Danh mục">
          {navLink("/products", "Tất cả sản phẩm", "grid")}
          {navLink("/flash-sale", "Flash Sale", "zap", "text-primary [&:not(.border-primary)]:text-primary")}
          <span className="mx-0.5 h-4 w-px shrink-0 bg-surface-300" />
          {segmentKeys.map((key) => {
            const s = SEGMENTS[key];
            return (
              <Link
                key={key}
                href={`/segments/${key}`}
                className={cn(
                  "flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 text-[13px] font-medium transition-colors sm:px-3",
                  pathname.startsWith(`/segments/${key}`)
                    ? "border-primary text-primary"
                    : "border-transparent text-ink-primary hover:text-primary"
                )}
              >
                <Icon name={s.iconName} className="h-4 w-4" />
                <span>{s.label}</span>
                <span className="hidden text-[11px] font-normal text-ink-muted lg:inline">{s.priceLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div ref={menuRef} className="border-t border-white/15 bg-white text-ink-primary shadow-pop md:hidden">
          <div className="container-shop space-y-1 py-3">
            {user ? (
              <div className="mb-2 flex items-center gap-3 rounded-sm bg-surface-50 px-3 py-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                  {user.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-ink-secondary">{user.email}</p>
                </div>
              </div>
            ) : (
              <div className="mb-2 flex gap-2">
                <Link
                  href="/login"
                  className="flex h-10 flex-1 items-center justify-center rounded-sm bg-primary text-sm font-semibold text-white"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="flex h-10 flex-1 items-center justify-center rounded-sm border border-primary text-sm font-semibold text-primary"
                >
                  Đăng ký
                </Link>
              </div>
            )}

            {[
              { href: "/products", label: "Tất cả sản phẩm", icon: "grid" as const },
              { href: "/flash-sale", label: "Flash Sale", icon: "zap" as const },
              ...segmentKeys.map((key) => ({
                href: `/segments/${key}`,
                label: `${SEGMENTS[key].label} · ${SEGMENTS[key].priceLabel}`,
                icon: SEGMENTS[key].iconName,
              })),
              ...(user
                ? [
                    ...(user.role === "customer"
                      ? [{ href: "/orders", label: "Đơn hàng của tôi", icon: "receipt" as const }]
                      : []),
                    { href: "/notifications", label: `Thông báo${notifUnread > 0 ? ` (${notifUnread})` : ""}`, icon: "bell" as const },
                    { href: "/wishlist", label: "Sản phẩm yêu thích", icon: "heart" as const },
                    { href: "/profile", label: "Tài khoản", icon: "user" as const },
                    ...(user.role === "seller" || user.role === "admin"
                      ? [{ href: "/seller/products", label: "Kênh người bán", icon: "store" as const }]
                      : []),
                    ...(user.role === "admin"
                      ? [{ href: "/admin", label: "Quản trị", icon: "dashboard" as const }]
                      : []),
                  ]
                : []),
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors hover:bg-surface-100"
                onClick={() => setMenuOpen(false)}
              >
                <Icon name={item.icon} className="h-4.5 w-4.5 h-[18px] w-[18px] text-ink-secondary" />
                {item.label}
              </Link>
            ))}
            {user && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm text-primary transition-colors hover:bg-primary-50"
              >
                <Icon name="logout" className="h-[18px] w-[18px]" />
                Đăng xuất
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
