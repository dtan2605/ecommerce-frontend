"use client";

import { useState, useEffect, useCallback, Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { catalogApi } from "@/lib/api";
import { ProductGrid } from "@/components/product/ProductGrid";
import { SortBar } from "@/components/product/SortBar";
import { Pagination } from "@/components/ui/Pagination";
import { Icon } from "@/components/ui/Icon";
import {
  ActiveFilters,
  FilterSidebar,
  FilterSection,
  CategoryTree,
  BrandList,
  MobileFilterSheet,
  FilterToggleButton,
} from "@/components/filters/FilterSidebar";
import { formatNumber } from "@/lib/utils";
import type { Category, Brand, ProductListItem, PaginatedResponse } from "@/types";

const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá thấp → cao" },
  { value: "price_desc", label: "Giá cao → thấp" },
  { value: "rating", label: "Đánh giá cao" },
];

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="container-shop py-8" />}>
      <ProductsContent />
    </Suspense>
  );
}

function ProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<PaginatedResponse<ProductListItem> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const page = Number(searchParams.get("page")) || 1;
  const categoryId = searchParams.get("categoryId") || undefined;
  const brandId = searchParams.get("brandId") || undefined;
  const sortBy = searchParams.get("sortBy") || "newest";
  const search = searchParams.get("search");

  // Text search is handled by the search page (Elasticsearch + fallback).
  useEffect(() => {
    if (search) {
      router.replace(`/search?q=${encodeURIComponent(search)}`);
    }
  }, [search, router]);

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value) params.set(key, value);
        else params.delete(key);
      });
      if (!Object.prototype.hasOwnProperty.call(updates, "page")) params.delete("page");
      const qs = params.toString();
      router.push(qs ? `/products?${qs}` : "/products");
    },
    [router, searchParams]
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const prods = await catalogApi.getProducts({ page, pageSize: 20, categoryId, brandId, sortBy });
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
        // keep previous filter lists
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [page, categoryId, brandId, sortBy]);

  const categoryName = useMemo(() => {
    if (!categoryId) return undefined;
    for (const cat of categories) {
      if (cat.id === categoryId) return cat.name;
      const child = cat.children?.find((c) => c.id === categoryId);
      if (child) return child.name;
    }
    return undefined;
  }, [categoryId, categories]);

  const brandName = useMemo(
    () => (brandId ? brands.find((b) => b.id === brandId)?.name : undefined),
    [brandId, brands]
  );

  const activeChips = [
    ...(categoryId
      ? [{ key: "categoryId", label: categoryName ? `Danh mục: ${categoryName}` : "Danh mục đã chọn", onClear: () => updateParams({ categoryId: undefined }) }]
      : []),
    ...(brandId
      ? [{ key: "brandId", label: brandName ? `Thương hiệu: ${brandName}` : "Thương hiệu đã chọn", onClear: () => updateParams({ brandId: undefined }) }]
      : []),
  ];

  const filterSections = (
    <>
      <FilterSection title="Danh mục">
        <CategoryTree
          categories={categories}
          selectedId={categoryId}
          onSelect={(id) => updateParams({ categoryId: id })}
        />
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
        <span className="text-ink-primary">Tất cả sản phẩm</span>
      </nav>

      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-2 rounded bg-white px-4 py-3 shadow-card">
        <h1 className="text-sm font-semibold text-ink-primary sm:text-base">Tất cả sản phẩm</h1>
        {products && (
          <span className="text-xs text-ink-secondary sm:text-sm">
            · {formatNumber(products.total)} sản phẩm
          </span>
        )}
        <div className="ml-auto">
          <FilterToggleButton onClick={() => setMobileFilterOpen(true)} />
        </div>
      </div>

      <div className="flex items-start gap-3">
        <FilterSidebar>{filterSections}</FilterSidebar>

        <MobileFilterSheet open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}>
          {filterSections}
        </MobileFilterSheet>

        <div className="min-w-0 flex-1">
          <ActiveFilters
            chips={activeChips}
            onClearAll={() => updateParams({ categoryId: undefined, brandId: undefined })}
          />

          <SortBar
            options={SORT_OPTIONS}
            value={sortBy}
            onChange={(value) => updateParams({ sortBy: value })}
            summary={products ? `${formatNumber(products.total)} sản phẩm` : undefined}
          />

          <ProductGrid
            products={products?.items}
            loading={loading}
            emptyTitle="Chưa có sản phẩm phù hợp"
            emptyHint={
              activeChips.length > 0
                ? "Bỏ bớt bộ lọc để xem toàn bộ sản phẩm của cửa hàng."
                : "Cửa hàng đang cập nhật sản phẩm mới."
            }
            emptyAction={
              activeChips.length > 0
                ? { label: "Xóa bộ lọc", href: "/products" }
                : { label: "Về trang chủ", href: "/" }
            }
          />

          {products && (
            <Pagination
              className="mt-5"
              page={page}
              totalPages={products.totalPages}
              onChange={(next) => updateParams({ page: String(next) })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
