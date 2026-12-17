import { ProductCard } from "./ProductCard";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { Icon } from "@/components/ui/Icon";
import type { ProductListItem } from "@/types";

interface ProductGridProps {
  products?: ProductListItem[];
  loading?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  emptyAction?: { label: string; href: string };
}

export function ProductGrid({
  products,
  loading,
  emptyTitle = "Không tìm thấy sản phẩm",
  emptyHint = "Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.",
  emptyAction,
}: ProductGridProps) {
  if (loading) return <ProductGridSkeleton />;

  if (!products || products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded bg-white px-4 py-16 text-center shadow-card">
        <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-100 text-ink-muted">
          <Icon name="search" className="h-7 w-7" />
        </span>
        <h3 className="text-base font-semibold text-ink-primary">{emptyTitle}</h3>
        <p className="mt-1 max-w-sm text-sm text-ink-secondary">{emptyHint}</p>
        {emptyAction && (
          <a
            href={emptyAction.href}
            className="mt-5 inline-flex h-9 items-center justify-center rounded bg-primary px-5 text-sm font-medium text-white transition-colors hover:bg-primary-600"
          >
            {emptyAction.label}
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
