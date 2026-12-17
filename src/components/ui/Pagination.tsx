"use client";

import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}

/** Returns a compact page window: 1 … 4 [5] 6 … 12 */
function pageWindow(page: number, totalPages: number): (number | "ellipsis-left" | "ellipsis-right")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => pages.add(p));

  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  const out: (number | "ellipsis-left" | "ellipsis-right")[] = [];
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) {
      out.push(p <= page ? "ellipsis-left" : "ellipsis-right");
    }
    out.push(p);
  });
  return out;
}

export function Pagination({ page, totalPages, onChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className={cn("flex items-center justify-center gap-1.5", className)} aria-label="Phân trang">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Trang trước"
        className="flex h-8 w-8 items-center justify-center rounded border border-surface-300 bg-white text-ink-secondary transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-surface-300 disabled:hover:text-ink-secondary"
      >
        <Icon name="chevron-left" className="h-4 w-4" />
      </button>

      {pageWindow(page, totalPages).map((item) =>
        typeof item === "number" ? (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              "h-8 min-w-8 rounded px-2 text-sm font-medium transition-colors",
              item === page
                ? "bg-primary text-white"
                : "border border-surface-300 bg-white text-ink-secondary hover:border-primary hover:text-primary"
            )}
          >
            {item}
          </button>
        ) : (
          <span key={item} className="px-1 text-ink-muted">
            …
          </span>
        )
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Trang sau"
        className="flex h-8 w-8 items-center justify-center rounded border border-surface-300 bg-white text-ink-secondary transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-surface-300 disabled:hover:text-ink-secondary"
      >
        <Icon name="chevron-right" className="h-4 w-4" />
      </button>
    </nav>
  );
}
