"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { catalogApi } from "@/lib/api";
import { ProductGrid } from "@/components/product/ProductGrid";
import { SortBar } from "@/components/product/SortBar";
import { ProductGridSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { Icon, categoryIconName, categoryToneClass } from "@/components/ui/Icon";
import {
  FilterSidebar,
  FilterSection,
  FilterOption,
  PriceRangeFilter,
  RatingFilter,
  ActiveFilters,
  MobileFilterSheet,
  FilterToggleButton,
} from "@/components/filters/FilterSidebar";
import { formatNumber, formatPrice } from "@/lib/utils";
import type { Category, ProductListItem } from "@/types";

const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá thấp → cao" },
  { value: "price_desc", label: "Giá cao → thấp" },
  { value: "rating", label: "Đánh giá cao" },
];

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [allProducts, setAllProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState("newest");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const subCategories = useMemo(() => category?.children || [], [category]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const cat = await catalogApi.getCategoryBySlug(slug);
        if (cancelled) return;
        setCategory(cat);
        setSelectedSubId(null);
        setMinPrice("");
        setMaxPrice("");
        setMinRating(0);
        setSortBy("newest");

        const parentResult = await catalogApi.getProducts({ categoryId: cat.id, pageSize: 100 });
        let allItems = [...parentResult.items];
        if (cat.children && cat.children.length > 0) {
          const childResults = await Promise.all(
            cat.children.map((c) =>
              catalogApi.getProducts({ categoryId: c.id, pageSize: 100 }).catch(() => ({ items: [] as ProductListItem[] }))
            )
          );
          const seen = new Set(allItems.map((p) => p.id));
          for (const r of childResults) {
            for (const item of r.items) {
              if (!seen.has(item.id)) {
                seen.add(item.id);
                allItems.push(item);
              }
            }
          }
        }
        if (!cancelled) setAllProducts(allItems);
      } catch {
        if (!cancelled) {
          setCategory(null);
          setAllProducts([]);
          setNotFound(true);
        }
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const filtered = useMemo(() => {
    let result = allProducts;
    if (selectedSubId) result = result.filter((p) => p.category?.id === selectedSubId);
    if (minPrice) {
      const v = Number(minPrice);
      if (!Number.isNaN(v)) result = result.filter((p) => p.minPrice >= v);
    }
    if (maxPrice) {
      const v = Number(maxPrice);
      if (!Number.isNaN(v)) result = result.filter((p) => p.maxPrice <= v);
    }
    if (minRating > 0) result = result.filter((p) => (p.rating || 0) >= minRating);

    const sorted = [...result];
    switch (sortBy) {
      case "price_asc":
        sorted.sort((a, b) => a.minPrice - b.minPrice);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.minPrice - a.minPrice);
        break;
      case "rating":
        sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.reviewCount - a.reviewCount);
        break;
      default:
        break;
    }
    return sorted;
  }, [allProducts, selectedSubId, minPrice, maxPrice, minRating, sortBy]);

  const clearAll = () => {
    setSelectedSubId(null);
    setMinPrice("");
    setMaxPrice("");
    setMinRating(0);
  };

  const activeChips = [
    ...(selectedSubId
      ? [{
          key: "sub",
          label: `Danh mục: ${subCategories.find((s) => s.id === selectedSubId)?.name || "đã chọn"}`,
          onClear: () => setSelectedSubId(null),
        }]
      : []),
    ...(minPrice || maxPrice
      ? [{
          key: "price",
          label: `Giá: ${minPrice ? formatPrice(Number(minPrice)) : "0 ₫"} – ${maxPrice ? formatPrice(Number(maxPrice)) : "Không giới hạn"}`,
          onClear: () => {
            setMinPrice("");
            setMaxPrice("");
          },
        }]
      : []),
    ...(minRating
      ? [{ key: "rating", label: `Từ ${minRating} sao`, onClear: () => setMinRating(0) }]
      : []),
  ];

  const filterSections = (
    <>
      {subCategories.length > 0 && (
        <FilterSection title="Danh mục">
          <div className="-mx-1">
            <FilterOption active={!selectedSubId} onClick={() => setSelectedSubId(null)}>
              Tất cả
            </FilterOption>
            {subCategories.map((sub) => (
              <FilterOption key={sub.id} active={selectedSubId === sub.id} onClick={() => setSelectedSubId(sub.id)}>
                {sub.name}
              </FilterOption>
            ))}
          </div>
        </FilterSection>
      )}
      <FilterSection title="Khoảng giá">
        <PriceRangeFilter
          from={minPrice || undefined}
          to={maxPrice || undefined}
          onSelect={(from, to) => {
            setMinPrice(from || "");
            setMaxPrice(to || "");
          }}
        />
      </FilterSection>
      <FilterSection title="Đánh giá">
        <RatingFilter selected={minRating || undefined} onSelect={(r) => setMinRating(r ?? 0)} />
      </FilterSection>
    </>
  );

  if (loading) {
    return (
      <div className="container-shop py-4">
        <Skeleton className="mb-3 h-4 w-56" />
        <div className="rounded bg-white p-4 shadow-card">
          <Skeleton className="mb-2 h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="mt-3">
          <ProductGridSkeleton count={10} />
        </div>
      </div>
    );
  }

  if (notFound || !category) {
    return (
      <div className="container-shop py-4">
        <div className="flex flex-col items-center justify-center rounded bg-white px-4 py-16 text-center shadow-card">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-100 text-ink-muted">
            <Icon name="tag" className="h-7 w-7" />
          </span>
          <h1 className="text-base font-semibold text-ink-primary">Không tìm thấy danh mục</h1>
          <p className="mt-1 text-sm text-ink-secondary">Danh mục không tồn tại hoặc đã được thay đổi.</p>
          <Link
            href="/products"
            className="mt-5 inline-flex h-9 items-center rounded-sm bg-primary px-5 text-sm font-medium text-white transition-colors hover:bg-primary-600"
          >
            Xem tất cả sản phẩm
          </Link>
        </div>
      </div>
    );
  }

  const iconName = categoryIconName(category.slug);

  return (
    <div className="container-shop py-4">
      <nav className="mb-2.5 flex items-center gap-1.5 text-xs text-ink-secondary" aria-label="Breadcrumb">
        <Link href="/" className="transition-colors hover:text-primary">
          Trang chủ
        </Link>
        <Icon name="chevron-right" className="h-3 w-3 text-ink-muted" />
        <span className="text-ink-primary">{category.name}</span>
      </nav>

      {/* Category header */}
      <section className="rounded bg-white px-4 py-4 shadow-card">
        <div className="flex items-start gap-3.5">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${categoryToneClass(iconName)}`}>
            <Icon name={iconName} className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-ink-primary md:text-2xl">{category.name}</h1>
            {category.description && (
              <p className="mt-0.5 text-[13px] text-ink-secondary">{category.description}</p>
            )}
            <p className="mt-1 text-xs text-ink-muted">
              {formatNumber(filtered.length)} sản phẩm
              {category.children && category.children.length > 0 && ` · ${category.children.length} danh mục con`}
            </p>
          </div>
          <div className="ml-auto">
            <FilterToggleButton onClick={() => setMobileFilterOpen(true)} />
          </div>
        </div>

        {subCategories.length > 0 && (
          <div className="no-scrollbar mt-3.5 flex gap-1.5 overflow-x-auto border-t border-surface-100 pt-3.5">
            <button
              type="button"
              onClick={() => setSelectedSubId(null)}
              className={`h-8 shrink-0 rounded-sm border px-3 text-[13px] font-medium transition-colors ${
                !selectedSubId
                  ? "border-primary bg-primary-50 text-primary"
                  : "border-surface-300 text-ink-primary hover:border-primary hover:text-primary"
              }`}
            >
              Tất cả
            </button>
            {subCategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubId(sub.id)}
                className={`h-8 shrink-0 rounded-sm border px-3 text-[13px] transition-colors ${
                  selectedSubId === sub.id
                    ? "border-primary bg-primary-50 font-medium text-primary"
                    : "border-surface-300 text-ink-primary hover:border-primary hover:text-primary"
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="mt-3 flex items-start gap-3">
        <FilterSidebar>{filterSections}</FilterSidebar>

        <MobileFilterSheet open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}>
          {filterSections}
        </MobileFilterSheet>

        <div className="min-w-0 flex-1">
          <ActiveFilters chips={activeChips} onClearAll={clearAll} />

          <SortBar
            options={SORT_OPTIONS}
            value={sortBy}
            onChange={setSortBy}
            summary={`${formatNumber(filtered.length)} sản phẩm`}
          />

          <ProductGrid
            products={filtered}
            emptyTitle="Chưa có sản phẩm trong danh mục này"
            emptyHint={
              activeChips.length > 0
                ? "Hãy thử bỏ bớt bộ lọc để xem thêm sản phẩm."
                : "Danh mục đang được cập nhật sản phẩm mới."
            }
            emptyAction={
              activeChips.length > 0
                ? { label: "Xóa bộ lọc", href: `/categories/${category.slug}` }
                : { label: "Xem tất cả sản phẩm", href: "/products" }
            }
          />
        </div>
      </div>
    </div>
  );
}
