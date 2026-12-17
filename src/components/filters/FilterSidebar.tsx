"use client";

import { ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import type { Category, Brand, SearchFacetValue, SearchPriceRangeFacet } from "@/types";

// ─── Shared primitives ─────────────────────────────────────

export function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 border-b border-surface-100 pb-2 text-[11px] font-bold uppercase tracking-wide text-ink-primary">
        {title}
      </h3>
      {children}
    </div>
  );
}

export function FilterOption({
  active,
  onClick,
  children,
  indent = false,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  indent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex w-full items-center gap-2 rounded-sm px-1 py-1.5 text-left text-[13px] leading-snug transition-colors",
        indent && "pl-6",
        active ? "text-primary" : "text-ink-primary hover:text-primary"
      )}
    >
      <span
        className={cn(
          "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border transition-colors",
          active ? "border-primary bg-primary text-white" : "border-surface-300 bg-white"
        )}
      >
        {active && <Icon name="check" className="h-2.5 w-2.5" strokeWidth={3} />}
      </span>
      <span className={cn("min-w-0 flex-1", active && "font-medium")}>{children}</span>
    </button>
  );
}

export function FilterCount({ count }: { count?: number }) {
  if (count === undefined) return null;
  return <span className="ml-auto shrink-0 pl-1 text-xs text-ink-muted">({count})</span>;
}

// ─── Active filter chips ──────────────────────────────────

export function ActiveFilters({
  chips,
  onClearAll,
}: {
  chips: { key: string; label: string; onClear?: () => void }[];
  onClearAll: () => void;
}) {
  if (chips.length === 0) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded bg-white px-3 py-2.5 shadow-card">
      <span className="text-xs font-medium text-ink-secondary">Đã chọn:</span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onClear ?? onClearAll}
          className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-primary-200 bg-primary-50 pl-2.5 pr-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary-100"
        >
          {chip.label}
          <Icon name="close" className="h-3.5 w-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="ml-auto text-xs font-medium text-ink-secondary underline-offset-2 transition-colors hover:text-primary hover:underline"
      >
        Xóa tất cả
      </button>
    </div>
  );
}

// ─── Category tree (with children) ─────────────────────────

interface CategoryTreeProps {
  categories: Category[];
  selectedId?: string;
  onSelect: (id?: string) => void;
  showAll?: boolean;
}

