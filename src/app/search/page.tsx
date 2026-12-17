"use client";

import { useState, useEffect, useCallback, Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { searchApi, catalogApi } from "@/lib/api";
import { fallbackSearch } from "@/lib/catalog-search";
import { useAuth } from "@/lib/auth-context";
import { ProductGrid } from "@/components/product/ProductGrid";
import { SortBar } from "@/components/product/SortBar";
import { Pagination } from "@/components/ui/Pagination";
import { Icon } from "@/components/ui/Icon";
import { ActiveFilters, FilterSidebar, FilterSection, CategoryTree, BrandList, PriceRangeFilter, RatingFilter, FilterOption, FilterCount, MobileFilterSheet, FilterToggleButton } from "@/components/filters/FilterSidebar";
import { SEGMENTS, visibleSegmentKeys, getSegment, isPriceSegment } from "@/lib/segments";
import { formatNumber, formatPrice } from "@/lib/utils";
import type { SearchResult, Category, Brand, PriceSegment, ProductListItem } from "@/types";

const SORT_OPTIONS = [
  { value: "-relevance", label: "Phù hợp nhất" },
  { value: "-createdAt", label: "Mới nhất" },
  { value: "-soldCount", label: "Bán chạy" },
  { value: "-price", label: "Giá cao → thấp" },
  { value: "+price", label: "Giá thấp → cao" },
  { value: "-rating", label: "Đánh giá cao" },
];

/** Flipped once the search API fails, so fallback results stay instant. */
let searchServiceDown = false;

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="container-shop py-8" />}>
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
      if (!Object.prototype.hasOwnProperty.call(updates, "page")) {
        params.delete("page");
      }
      const qs = params.toString();
      router.push(qs ? `/search?${qs}` : "/search");
    },
    [router, searchParams]
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const params = {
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
      };

      let res: SearchResult | null = null;
      if (!searchServiceDown) {
        try {
          res = await searchApi.search(params);
        } catch {
          // Search service/ES is unavailable (500). Remember it for this
          // session so every keystroke doesn't wait on a failing request.
          searchServiceDown = true;
        }
      }
      if (!res) {
        // Fall back to the product catalogue with the same filters so
        // shoppers still get real results.
        try {
          res = await fallbackSearch(params);
        } catch {
          res = null;
        }
      }
      if (!cancelled) setResult(res);

      try {
        const [cats, brds] = await Promise.all([catalogApi.getCategories(), catalogApi.getBrands()]);
        if (!cancelled) {
          setCategories(cats);
          setBrands(brds);
        }
      } catch {
        // filters stay with facet data only
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [q, page, categoryId, brandId, segment, priceFrom, priceTo, rating, sort]);

  const facets = result?.meta?.facets;
  const meta = result?.meta;

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    facets?.categories?.forEach((c) => map.set(String(c.key), c.count));
    return map;
  }, [facets]);

  const brandCounts = useMemo(() => {
    const map = new Map<string, number>();
    facets?.brands?.forEach((b) => map.set(String(b.key), b.count));
    return map;
  }, [facets]);

  const segmentCounts = useMemo(() => {
    const map = new Map<string, number>();
    facets?.segments?.forEach((s) => map.set(String(s.key), s.count));
    return map;
  }, [facets]);

  // Prefer facet lists (they only contain categories/brands with matches),
  // but fall back to the full catalogue tree when the search service gives none.
  const facetCategories: Category[] = useMemo(() => {
    if (facets && facets.categories && facets.categories.length > 0) {
      return facets.categories.map((c) => ({
        id: String(c.key),
        name: c.label || String(c.key),
        slug: String(c.key),
        productCount: c.count,
      }));
    }
    return categories;
  }, [facets, categories]);

  const facetBrands: Brand[] = useMemo(() => {
    if (facets && facets.brands && facets.brands.length > 0) {
      return facets.brands.map((b) => ({
        id: String(b.key),
        name: b.label || String(b.key),
        slug: String(b.key),
        productCount: b.count,
      }));
    }
    return brands;
  }, [facets, brands]);

  const products: ProductListItem[] = useMemo(
    () =>
      (result?.data || []).map((h) => ({
        id: h.productId,
        name: h.name,
        slug: h.slug || "",
        thumbnailUrl: h.thumbnailUrl,
        category: h.categorySlug ? ({ slug: h.categorySlug } as Category) : undefined,
        minPrice: h.minPrice,
        maxPrice: h.maxPrice,
        priceSegment: h.priceSegment,
        rating: h.rating,
        reviewCount: h.reviewCount,
        soldCount: h.soldCount,
      })),
    [result]
  );

  const segmentKeys = visibleSegmentKeys(user?.tier === "Platinum").filter((key) =>
    facets && facets.segments && facets.segments.length > 0 ? segmentCounts.has(key) || key === segment : true
  );

  const categoryName = useMemo(() => {
    if (!categoryId) return undefined;
    const match = facetCategories.find((c) => c.id === categoryId);
    if (match) return match.name;
    for (const cat of categories) {
      if (cat.id === categoryId) return cat.name;
      const child = cat.children?.find((c) => c.id === categoryId);
      if (child) return child.name;
    }
    return undefined;
  }, [categoryId, facetCategories, categories]);

  const brandName = useMemo(() => {
    if (!brandId) return undefined;
    return facetBrands.find((b) => b.id === brandId)?.name || brands.find((b) => b.id === brandId)?.name;
  }, [brandId, facetBrands, brands]);

  const activeChips = [
    ...(categoryId ? [{ key: "categoryId", label: categoryName ? `Danh mục: ${categoryName}` : "Danh mục đã chọn", onClear: () => updateParams({ categoryId: undefined }) }] : []),
    ...(brandId ? [{ key: "brandId", label: brandName ? `Thương hiệu: ${brandName}` : "Thương hiệu đã chọn", onClear: () => updateParams({ brandId: undefined }) }] : []),
    ...(segment ? [{ key: "segment", label: `Khu vực: ${getSegment(segment)?.label ?? segment}`, onClear: () => updateParams({ segment: undefined }) }] : []),
    ...(priceFrom !== undefined || priceTo !== undefined
      ? [{
          key: "price",
          label: `Giá: ${priceFrom !== undefined ? formatPrice(priceFrom) : "0 ₫"} – ${priceTo !== undefined ? formatPrice(priceTo) : "Không giới hạn"}`,
          onClear: () => updateParams({ priceFrom: undefined, priceTo: undefined }),
        }]
      : []),
    ...(rating ? [{ key: "rating", label: `Từ ${rating} sao`, onClear: () => updateParams({ rating: undefined }) }] : []),
  ];

  const clearAll = () =>
    updateParams({
      categoryId: undefined,
      brandId: undefined,
      segment: undefined,
      priceFrom: undefined,
      priceTo: undefined,
      rating: undefined,
    });

  const filterSections = (
    <>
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
          from={priceFrom !== undefined && !Number.isNaN(priceFrom) ? String(priceFrom) : undefined}
          to={priceTo !== undefined && !Number.isNaN(priceTo) ? String(priceTo) : undefined}
          onSelect={(from, to) => updateParams({ priceFrom: from, priceTo: to })}
        />
      </FilterSection>
      <FilterSection title="Đánh giá">
        <RatingFilter
          ratings={facets?.ratings}
          selected={rating}
          onSelect={(r) => updateParams({ rating: r !== undefined ? String(r) : undefined })}
        />
      </FilterSection>
      {segmentKeys.length > 0 && (
        <FilterSection title="Khu vực mua sắm">
          <div className="-mx-1">
            {segmentKeys.map((key) => {
              const s = SEGMENTS[key];
              const count = facets?.segments?.length ? segmentCounts.get(key) : undefined;
              return (
                <FilterOption key={key} active={segment === key} onClick={() => updateParams({ segment: segment === key ? undefined : key })}>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name={s.iconName} className="h-3.5 w-3.5" />
                    <span>{s.label}</span>
                    <FilterCount count={count} />
                  </span>
                </FilterOption>
              );
            })}
          </div>
        </FilterSection>
      )}
    </>
  );

  return (
    <div className="container-shop py-4">
      {/* Breadcrumb */}
      <nav className="mb-2.5 flex items-center gap-1.5 text-xs text-ink-secondary" aria-label="Breadcrumb">
        <Link href="/" className="transition-colors hover:text-primary">
          Trang chủ
        </Link>
        <Icon name="chevron-right" className="h-3 w-3 text-ink-muted" />
        <span className="truncate text-ink-primary">
          {q ? `Tìm kiếm “${q}”` : "Tất cả sản phẩm"}
        </span>
      </nav>

      {/* Title bar */}
      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-2 rounded bg-white px-4 py-3 shadow-card">
        <h1 className="text-sm font-semibold text-ink-primary sm:text-base">
          {q ? (
            <>
              Kết quả tìm kiếm cho <span className="text-primary">“{q}”</span>
            </>
          ) : (
            "Tất cả sản phẩm"
          )}
        </h1>
        {meta && (
          <span className="text-xs text-ink-secondary sm:text-sm">
            · {formatNumber(meta.totalCount)} sản phẩm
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
          <ActiveFilters chips={activeChips} onClearAll={clearAll} />

          <SortBar
            options={SORT_OPTIONS}
            value={sort}
            onChange={(value) => updateParams({ sort: value })}
            summary={meta ? `${formatNumber(meta.totalCount)} sản phẩm` : undefined}
          />

          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded bg-white shadow-card">
                  <div className="skeleton aspect-square rounded-none" />
                  <div className="space-y-2 p-2.5">
                    <div className="skeleton h-3.5 w-full" />
                    <div className="skeleton h-3.5 w-2/3" />
                    <div className="skeleton h-4 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <ProductGrid products={products} />
          ) : (
            <div className="flex flex-col items-center justify-center rounded bg-white px-4 py-16 text-center shadow-card">
              <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-100 text-ink-muted">
                <Icon name="search" className="h-7 w-7" />
              </span>
              <h3 className="text-base font-semibold text-ink-primary">Không tìm thấy sản phẩm phù hợp</h3>
              <p className="mt-1 max-w-md text-sm text-ink-secondary">
                {q
                  ? `Không có kết quả cho “${q}” với bộ lọc hiện tại. Hãy thử từ khóa ngắn hơn hoặc bỏ một vài bộ lọc.`
                  : "Hãy thử bỏ bớt bộ lọc để xem thêm sản phẩm."}
              </p>
              {(activeChips.length > 0 || q) && (
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {activeChips.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAll}
                      className="inline-flex h-9 items-center rounded-sm border border-primary px-4 text-sm font-medium text-primary transition-colors hover:bg-primary-50"
                    >
                      Xóa bộ lọc
                    </button>
                  )}
                  <Link
                    href="/products"
                    className="inline-flex h-9 items-center rounded-sm bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-600"
                  >
                    Xem tất cả sản phẩm
                  </Link>
                </div>
              )}
            </div>
          )}

          {meta && (
            <Pagination
              className="mt-5"
              page={meta.page}
              totalPages={meta.totalPages}
              onChange={(next) => updateParams({ page: String(next) })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
