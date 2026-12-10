"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SidebarNavItem {
  href: string;
  label: string;
  icon?: string;
  exact?: boolean;
}

interface SidebarNavProps {
  items: SidebarNavItem[];
  title?: string;
  subtitle?: string;
  header?: ReactNode;
  footer?: ReactNode;
  widthClass?: string;
}

function isActive(pathname: string, item: SidebarNavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

export function SidebarNav({ items, title, subtitle, header, footer, widthClass = "w-56" }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile nav */}
      <nav className="md:hidden flex gap-1 mb-6 overflow-x-auto pb-1">
        {items.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-colors",
                active ? "bg-primary text-white" : "bg-surface-100 text-text-secondary hover:bg-surface-200"
              )}
            >
              {item.icon && <span>{item.icon}</span>}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Desktop sidebar */}
      <aside className={cn("hidden md:block shrink-0", widthClass)}>
        <div className="sticky top-24 space-y-1">
          {header ?? (
            (title || subtitle) && (
              <div className="px-4 py-3 mb-2">
                {title && <p className="text-sm font-semibold text-text-primary">{title}</p>}
                {subtitle && <p className="text-xs text-text-secondary truncate">{subtitle}</p>}
              </div>
            )
          )}
          {items.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-primary-50 text-primary font-medium"
                    : "text-text-secondary hover:text-text-primary hover:bg-surface-100"
                )}
              >
                {item.icon && <span>{item.icon}</span>}
                {item.label}
              </Link>
            );
          })}
          {footer && (
            <>
              <hr className="my-3 border-gray-100" />
              {footer}
            </>
          )}
        </div>
      </aside>
    </>
  );
}
