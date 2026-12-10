"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { catalogApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { SEGMENTS, visibleSegmentKeys, getSegment } from "@/lib/segments";
import { formatPrice } from "@/lib/utils";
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
import type { Category, Brand, ProductListItem, PaginatedResponse, PriceSegment } from "@/types";

const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá thấp → cao" },
  { value: "price_desc", label: "Giá cao → thấp" },
  { value: "rating", label: "Đánh giá cao nhất" },
];

export default function SegmentPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8" />}>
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
      if (!Object.prototype.hasOwnProperty.call(updates, "page")) p.set("page", "1");
      router.push(`/segments/${segmentKey}?${p.toString()}`);
    },
    [router, searchParams, segmentKey]
  );

  useEffect(() => {
    if (!theme) return;
    const segKey = theme.key;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const prods = await catalogApi.getProducts({ page, categoryId, brandId, segment: segKey, sortBy });
        if (!cancelled) setProducts(prods);
      } catch (err) {
        console.error("Failed to load segment products:", err);
      }
      try {
        const [cats, brds] = await Promise.all([
          catalogApi.getCategories(),
          catalogApi.getBrands(),
        ]);
        if (!cancelled) {
          setCategories(cats);
          setBrands(brds);
        }
      } catch (err) {
        console.error("Failed to load filters:", err);
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [theme, page, categoryId, brandId, sortBy]);

  if (!theme) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-text-primary mb-2">Không tìm thấy khu vực</h1>
        <p className="text-text-secondary mb-6">Khu vực mua sắm không hợp lệ.</p>
        <Link href="/">
          <Button>Về trang chủ</Button>
        </Link>
      </div>
    );
  }

  const isLuxury = theme.key === "cao-cap";

  if (isLuxury && !isPlatinum) {
    return (
      <div className="bg-black min-h-[60vh] text-white flex flex-col items-center justify-center text-center px-4 py-16">
        <span className="text-5xl mb-6">💎</span>
        <h1 className="text-2xl md:text-3xl font-bold tracking-[0.2em] uppercase">Cao cấp</h1>
        <span className="w-10 h-px bg-red-600 my-6" />
        <p className="text-sm text-white/60 max-w-md">
          Khu vực cao cấp dành riêng cho thành viên <span className="text-white font-semibold">Platinum</span>.
        </p>
        <Link href="/profile" className="mt-8">
          <button className="px-6 py-3 text-sm uppercase tracking-widest text-white border border-white/20 hover:border-red-600 hover:text-red-500 transition-colors">
            Nâng cấp hạng thành viên
          </button>
        </Link>
      </div>
    );
  }

  if (isLuxury) {
    return (
      <LuxuryView
        products={products}
        loading={loading}
        sortBy={sortBy}
        page={page}
        theme={theme}
        onSort={(v) => updateParams({ sortBy: v })}
        onPage={(p) => updateParams({ page: String(p) })}
      />
    );
  }

  const filterSections = (
    <>
      <FilterSection title="Khu vực mua sắm">
        <div className="flex flex-col gap-2">
          {segmentKeys.map((key) => {
            const s = SEGMENTS[key];
            const active = key === theme.key;
            return (
              <Link
                key={key}
                href={`/segments/${key}`}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors ${
                  active ? `${s.accentBg} ${s.border} font-semibold` : "border-transparent hover:bg-surface-100 text-text-secondary"
                }`}
              >
                <span>{s.icon}</span>
                <span className={active ? s.accentText : ""}>{s.label}</span>
                <span className="text-xs text-text-secondary ml-auto">{s.priceLabel}</span>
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
    <div>
      {/* Segment hero */}
      <section className={`bg-gradient-to-br ${theme.gradient} text-white`}>
        <div className="max-w-7xl mx-auto px-4 py-10 md:py-14">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-4xl">{theme.icon}</span>
                <h1 className="text-3xl md:text-4xl font-bold">{theme.label}</h1>
              </div>
              <p className="text-white/90 text-base">{theme.slogan} · {theme.priceLabel}</p>
              <p className="text-white/70 text-sm mt-1">{theme.description}</p>
            </div>
            <div className="flex gap-2">
              {segmentKeys.map((key) => {
                const s = SEGMENTS[key];
                const active = key === theme.key;
                return (
                  <Link
                    key={key}
                    href={`/segments/${key}`}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      active
                        ? "bg-white text-gray-900 shadow"
                        : "bg-white/15 text-white hover:bg-white/25"
                    }`}
                  >
                    {s.icon} {s.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-8">
          <FilterSidebar>{filterSections}</FilterSidebar>

          <MobileFilterSheet open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}>
            {filterSections}
          </MobileFilterSheet>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-text-secondary">
                {products ? `${products.total} sản phẩm ${theme.label}` : "Đang tải..."}
              </p>
              <div className="flex items-center gap-2">
                <FilterToggleButton onClick={() => setMobileFilterOpen(true)} />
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
                        p === page ? "bg-primary text-white" : "text-text-secondary hover:bg-surface-100"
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
    </div>
  );
}

function LuxuryView({
  products,
  loading,
  sortBy,
  page,
  theme,
  onSort,
  onPage,
}: {
  products: PaginatedResponse<ProductListItem> | null;
  loading: boolean;
  sortBy: string;
  page: number;
  theme: (typeof SEGMENTS)["cao-cap"];
  onSort: (v: string) => void;
  onPage: (p: number) => void;
}) {
  const items = products?.items ?? [];

  return (
    <div className="bg-black text-white min-h-screen">
      <section className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-16 md:py-24 text-center">
          <span className="inline-block w-10 h-px bg-red-600 mb-6" />
          <h1 className="text-4xl md:text-6xl font-bold tracking-[0.25em] uppercase">{theme.label}</h1>
          <p className="mt-4 text-xs md:text-sm text-white/50 tracking-[0.3em] uppercase">{theme.slogan}</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <p className="text-xs text-white/40 uppercase tracking-widest">
            {products ? `${products.total} items` : "Loading"}
          </p>
          <select
            value={sortBy}
            onChange={(e) => onSort(e.target.value)}
            className="bg-zinc-950 text-white text-xs uppercase tracking-widest border border-white/15 rounded-sm px-3 py-2 focus:outline-none focus:border-red-600"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square bg-zinc-900 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="text-center text-sm text-white/40 py-20">No products</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {items.map((p) => (
              <Link key={p.id} href={`/products/${p.id}`} className="group">
                <div className="border border-white/10 bg-zinc-950 hover:border-red-600 transition-colors">
                  <div className="aspect-square overflow-hidden bg-zinc-900">
                    <img
                      src={p.thumbnailUrl || "/placeholder.svg"}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm text-white line-clamp-1">{p.name}</h3>
                    <p className="mt-2 text-base font-semibold text-red-500">{formatPrice(p.minPrice)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {products && products.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-12">
            <button
              onClick={() => onPage(page - 1)}
              disabled={page <= 1}
              className="w-9 h-9 text-sm border border-white/15 hover:border-red-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              ‹
            </button>
            {Array.from({ length: Math.min(products.totalPages, 5) }).map((_, i) => {
              const p = i + 1;
              return (
                <button
                  key={p}
                  onClick={() => onPage(p)}
                  className={`w-9 h-9 text-sm border transition-colors ${
                    p === page ? "border-red-600 text-red-500" : "border-white/15 hover:border-white/40"
                  }`}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={() => onPage(page + 1)}
              disabled={page >= products.totalPages}
              className="w-9 h-9 text-sm border border-white/15 hover:border-red-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              ›
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
