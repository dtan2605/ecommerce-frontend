"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { catalogApi } from "@/lib/api";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Skeleton } from "@/components/ui/Skeleton";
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
import type { Category, ProductListItem } from "@/types";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();

  const [category, setCategory] = useState<Category | null>(null);
  const [allProducts, setAllProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const subCategories = useMemo(() => {
    return category?.children?.filter((c) => c.id !== category.id) || [];
  }, [category]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const cat = await catalogApi.getCategoryBySlug(slug);
        setCategory(cat);
        setSelectedSubId(null);
        setMinPrice("");
        setMaxPrice("");
        setMinRating(0);

        const parentResult = await catalogApi.getProducts({ categoryId: cat.id, pageSize: 50 });
        let allItems = parentResult.items;
        if (cat.children && cat.children.length > 0) {
          const childIds = cat.children.map((c) => c.id);
          const childResults = await Promise.all(
            childIds.map((id) =>
              catalogApi.getProducts({ categoryId: id, pageSize: 50 }).catch(() => ({ items: [] }))
            )
          );
          for (const r of childResults) {
            allItems = allItems.concat(r.items);
          }
        }
        setAllProducts(allItems);
      } catch {
        // handle error
      }
      setLoading(false);
    }
    load();
  }, [slug]);

  const filtered = useMemo(() => {
    let result = allProducts;

    if (selectedSubId) {
      result = result.filter((p) => p.category?.id === selectedSubId);
    }
    if (minPrice) {
      const v = Number(minPrice);
      if (!isNaN(v)) result = result.filter((p) => p.minPrice >= v);
    }
    if (maxPrice) {
      const v = Number(maxPrice);
      if (!isNaN(v)) result = result.filter((p) => p.maxPrice <= v);
    }
    if (minRating > 0) {
      result = result.filter((p) => p.rating >= minRating);
    }
    return result;
  }, [allProducts, selectedSubId, minPrice, maxPrice, minRating]);

  const filterSections = (
    <>
      {subCategories.length > 0 && (
        <FilterSection title="Danh mục">
          <div className="space-y-0.5">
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
      <ActiveFilters
        chips={[
          ...(selectedSubId ? [{ key: "sub", label: "Danh mục đã chọn" }] : []),
          ...(minPrice || maxPrice ? [{ key: "price", label: `Giá: ${minPrice || "0"} - ${maxPrice || "∞"}` }] : []),
          ...(minRating ? [{ key: "rating", label: `★ ${minRating}+` }] : []),
        ]}
        onClearAll={() => {
          setSelectedSubId(null);
          setMinPrice("");
          setMaxPrice("");
          setMinRating(0);
        }}
      />
    </>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center gap-2 text-sm text-text-secondary mb-6">
        <button onClick={() => router.push("/")} className="hover:text-primary">Trang chủ</button>
        <span>/</span>
        <span className="text-text-primary font-medium">{category?.name || "..."}</span>
      </div>

      {loading ? (
        <>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-72 mb-6" />
          <ProductGrid loading={true} />
        </>
      ) : (
        <div className="flex gap-8">
          <FilterSidebar>{filterSections}</FilterSidebar>

          <MobileFilterSheet open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}>
            {filterSections}
          </MobileFilterSheet>

          {/* Main */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                {category?.icon && <span className="text-4xl">{category.icon}</span>}
                <div>
                  <h1 className="text-2xl font-bold text-text-primary">{category?.name}</h1>
                  {category?.description && (
                    <p className="text-sm text-text-secondary mt-1">{category.description}</p>
                  )}
                  <p className="text-sm text-text-secondary mt-2">{filtered.length} sản phẩm</p>
                </div>
              </div>
              <FilterToggleButton onClick={() => setMobileFilterOpen(true)} />
            </div>
            <ProductGrid products={filtered} loading={false} />
          </div>
        </div>
      )}
    </div>
  );
}
