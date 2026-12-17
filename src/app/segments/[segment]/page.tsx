"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { catalogApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { SEGMENTS, visibleSegmentKeys, getSegment } from "@/lib/segments";
import { formatNumber } from "@/lib/utils";
import { ProductGrid } from "@/components/product/ProductGrid";
import { SortBar } from "@/components/product/SortBar";
import { Pagination } from "@/components/ui/Pagination";
import { Icon } from "@/components/ui/Icon";
import {
  FilterSidebar,
  FilterSection,
  CategoryTree,
  BrandList,
  ActiveFilters,
  MobileFilterSheet,
  FilterToggleButton,
} from "@/components/filters/FilterSidebar";
import type { Category, Brand, ProductListItem, PaginatedResponse } from "@/types";

const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá thấp → cao" },
  { value: "price_desc", label: "Giá cao → thấp" },
  { value: "rating", label: "Đánh giá cao nhất" },
];

export default function SegmentPage() {
  return (
    <Suspense fallback={<div className="container-shop py-8" />}>
      <SegmentContent />
    </Suspense>
  );
}

function SegmentContent() {
  const router = useRouter();
  const params = useParams<{ segment: string }>();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [products, setProducts] = useState<PaginatedResponse<ProductListItem> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const segmentKey = Array.isArray(params.segment) ? params.segment[0] : params.segment;
  const theme = getSegment(segmentKey);
  const isPlatinum = user?.tier === "Platinum";
  const segmentKeys = visibleSegmentKeys(isPlatinum);

  const page = Number(searchParams.get("page")) || 1;
  const categoryId = searchParams.get("categoryId") || undefined;
  const brandId = searchParams.get("brandId") || undefined;
  const sortBy = searchParams.get("sortBy") || "newest";

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const p = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value) p.set(key, value);
        else p.delete(key);
      });
      if (!Object.prototype.hasOwnProperty.call(updates, "page")) p.delete("page");
      const qs = p.toString();
      router.push(qs ? `/segments/${segmentKey}?${qs}` : `/segments/${segmentKey}`);
    },
    [router, searchParams, segmentKey]
  );

  useEffect(() => {
    if (!theme) return;
    if (theme.key === "cao-cap" && !isPlatinum) {
      setLoading(false);
      return;
    }
    const segKey = theme.key;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const prods = await catalogApi.getProducts({ page, categoryId, brandId, segment: segKey, sortBy });
        if (!cancelled) setProducts(prods);
      } catch {
        if (!cancelled) setProducts(null);
      }
      try {
        const [cats, brds] = await Promise.all([catalogApi.getCategories(), catalogApi.getBrands()]);
        if (!cancelled) {
          setCategories(cats);
          setBrands(brds);
        }
      } catch {
        // filter lists keep their previous data
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [theme, isPlatinum, page, categoryId, brandId, sortBy]);

  if (!theme) {
    return (
      <div className="container-shop py-4">
        <div className="flex flex-col items-center justify-center rounded bg-white px-4 py-16 text-center shadow-card">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-100 text-ink-muted">
            <Icon name="tag" className="h-7 w-7" />
          </span>
          <h1 className="text-base font-semibold text-ink-primary">Không tìm thấy khu vực</h1>
          <p className="mt-1 text-sm text-ink-secondary">Khu vực mua sắm không hợp lệ.</p>
          <Link
            href="/"
            className="mt-5 inline-flex h-9 items-center rounded-sm bg-primary px-5 text-sm font-medium text-white transition-colors hover:bg-primary-600"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  if (theme.key === "cao-cap" && !isPlatinum) {
    return (
      <div className="container-shop py-4">
        <div className="flex flex-col items-center justify-center rounded bg-white px-4 py-16 text-center shadow-card">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-900 text-amber-300">
            <Icon name="shield" className="h-8 w-8" />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            Khu vực {theme.label}
          </span>
          <h1 className="mt-1.5 text-xl font-bold text-ink-primary">Dành riêng cho thành viên Platinum</h1>
          <p className="mt-2 max-w-md text-sm text-ink-secondary">
            Khu vực cao cấp tuyển chọn hàng hiệu và dịch vụ cao cấp. Nâng cấp hạng thành viên Platinum để mở khóa
            toàn bộ bộ sưu tập.
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-sm bg-zinc-100 px-2.5 py-1 text-xs font-medium text-ink-primary">
            <Icon name="tag" className="h-3.5 w-3.5" />
            {theme.priceLabel}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              href="/profile"
              className="inline-flex h-9 items-center rounded-sm bg-primary px-5 text-sm font-medium text-white transition-colors hover:bg-primary-600"
            >
              Nâng cấp hạng thành viên
            </Link>
            <Link
              href="/products"
              className="inline-flex h-9 items-center rounded-sm border border-surface-300 px-5 text-sm font-medium text-ink-primary transition-colors hover:border-primary hover:text-primary"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeChips = [
    ...(categoryId
      ? [{ key: "categoryId", label: "Danh mục đã chọn", onClear: () => updateParams({ categoryId: undefined }) }]
      : []),
    ...(brandId
      ? [{ key: "brandId", label: "Thương hiệu đã chọn", onClear: () => updateParams({ brandId: undefined }) }]
      : []),
  ];

  const filterSections = (
    <>
      <FilterSection title="Khu vực mua sắm">
        <div className="-mx-1">
          {segmentKeys.map((key) => {
            const s = SEGMENTS[key];
            const active = key === theme.key;
            return (
              <Link
                key={key}
                href={`/segments/${key}`}
                className={`flex items-center gap-2 rounded-sm px-1 py-1.5 text-[13px] transition-colors ${
                  active ? "font-medium text-primary" : "text-ink-primary hover:text-primary"
                }`}
              >
                <Icon name={s.iconName} className="h-4 w-4 shrink-0" />
                <span className="truncate">{s.label}</span>
                <span className="ml-auto shrink-0 pl-1 text-[11px] text-ink-muted">{s.priceLabel}</span>
              </Link>
            );
          })}
        </div>
      </FilterSection>
      <FilterSection title="Danh mục">
        <CategoryTree categories={categories} selectedId={categoryId} onSelect={(id) => updateParams({ categoryId: id })} />
      </FilterSection>
      <FilterSection title="Thương hiệu">
        <BrandList brands={brands} selectedId={brandId} onSelect={(id) => updateParams({ brandId: id })} />
      </FilterSection>
    </>
  );

  return (
    <div className="container-shop py-4">
      <nav className="mb-2.5 flex items-center gap-1.5 text-xs text-ink-secondary" aria-label="Breadcrumb">
        <Link href="/" className="transition-colors hover:text-primary">
          Trang chủ
        </Link>
        <Icon name="chevron-right" className="h-3 w-3 text-ink-muted" />
        <span className="text-ink-primary">Khu vực mua sắm</span>
        <Icon name="chevron-right" className="h-3 w-3 text-ink-muted" />
        <span className="text-ink-primary">{theme.label}</span>
      </nav>

      {/* Segment hero */}
      <section className={`rounded border ${theme.border} ${theme.surface} px-5 py-5`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3.5">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white shadow-card ${theme.accentText}`}>
              <Icon name={theme.iconName} className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-ink-primary md:text-2xl">{theme.label}</h1>
                <span className={`rounded-sm px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}>
                  {theme.priceLabel}
                </span>
              </div>
              <p className={`mt-0.5 text-sm font-medium ${theme.accentText}`}>{theme.slogan}</p>
              <p className="mt-0.5 text-[13px] text-ink-secondary">{theme.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {segmentKeys.map((key) => {
              const s = SEGMENTS[key];
              const active = key === theme.key;
              return (
                <Link
                  key={key}
                  href={`/segments/${key}`}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-3 text-[13px] font-medium transition-colors ${
                    active
                      ? "border-transparent bg-primary text-white"
                      : "border-surface-300 bg-white text-ink-primary hover:border-primary hover:text-primary"
                  }`}
                >
                  <Icon name={s.iconName} className="h-3.5 w-3.5" />
                  {s.label}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mt-3 flex items-start gap-3">
        <FilterSidebar>{filterSections}</FilterSidebar>

        <MobileFilterSheet open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}>
          {filterSections}
        </MobileFilterSheet>

        <div className="min-w-0 flex-1">
          <ActiveFilters
            chips={activeChips}
            onClearAll={() => updateParams({ categoryId: undefined, brandId: undefined })}
          />

          <div className="mb-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <SortBar
                options={SORT_OPTIONS}
                value={sortBy}
                onChange={(value) => updateParams({ sortBy: value })}
                summary={products ? `${formatNumber(products.total)} sản phẩm ${theme.label}` : undefined}
              />
            </div>
            <FilterToggleButton onClick={() => setMobileFilterOpen(true)} />
          </div>

          <ProductGrid
            products={products?.items}
            loading={loading}
            emptyTitle={`Chưa có sản phẩm trong khu vực ${theme.label}`}
            emptyHint={
              activeChips.length > 0
                ? "Hãy thử bỏ bớt bộ lọc để xem thêm sản phẩm."
                : "Các sản phẩm thuộc khoảng giá này sẽ sớm được cập nhật."
            }
            emptyAction={
              activeChips.length > 0
                ? { label: "Xóa bộ lọc", href: `/segments/${theme.key}` }
                : { label: "Xem tất cả sản phẩm", href: "/products" }
            }
          />

          {products && products.totalPages > 1 && (
            <Pagination
              className="mt-5"
              page={page}
              totalPages={products.totalPages}
              onChange={(p) => updateParams({ page: String(p) })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