export function CategoryTree({ categories, selectedId, onSelect, showAll = true }: CategoryTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!selectedId) return;
    setExpanded((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (const cat of categories) {
        if (cat.children?.some((child) => child.id === selectedId) && !next.has(cat.id)) {
          next.add(cat.id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [categories, selectedId]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="-mx-1">
      {showAll && (
        <FilterOption active={!selectedId} onClick={() => onSelect(undefined)}>
          Tất cả danh mục
        </FilterOption>
      )}
      {categories.map((cat) => {
        const children = cat.children || [];
        const hasChildren = children.length > 0;
        const isOpen = expanded.has(cat.id);
        return (
          <div key={cat.id}>
            <div className="flex items-center gap-0.5">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggle(cat.id)}
                  aria-label={isOpen ? "Thu gọn danh mục" : "Mở rộng danh mục"}
                  aria-expanded={isOpen}
                  className="flex h-5 w-4 shrink-0 items-center justify-center rounded-sm text-ink-muted transition-colors hover:text-primary"
                >
                  <Icon
                    name="chevron-right"
                    className={cn("h-3 w-3 transition-transform", isOpen && "rotate-90")}
                  />
                </button>
              ) : (
                <span className="h-5 w-4 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <FilterOption active={selectedId === cat.id} onClick={() => onSelect(cat.id)}>
                  {cat.name}
                </FilterOption>
              </div>
            </div>
            {hasChildren && isOpen && (
              <div>
                {children.map((child) => (
                  <FilterOption
                    key={child.id}
                    indent
                    active={selectedId === child.id}
                    onClick={() => onSelect(child.id)}
                  >
                    {child.name}
                  </FilterOption>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Brand list ───────────────────────────────────────────

interface BrandListProps {
  brands: Brand[];
  selectedId?: string;
  onSelect: (id?: string) => void;
}

export function BrandList({ brands, selectedId, onSelect }: BrandListProps) {
  return (
    <div className="-mx-1">
      <FilterOption active={!selectedId} onClick={() => onSelect(undefined)}>
        Tất cả thương hiệu
      </FilterOption>
      {brands.map((brand) => (
        <FilterOption key={brand.id} active={selectedId === brand.id} onClick={() => onSelect(brand.id)}>
          {brand.name}
        </FilterOption>
      ))}
    </div>
  );
}

// ─── Price range ───────────────────────────────────────────

interface PriceRangeProps {
  ranges?: SearchPriceRangeFacet[];
  from?: string;
  to?: string;
  onSelect: (from?: string, to?: string) => void;
}

export function PriceRangeFilter({ ranges, from, to, onSelect }: PriceRangeProps) {
  const [minValue, setMinValue] = useState(from || "");
  const [maxValue, setMaxValue] = useState(to || "");

  useEffect(() => {
    setMinValue(from || "");
    setMaxValue(to || "");
  }, [from, to]);

  const apply = () => {
    const cleanMin = minValue.trim();
    const cleanMax = maxValue.trim();
    onSelect(cleanMin || undefined, cleanMax || undefined);
  };

  return (
    <div className="space-y-3">
      {ranges && ranges.length > 0 && (
        <div className="-mx-1">
          {ranges.map((range) => {
            const active =
              from === String(range.from) && to === (range.to !== undefined ? String(range.to) : undefined);
            return (
              <FilterOption
                key={range.label}
                active={active}
                onClick={() => onSelect(String(range.from), range.to !== undefined ? String(range.to) : undefined)}
              >
                {range.label}
                <FilterCount count={range.count} />
              </FilterOption>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Từ"
            aria-label="Giá từ"
            value={minValue}
            onChange={(e) => setMinValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply()}
            className="h-8 w-full min-w-0 rounded-sm border border-surface-300 px-2 text-xs text-ink-primary focus:border-primary focus:outline-none"
          />
          <span className="text-ink-muted">-</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Đến"
            aria-label="Giá đến"
            value={maxValue}
            onChange={(e) => setMaxValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply()}
            className="h-8 w-full min-w-0 rounded-sm border border-surface-300 px-2 text-xs text-ink-primary focus:border-primary focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={apply}
          className="h-8 w-full rounded-sm bg-primary text-xs font-semibold text-white transition-colors hover:bg-primary-600"
        >
          Áp dụng
        </button>
      </div>
    </div>
  );
}

// ─── Rating ───────────────────────────────────────────────

interface RatingProps {
  ratings?: SearchFacetValue[];
  selected?: number;
  onSelect: (rating?: number) => void;
}

export function RatingFilter({ ratings, selected, onSelect }: RatingProps) {
  const options =
    ratings && ratings.length > 0
      ? ratings.map((r) => ({ value: Number(r.key), count: r.count as number | undefined }))
      : [5, 4, 3, 2, 1].map((value) => ({ value, count: undefined }));

  return (
    <div className="-mx-1">
      <FilterOption active={!selected} onClick={() => onSelect(undefined)}>
        Tất cả đánh giá
        <FilterCount />
      </FilterOption>
      {options
        .filter((opt) => Number.isFinite(opt.value) && opt.value >= 1 && opt.value <= 5)
        .sort((a, b) => b.value - a.value)
        .map((opt) => (
          <FilterOption
            key={opt.value}
            active={selected === opt.value}
            onClick={() => onSelect(selected === opt.value ? undefined : opt.value)}
          >
            <span className="inline-flex items-center gap-1">
              <Icon name="star" filled className="h-3 w-3 text-amber-400" strokeWidth={0} />
              <span>{opt.value} sao trở lên</span>
              <FilterCount count={opt.count} />
            </span>
          </FilterOption>
        ))}
    </div>
  );
}

// ─── Mobile filter sheet ───────────────────────────────────

export function MobileFilterSheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Bộ lọc">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 flex max-h-[80vh] animate-slide-up flex-col rounded-t-xl bg-white">
        <div className="flex items-center justify-between border-b border-surface-100 px-4 py-3">
          <h3 className="text-base font-semibold">Bộ lọc</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bộ lọc"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-100"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">{children}</div>
        <div className="border-t border-surface-100 p-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-sm bg-primary text-sm font-semibold text-white"
          >
            Xem kết quả
          </button>
        </div>
      </div>
    </div>
  );
}

export function FilterToggleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-surface-300 bg-white px-3 text-sm font-medium text-ink-primary md:hidden"
    >
      <Icon name="filter" className="h-4 w-4" />
      Bộ lọc
    </button>
  );
}

// ─── Desktop filter sidebar (composable) ───────────────────

export function FilterSidebar({ children }: { children: ReactNode }) {
  return (
    <aside className="hidden w-[200px] shrink-0 md:block">
      <div className="space-y-4 rounded bg-white p-3 shadow-card">{children}</div>
    </aside>
  );
}
