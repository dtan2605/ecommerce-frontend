"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { searchApi, catalogApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/utils";
import { SearchBar } from "@/components/search/SearchBar";
import { SEGMENTS, visibleSegmentKeys, getSegment, isPriceSegment } from "@/lib/segments";
import { SegmentBadge } from "@/components/product/SegmentBadge";
import {
  FilterSidebar,
  FilterSection,
  CategoryTree,
  BrandList,
  PriceRangeFilter,
  RatingFilter,
  ActiveFilters,
  MobileFilterSheet,
  FilterToggleButton,
} from "@/components/filters/FilterSidebar";
import type { SearchResult, SearchHit, Category, Brand, PriceSegment } from "@/types";

const SORT_OPTIONS = [
  { value: "-relevance", label: "Phù hợp nhất" },
  { value: "-createdAt", label: "Mới nhất" },
  { value: "-price", label: "Giá cao → thấp" },
  { value: "+price", label: "Giá thấp → cao" },
  { value: "-rating", label: "Đánh giá cao" },
  { value: "-soldCount", label: "Bán chạy" },
];

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8" />}>
      <SearchContent />
    </Suspense>
  );
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const q = searchParams.get("q") || "";
  const page = Number(searchParams.get("page")) || 1;
  const categoryId = searchParams.get("categoryId") || undefined;
  const brandId = searchParams.get("brandId") || undefined;
  const rawSegment = searchParams.get("segment");
  const segment: PriceSegment | undefined = isPriceSegment(rawSegment) ? rawSegment : undefined;
  const priceFrom = searchParams.get("priceFrom") ? Number(searchParams.get("priceFrom")) : undefined;
  const priceTo = searchParams.get("priceTo") ? Number(searchParams.get("priceTo")) : undefined;
  const rating = searchParams.get("rating") ? Number(searchParams.get("rating")) : undefined;
  const sort = searchParams.get("sort") || "-relevance";

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined && value !== "") params.set(key, value);
        else params.delete(key);
      });
      if (updates.page === undefined && !Object.prototype.hasOwnProperty.call(updates, "page")) {
        params.set("page", "1");
      }
      router.push(`/search?${params.toString()}`);
    },
    [router, searchParams]
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await searchApi.search({
          q: q || undefined,
          categoryId,
          brandId,
          segment,
          priceFrom,
          priceTo,
          rating,
          sort,
          page,
          pageSize: 20,
        });
        if (!cancelled) setResult(res);
      } catch (err) {
        console.error("Search failed:", err);
      }
      try {
        const cats = await catalogApi.getCategories();
        if (!cancelled) setCategories(cats);
      } catch {}
      try {
        const brds = await catalogApi.getBrands();
        if (!cancelled) setBrands(brds);
      } catch {}
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [q, page, categoryId, brandId, segment, priceFrom, priceTo, rating, sort]);

  const facets = result?.meta?.facets;
  const products: SearchHit[] = result?.data || [];
  const meta = result?.meta;

  const facetCategories: Category[] =
    facets && facets.categories.length > 0
      ? facets.categories.map((c) => ({ id: c.key, name: c.label || c.key, slug: c.key, productCount: c.count }))
      : categories;
  const facetBrands: Brand[] =
    facets && facets.brands.length > 0
      ? facets.brands.map((b) => ({ id: b.key, name: b.label || b.key, slug: b.key, productCount: b.count }))
      : brands;

  const filterSections = (
    <>
      <FilterSection title="Khu vực mua sắm">
        <div className="flex flex-col gap-1">
          {visibleSegmentKeys(user?.tier === "Platinum").map((key) => {
            const s = SEGMENTS[key];
            const active = segment === key;
            const count = facets?.segments?.find((f) => f.key === key)?.count;
            return (
              <button
                key={key}
                onClick={() => updateParams({ segment: active ? undefined : key })}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors text-left ${
                  active
                    ? `${s.accentBg} ${s.border} font-semibold ${s.accentText}`
                    : "border-transparent hover:bg-surface-100 text-text-secondary"
                }`}
              >
                <span>{s.icon}</span>
                <span>{s.label}</span>
                {count !== undefined && <span className="text-xs text-text-secondary ml-auto">{count}</span>}
              </button>
            );
          })}
        </div>
      </FilterSection>
      <FilterSection title="Danh mục">
        <CategoryTree
          categories={facetCategories}
          selectedId={categoryId}
          onSelect={(id) => updateParams({ categoryId: id })}
        />
      </FilterSection>
      <FilterSection title="Thương hiệu">
        <BrandList brands={facetBrands} selectedId={brandId} onSelect={(id) => updateParams({ brandId: id })} />
      </FilterSection>
      <FilterSection title="Khoảng giá">
        <PriceRangeFilter
          ranges={facets?.priceRanges}
          from={priceFrom !== undefined ? String(priceFrom) : undefined}
          to={priceTo !== undefined ? String(priceTo) : undefined}
          onSelect={(from, to) => updateParams({ priceFrom: from, priceTo: to })}
        />
      </FilterSection>
      <FilterSection title="Đánh giá">
        <RatingFilter ratings={facets?.ratings} selected={rating} onSelect={(r) => updateParams({ rating: r !== undefined ? String(r) : undefined })} />
      </FilterSection>
      <ActiveFilters
        chips={[
          ...(categoryId ? [{ key: "categoryId", label: "Danh mục đã chọn" }] : []),
          ...(brandId ? [{ key: "brandId", label: "Thương hiệu đã chọn" }] : []),
          ...(segment ? [{ key: "segment", label: `Khu vực: ${getSegment(segment)?.label ?? segment}` }] : []),
          ...(priceFrom || priceTo ? [{ key: "price", label: `Giá: ${priceFrom ? formatPrice(priceFrom) : "0"} - ${priceTo ? formatPrice(priceTo) : "∞"}` }] : []),
          ...(rating ? [{ key: "rating", label: `★ ${rating}+` }] : []),
        ]}
        onClearAll={() => updateParams({ categoryId: undefined, brandId: undefined, segment: undefined, priceFrom: undefined, priceTo: undefined, rating: undefined })}
      />
    </>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Search + Filters bar */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <SearchBar initialValue={q} placeholder="Tìm kiếm sản phẩm..." />
        </div>
        <FilterToggleButton onClick={() => setMobileFilterOpen(true)} />
      </div>
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-text-primary">
          {q ? `Kết quả tìm kiếm cho "${q}"` : "Tất cả sản phẩm"}
        </h1>
        {meta && (
          <p className="text-sm text-text-secondary mt-1">
            {meta.totalCount} sản phẩm tìm thấy
          </p>
        )}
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
              {meta ? `${meta.totalCount} sản phẩm` : loading ? "Đang tải..." : "0 sản phẩm"}
            </p>
            <select
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Results */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square bg-surface-100 rounded-lg mb-3" />
                  <div className="h-4 bg-surface-100 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-surface-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <ProductGrid products={products.map((h) => ({
              id: h.productId,
              name: h.name,
              slug: h.slug || "",
              thumbnailUrl: h.thumbnailUrl,
              minPrice: h.minPrice,
              maxPrice: h.maxPrice,
              priceSegment: h.priceSegment,
              rating: h.rating,
              reviewCount: h.reviewCount,
            }))} />
          ) : (
            <div className="text-center py-16">
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="text-lg font-medium text-text-primary mb-2">Không tìm thấy sản phẩm</h3>
              <p className="text-sm text-text-secondary">
                {q ? `Thử thay đổi từ khóa "${q}" hoặc bộ lọc` : "Thử thay đổi bộ lọc"}
              </p>
            </div>
          )}

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => updateParams({ page: String(page - 1) })}
              >
                Trước
              </Button>
              {Array.from({ length: Math.min(meta.totalPages, 5) }).map((_, i) => {
                let p: number;
                if (meta.totalPages <= 5) {
                  p = i + 1;
                } else if (page <= 3) {
                  p = i + 1;
                } else if (page >= meta.totalPages - 2) {
                  p = meta.totalPages - 4 + i;
                } else {
                  p = page - 2 + i;
                }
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
                disabled={page >= meta.totalPages}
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
