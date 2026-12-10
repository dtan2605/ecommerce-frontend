"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/contexts/CartContext";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { SearchBar } from "@/components/search/SearchBar";
import { TierBadge } from "@/components/product/TierBadge";
import { SEGMENTS, visibleSegmentKeys } from "@/lib/segments";

export function Header() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { unreadCount: notifUnread, connected } = useNotifications();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isPlatinum = user?.tier === "Platinum";
  const segmentKeys = visibleSegmentKeys(isPlatinum);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initials = user
    ? user.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
    : "";

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center h-16 gap-4">
          <Link href="/" className="text-xl font-bold text-primary shrink-0">
            E-Commerce
          </Link>

          <div className="hidden md:flex flex-1 justify-center">
            <SearchBar className="w-full max-w-lg" />
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            {user?.role === "seller" && (
              <Link href="/seller/products">
                <Button variant="outline" size="sm" className="border-accent/30 text-accent hover:bg-accent/5">
                  Kênh bán
                </Button>
              </Link>
            )}
            {user && (
              <Link href="/notifications" className="relative p-2 text-text-secondary hover:text-primary rounded-lg hover:bg-surface-100 transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {notifUnread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white min-w-[18px] h-[18px]">
                    {notifUnread > 99 ? "99+" : notifUnread}
                  </span>
                )}
                {connected && notifUnread === 0 && (
                  <span
                    className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-success border-2 border-white"
                    title="Đang kết nối trực tiếp"
                  />
                )}
              </Link>
            )}
            {user && (
              <Link href="/wishlist" className="relative p-2 text-text-secondary hover:text-primary rounded-lg hover:bg-surface-100 transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </Link>
            )}
            <Link href="/cart" className="relative p-2 text-text-secondary hover:text-primary rounded-lg hover:bg-surface-100 transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
              </svg>
              {itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white min-w-[18px] h-[18px]">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold hover:bg-primary/20 transition-colors cursor-pointer"
                  title={user.name}
                >
                  {initials}
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-medium text-text-primary truncate">{user.name}</p>
                      <p className="text-xs text-text-secondary truncate">{user.email}</p>
                      {user.tier && <TierBadge tier={user.tier} className="mt-1" />}
                    </div>
                    <Link
                      href="/profile"
                      className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                      onClick={() => setDropdownOpen(false)}
                    >
                      Tài khoản
                    </Link>
                    {user.role === "customer" && (
                      <Link
                        href="/orders"
                        className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Đơn hàng
                      </Link>
                    )}
                    {user.role === "seller" && (
                      <Link
                        href="/seller/products"
                        className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Kênh bán
                      </Link>
                    )}
                    {user.role === "admin" && (
                      <>
                        <Link
                          href="/admin"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Dashboard
                        </Link>
                        <Link
                          href="/admin/users"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Người dùng
                        </Link>
                        <Link
                          href="/admin/orders"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Đơn hàng
                        </Link>
                        <Link
                          href="/admin/warehouses"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Kho hàng
                        </Link>
                        <Link
                          href="/admin/products"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Duyệt sản phẩm
                        </Link>
                        <Link
                          href="/admin/categories"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Danh mục
                        </Link>
                        <Link
                          href="/admin/brands"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Thương hiệu
                        </Link>
                        <Link
                          href="/admin/reviews"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Đánh giá
                        </Link>
                        <Link
                          href="/admin/audit-logs"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Audit logs
                        </Link>
                        <Link
                          href="/admin/settings"
                          className="block px-4 py-2 text-sm text-text-secondary hover:bg-surface-100 hover:text-text-primary"
                          onClick={() => setDropdownOpen(false)}
                        >
                          Cài đặt
                        </Link>
                      </>
                    )}
                    <div className="border-t border-gray-100 mt-1 pt-1">
                      <button
                        onClick={() => { logout(); setDropdownOpen(false); }}
                        className="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
                      >
                        Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">Đăng nhập</Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Đăng ký</Button>
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 ml-auto rounded-lg hover:bg-surface-100"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Khu vực mua sắm nav */}
      <div className="hidden md:block border-t border-gray-100 bg-surface-50">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
          <Link href="/products" className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-text-secondary hover:text-primary hover:bg-surface-100 rounded-t-lg whitespace-nowrap">
            Tất cả sản phẩm
          </Link>
          <span className="text-gray-300">|</span>
          <Link href="/flash-sale" className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-red-500 hover:bg-surface-100 rounded-t-lg whitespace-nowrap">
            <span>⚡</span>
            <span>Flash Sale</span>
          </Link>
          <span className="text-gray-300">|</span>
          {segmentKeys.map((key) => {
            const s = SEGMENTS[key];
            return (
              <Link
                key={key}
                href={`/segments/${key}`}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-t-lg whitespace-nowrap transition-colors hover:bg-surface-100 ${s.accentText}`}
              >
                <span>{s.icon}</span>
                <span>{s.label}</span>
                <span className="text-xs text-text-secondary font-normal">{s.priceLabel}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className={cn("md:hidden border-t border-gray-100 overflow-hidden transition-all duration-250", menuOpen ? "max-h-96" : "max-h-0")}>
        <div className="px-4 py-3 space-y-1">
          <div className="mb-3">
            <SearchBar mobile placeholder="Tìm sản phẩm..." />
          </div>
          <Link href="/products" className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
            Tất cả sản phẩm
          </Link>
          <Link href="/flash-sale" className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-surface-100 text-red-500" onClick={() => setMenuOpen(false)}>
            ⚡ Flash Sale
          </Link>
          {segmentKeys.map((key) => {
            const s = SEGMENTS[key];
            return (
              <Link key={key} href={`/segments/${key}`} className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-surface-100 ${s.accentText}`} onClick={() => setMenuOpen(false)}>
                <span>{s.icon}</span>
                <span>{s.label}</span>
                <span className="text-xs text-text-secondary font-normal ml-auto">{s.priceLabel}</span>
              </Link>
            );
          })}
          {user && (
            <>
              <Link href="/notifications" className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                Thông báo {notifUnread > 0 && `(${notifUnread})`}
              </Link>
              <Link href="/wishlist" className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                Yêu thích
              </Link>
            </>
          )}
          <Link href="/cart" className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
            </svg>
            Giỏ hàng {itemCount > 0 && `(${itemCount})`}
          </Link>
          {user ? (
            <>
              <Link href="/profile" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                Tài khoản
              </Link>
              {user.role === "customer" && (
                <Link href="/orders" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                  Đơn hàng
                </Link>
              )}
              {user.role === "seller" && (
                <Link href="/seller/products" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                  Kênh bán
                </Link>
              )}
              {user.role === "admin" && (
                <>
                  <Link href="/admin" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Dashboard
                  </Link>
                  <Link href="/admin/users" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Người dùng
                  </Link>
                  <Link href="/admin/orders" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Đơn hàng
                  </Link>
                  <Link href="/admin/warehouses" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Kho hàng
                  </Link>
                  <Link href="/admin/products" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Duyệt sản phẩm
                  </Link>
                  <Link href="/admin/categories" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Danh mục
                  </Link>
                  <Link href="/admin/brands" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Thương hiệu
                  </Link>
                  <Link href="/admin/reviews" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Đánh giá
                  </Link>
                  <Link href="/admin/audit-logs" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Audit logs
                  </Link>
                  <Link href="/admin/settings" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                    Cài đặt
                  </Link>
                </>
              )}
              <button onClick={() => { logout(); setMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-surface-100">
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                Đăng nhập
              </Link>
              <Link href="/register" className="block px-3 py-2 text-sm rounded-lg hover:bg-surface-100" onClick={() => setMenuOpen(false)}>
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
