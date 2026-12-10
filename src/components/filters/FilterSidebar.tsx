"use client";

import { ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { Category, Brand, SearchFacetValue, SearchPriceRangeFacet } from "@/types";

// ─── Shared primitives ─────────────────────────────────────

export function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-text-primary mb-3">{title}</h3>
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
      onClick={onClick}
      className={cn(
        "block w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors",
        indent && "pl-8",
        active
          ? "bg-primary-50 text-primary font-medium"
          : "text-text-secondary hover:text-text-primary hover:bg-surface-100"
      )}
    >
      {children}
    </button>
  );
}

export function FilterCount({ count }: { count?: number }) {
  if (count === undefined) return null;
  return <span className="text-xs text-text-secondary ml-1">({count})</span>;
}

export function ActiveFilterChip({
  label,
  onClear,
}: {
  label: string;
  onClear: () => void;
}) {
  return (
    <button
      onClick={onClear}
      className="flex items-center gap-2 px-3 py-1.5 text-sm bg-primary-50 text-primary rounded-lg"
    >
      <span>{label}</span>
      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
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
    <div className="space-y-0.5">
      {showAll && (
        <FilterOption active={!selectedId} onClick={() => onSelect(undefined)}>
          Tất cả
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
                  onClick={() => toggle(cat.id)}
                  aria-label={isOpen ? "Thu gọn" : "Mở rộng"}
                  className="w-5 h-5 shrink-0 flex items-center justify-center rounded text-text-secondary hover:text-primary transition-colors"
                >
                  <svg
                    className={cn("w-3 h-3 transition-transform", isOpen && "rotate-90")}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ) : (
                <span className="w-5 h-5 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <FilterOption active={selectedId === cat.id} onClick={() => onSelect(cat.id)}>
                  {cat.name}
                </FilterOption>
              </div>
            </div>
            {hasChildren && isOpen && (
              <div className="pl-5">
                {children.map((child) => (
                  <FilterOption key={child.id} indent active={selectedId === child.id} onClick={() => onSelect(child.id)}>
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

// ─── Brand list ────────────────────────────────────────────

interface BrandListProps {
  brands: Brand[];
  selectedId?: string;
  onSelect: (id?: string) => void;
}

export function BrandList({ brands, selectedId, onSelect }: BrandListProps) {
  return (
    <div className="space-y-0.5">
      <FilterOption active={!selectedId} onClick={() => onSelect(undefined)}>
        Tất cả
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
  const hasRange = from || to;

  if (ranges && ranges.length > 0) {
    return (
      <div className="space-y-0.5">
        <FilterOption active={!hasRange} onClick={() => onSelect(undefined, undefined)}>
          Tất cả
        </FilterOption>
        {ranges.map((range) => (
          <FilterOption
            key={range.label}
            active={from === String(range.from) && to === (range.to ? String(range.to) : undefined)}
            onClick={() => onSelect(String(range.from), range.to ? String(range.to) : undefined)}
          >
            {range.label}
            <FilterCount count={range.count} />
          </FilterOption>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <input
        type="number"
        placeholder="Từ"
        value={from || ""}
        onChange={(e) => onSelect(e.target.value || undefined, to)}
        className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      <input
        type="number"
        placeholder="Đến"
        value={to || ""}
        onChange={(e) => onSelect(from, e.target.value || undefined)}
        className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
    </div>
  );
}

// ─── Rating ─────────────────────────────────────────────────

interface RatingProps {
  ratings?: SearchFacetValue[];
  selected?: number;
  onSelect: (rating?: number) => void;
}

export function RatingFilter({ ratings, selected, onSelect }: RatingProps) {
  const options =
    ratings && ratings.length > 0
      ? ratings.map((r) => ({ value: Number(r.key), count: r.count }))
      : [4, 3, 2, 1].map((value) => ({ value, count: undefined }));

  return (
    <div className="space-y-0.5">
      <FilterOption active={!selected} onClick={() => onSelect(undefined)}>
        Tất cả
      </FilterOption>
      {options.map((opt) => (
        <FilterOption
          key={opt.value}
          active={selected === opt.value}
          onClick={() => onSelect(opt.value)}
        >
          <span className="text-yellow-500">★</span> {opt.value}+
          <FilterCount count={opt.count} />
        </FilterOption>
      ))}
    </div>
  );
}

// ─── Active filters panel ──────────────────────────────────

interface ActiveFiltersProps {
  chips: { key: string; label: string }[];
  onClearAll: () => void;
}

export function ActiveFilters({ chips, onClearAll }: ActiveFiltersProps) {
  if (chips.length === 0) return null;
  return (
    <FilterSection title="Đang lọc">
      <div className="space-y-1">
        {chips.map((chip) => (
          <ActiveFilterChip key={chip.key} label={chip.label} onClear={() => onClearAll()} />
        ))}
        <button
          onClick={onClearAll}
          className="text-xs text-text-secondary hover:text-primary"
        >
          Xóa bộ lọc
        </button>
      </div>
    </FilterSection>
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
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl p-6 max-h-[70vh] overflow-y-auto animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Bộ lọc</h3>
          <button onClick={onClose} className="text-text-secondary">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="space-y-4">{children}</div>
      </div>
    </div>
  );
}

export function FilterToggleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="md:hidden flex items-center gap-2 text-sm text-text-secondary"
    >
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
      </svg>
      Bộ lọc
    </button>
  );
}

// ─── Desktop filter sidebar (composable) ───────────────────

export function FilterSidebar({ children }: { children: ReactNode }) {
  return <aside className="hidden md:block w-56 shrink-0 space-y-6">{children}</aside>;
}
