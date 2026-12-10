"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { catalogApi } from "@/lib/api";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Button } from "@/components/ui/Button";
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

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8" />}>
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

  // Redirect to /search if there's a search query (use Elasticsearch)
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
      if (updates.page === undefined && !Object.prototype.hasOwnProperty.call(updates, "page")) params.set("page", "1");
      router.push(`/products?${params.toString()}`);
    },
    [router, searchParams]
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const prods = await catalogApi.getProducts({
          page,
          categoryId,
          brandId,
          sortBy,
        });
        if (!cancelled) setProducts(prods);
      } catch (err) {
        console.error("Failed to load products:", err);
      }
      try {
        const cats = await catalogApi.getCategories();
        if (!cancelled) setCategories(cats);
      } catch (err) {
        console.error("Failed to load categories:", err);
      }
      try {
        const brds = await catalogApi.getBrands();
        if (!cancelled) setBrands(brds);
      } catch (err) {
        console.error("Failed to load brands:", err);
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [page, categoryId, brandId, sortBy, search]);

  const filterSections = (
    <>
      <FilterSection title="Danh mục">
        <CategoryTree categories={categories} selectedId={categoryId} onSelect={(id) => updateParams({ categoryId: id })} />
      </FilterSection>
      <FilterSection title="Thương hiệu">
        <BrandList brands={brands} selectedId={brandId} onSelect={(id) => updateParams({ brandId: id })} />
      </FilterSection>
      <ActiveFilters
        chips={[
          ...(categoryId ? [{ key: "categoryId", label: "Danh mục đã chọn" }] : []),
          ...(brandId ? [{ key: "brandId", label: "Thương hiệu đã chọn" }] : []),
        ]}
        onClearAll={() => updateParams({ categoryId: undefined, brandId: undefined })}
      />
    </>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">
          Tất cả sản phẩm
        </h1>
        <FilterToggleButton onClick={() => setMobileFilterOpen(true)} />
      </div>

      <div className="flex gap-8">
        <FilterSidebar>{filterSections}</FilterSidebar>

        <MobileFilterSheet open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}>
          {filterSections}
        </MobileFilterSheet>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Sort bar */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-text-secondary">
              {products ? `${products.total} sản phẩm` : "Đang tải..."}
            </p>
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => updateParams({ sortBy: e.target.value })}
                className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <ProductGrid products={products?.items} loading={loading} />

          {/* Pagination */}
          {products && products.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => updateParams({ page: String(page - 1) })}
              >
                Trước
              </Button>
              {Array.from({ length: Math.min(products.totalPages, 5) }).map((_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    onClick={() => updateParams({ page: String(p) })}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                      p === page
                        ? "bg-primary text-white"
                        : "text-text-secondary hover:bg-surface-100"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <Button
                variant="outline"
                size="sm"
                disabled={page >= products.totalPages}
                onClick={() => updateParams({ page: String(page + 1) })}
              >
                Sau
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
