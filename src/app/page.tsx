"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { catalogApi, recommendApi, flashDealApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { RecommendationRow } from "@/components/product/RecommendationRow";
import { FlashCountdown } from "@/components/flash/FlashCountdown";
import { ProductImage } from "@/components/ui/ProductImage";
import { Icon, categoryIconName, categoryToneClass } from "@/components/ui/Icon";
import { SEGMENTS, visibleSegmentKeys } from "@/lib/segments";
import { formatPrice } from "@/lib/utils";
import { getRecentlyViewed } from "@/lib/recently-viewed";
import type { Category, Brand, RecommendedProduct, FlashDeal, ProductListItem } from "@/types";

const TRUST_ITEMS = [
  { icon: "truck" as const, title: "Giao hàng toàn quốc", hint: "Đóng gói cẩn thận, theo dõi đơn" },
  { icon: "wallet" as const, title: "COD & VNPay", hint: "Thanh toán khi nhận hoặc trực tuyến" },
  { icon: "star" as const, title: "Đánh giá thật", hint: "Chỉ người đã mua mới được đánh giá" },
  { icon: "tag" as const, title: "Khu vực ngân sách", hint: "Chọn hàng theo mức giá phù hợp" },
];

function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "Xem tất cả",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-bold uppercase tracking-tight text-ink-primary">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-ink-secondary">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary transition-colors hover:text-primary-700"
        >
          {linkLabel}
          <Icon name="chevron-right" className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function FlashDealCard({ deal }: { deal: FlashDeal }) {
  const sold = deal.soldCount || 0;
  const progress = deal.quantity > 0 ? Math.min(100, Math.round((sold / deal.quantity) * 100)) : 100;
  return (
    <Link
      href={`/products/${deal.productId}`}
      className="group w-[150px] shrink-0 snap-start overflow-hidden rounded bg-white shadow-card transition-shadow hover:shadow-card-hover sm:w-[168px]"
    >
      <div className="relative">
        <ProductImage
          src={deal.product?.thumbnailUrl}
          alt={deal.product?.name || "Sản phẩm flash sale"}
          className="aspect-square w-full"
          iconClassName="h-14 w-14"
        />
        {deal.discountPercent > 0 && (
          <span className="absolute right-0 top-0 rounded-bl-sm bg-primary px-1.5 py-1 text-xs font-bold text-white">
            -{deal.discountPercent}%
          </span>
        )}
      </div>
      <div className="p-2">
        <p className="line-clamp-1 text-[13px] text-ink-primary transition-colors group-hover:text-primary">
          {deal.product?.name || "Sản phẩm đang giảm giá"}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-1">
          <span className="text-sm font-semibold text-primary">{formatPrice(deal.flashPrice)}</span>
          {deal.originalPrice && deal.originalPrice > deal.flashPrice && (
            <span className="text-[11px] text-ink-muted line-through">{formatPrice(deal.originalPrice)}</span>
          )}
        </div>
        <div className="mt-2 h-3.5 overflow-hidden rounded-full bg-primary-100">
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] text-ink-secondary">
          <span>Đã bán {sold}</span>
          <span className="font-medium text-primary">Còn {Math.max(0, deal.available)}</span>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [featured, setFeatured] = useState<ProductListItem[]>([]);
  const [bestsellers, setBestsellers] = useState<RecommendedProduct[]>([]);
  const [trending, setTrending] = useState<RecommendedProduct[]>([]);
  const [forYou, setForYou] = useState<RecommendedProduct[]>([]);
  const [flashDeals, setFlashDeals] = useState<FlashDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [recent, setRecent] = useState<ProductListItem[]>([]);

  const segmentKeys = visibleSegmentKeys(user?.tier === "Platinum");

  useEffect(() => {
    setRecent(getRecentlyViewed().map((r) => ({ ...r, slug: r.id, category: r.categorySlug ? ({ slug: r.categorySlug } as Category) : undefined })));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const settled = await Promise.allSettled([
        catalogApi.getCategories(),
        catalogApi.getBrands(),
        catalogApi.getProducts({ page: 1, pageSize: 10, sortBy: "newest" }),
        recommendApi.getBestsellers(10),
        recommendApi.getTrending(10),
        flashDealApi.getActive(),
      ]);
      if (cancelled) return;

      const value = <T,>(index: number, fallback: T): T =>
        settled[index].status === "fulfilled" ? ((settled[index] as PromiseFulfilledResult<T>).value ?? fallback) : fallback;

      setCategories(value<Category[]>(0, []));
      setBrands(value<Brand[]>(1, []));
      const newest = value<{ items: ProductListItem[] } | null>(2, null);
      setFeatured(newest?.items ?? []);
      setBestsellers(value<RecommendedProduct[]>(3, []));
      setTrending(value<RecommendedProduct[]>(4, []));
      setFlashDeals(value<FlashDeal[]>(5, []));
      setLoading(false);

      if (user) {
        try {
          const personalised = await recommendApi.getForYou(10);
          if (!cancelled) setForYou(personalised);
        } catch {
          // guest or empty recommendation index — section simply stays hidden
        }
      } else {
        setForYou([]);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const topCategories = useMemo(() => categories.slice(0, 6), [categories]);
  const firstFlashEnd = flashDeals[0]?.endAt;

  return (
    <div className="pb-4">
      {/* Hero */}
      <section className="container-shop pt-4">
        <div className="grid gap-2.5 lg:grid-cols-[200px_minmax(0,1fr)_240px] md:grid-cols-[200px_minmax(0,1fr)]">
          {/* Category rail */}
          <aside className="hidden flex-col rounded bg-white p-1.5 shadow-card md:flex">
            {topCategories.map((cat) => {
              const iconName = categoryIconName(cat.slug);
              return (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="flex items-center gap-2 rounded-sm px-2 py-2 text-[13px] text-ink-primary transition-colors hover:bg-primary-50 hover:text-primary"
                >
                  <Icon name={iconName} className="h-4 w-4 shrink-0 text-ink-secondary" />
                  <span className="truncate">{cat.name}</span>
                  <Icon name="chevron-right" className="ml-auto h-3.5 w-3.5 shrink-0 text-ink-muted" />
                </Link>
              );
            })}
            <Link
              href="/products"
              className="mt-1 flex items-center justify-between border-t border-surface-100 px-2 pb-1 pt-2.5 text-[13px] font-medium text-primary"
            >
              Tất cả sản phẩm
              <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </aside>

          {/* Main banner */}
          <div className="relative flex min-h-[240px] flex-col justify-center overflow-hidden rounded bg-gradient-to-br from-[#ee4d2d] via-[#f25836] to-[#ff8f45] px-6 py-8 text-white md:min-h-[332px] md:px-10">
            <span className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10" aria-hidden="true" />
            <span className="pointer-events-none absolute -bottom-24 right-20 h-56 w-56 rounded-full bg-white/10" aria-hidden="true" />
            <span className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 text-white/15 lg:block" aria-hidden="true">
              <Icon name="cart" className="h-40 w-40" strokeWidth={1} />
            </span>

            <div className="relative max-w-[440px]">
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-white/15 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider">
                <Icon name="zap" className="h-3.5 w-3.5" />
                Mua sắm trực tuyến
              </span>
              <h1 className="mt-3 text-[28px] font-bold leading-[1.15] md:text-[38px]">
                Săn hàng tốt,
                <br />
                giá tận gốc mỗi ngày
              </h1>
              <p className="mt-3 max-w-[360px] text-sm text-white/90">
                Điện tử, thời trang, nhà cửa và hàng ngàn sản phẩm khác — giao nhanh toàn quốc, thanh toán linh hoạt.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/products"
                  className="inline-flex h-10 items-center gap-1.5 rounded-sm bg-white px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary-50"
                >
                  Mua sắm ngay
                  <Icon name="arrow-right" className="h-4 w-4" />
                </Link>
                <Link
                  href="/flash-sale"
                  className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-white/70 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <Icon name="zap" className="h-4 w-4" />
                  Flash Sale
                </Link>
              </div>
            </div>
          </div>

          {/* Promo tiles */}
          <div className="hidden flex-col gap-2.5 lg:flex">
            <Link
              href="/flash-sale"
              className="group flex flex-1 flex-col justify-between rounded bg-white p-4 shadow-card transition-shadow hover:shadow-card-hover"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                  <Icon name="zap" className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-primary">Flash Sale</p>
                  <p className="text-[11px] text-ink-secondary">Ưu đãi giới hạn mỗi ngày</p>
                </div>
              </div>
              <div className="mt-3">
                {firstFlashEnd ? (
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-ink-secondary">Kết thúc sau</span>
                    <FlashCountdown endAt={firstFlashEnd} size="sm" />
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                    Xem chương trình
                    <Icon name="chevron-right" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </div>
            </Link>

            <Link
              href="/segments/binh-dan"
              className="group flex flex-1 flex-col justify-between rounded bg-white p-4 shadow-card transition-shadow hover:shadow-card-hover"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Icon name="tag" className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-primary">Khu vực mua sắm</p>
                  <p className="text-[11px] text-ink-secondary">Chọn hàng theo ngân sách</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {segmentKeys.map((key) => (
                  <span
                    key={key}
                    className={`rounded-sm px-2 py-0.5 text-[11px] font-medium ${SEGMENTS[key].accentBg} ${SEGMENTS[key].accentText}`}
                  >
                    {SEGMENTS[key].label}
                  </span>
                ))}
              </div>
            </Link>
          </div>
        </div>

        {/* Mobile category shortcuts */}
        <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto md:hidden">
          {topCategories.map((cat) => {
            const iconName = categoryIconName(cat.slug);
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="flex shrink-0 items-center gap-2 rounded bg-white px-3 py-2 text-xs font-medium text-ink-primary shadow-card"
              >
                <span className={`flex h-6 w-6 items-center justify-center rounded-full ${categoryToneClass(iconName)}`}>
                  <Icon name={iconName} className="h-3.5 w-3.5" />
                </span>
                {cat.name}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Trust strip */}
      <section className="container-shop mt-2.5">
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded bg-white px-3.5 py-3 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                <Icon name={item.icon} className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink-primary">{item.title}</p>
                <p className="truncate text-[11px] text-ink-secondary">{item.hint}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Flash sale */}
      {flashDeals.length > 0 && (
        <section className="container-shop mt-4">
          <div className="overflow-hidden rounded bg-white shadow-card">
            <div className="flex h-12 items-center justify-between bg-gradient-to-r from-primary to-[#ff8f45] px-4 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center gap-1 text-base font-bold uppercase italic tracking-wide">
                  <Icon name="zap" filled className="h-5 w-5 text-amber-300" strokeWidth={0} />
                  Flash Sale
                </span>
                {firstFlashEnd && <FlashCountdown endAt={firstFlashEnd} size="sm" tone="onAccent" />}
              </div>
              <Link href="/flash-sale" className="flex items-center gap-0.5 text-xs font-medium text-white hover:underline">
                Xem tất cả
                <Icon name="chevron-right" className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto p-3">
              {flashDeals.slice(0, 8).map((deal) => (
                <FlashDealCard key={deal.id} deal={deal} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Segments */}
      <section className="container-shop mt-4">
        <div className="rounded bg-white p-4 shadow-card">
          <SectionHeader title="Khu vực mua sắm" subtitle="Chọn sản phẩm theo mức giá phù hợp với bạn" href="/products" />
          <div className={`grid gap-2.5 ${segmentKeys.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {segmentKeys.map((key) => {
              const s = SEGMENTS[key];
              return (
                <Link
                  key={key}
                  href={`/segments/${key}`}
                  className={`group flex flex-col rounded-sm border border-surface-200 p-4 transition-all hover:border-transparent hover:shadow-card-hover ${s.surface}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-card ${s.accentText}`}>
                      <Icon name={s.iconName} className="h-5 w-5" />
                    </span>
                    <span className="rounded-sm bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">
                      {s.priceLabel}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-ink-primary">{s.label}</h3>
                  <p className={`text-[13px] font-medium ${s.accentText}`}>{s.slogan}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">{s.description}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink-primary transition-colors group-hover:text-primary">
                    Khám phá
                    <Icon name="arrow-right" className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories */}
      {topCategories.length > 0 && (
        <section className="container-shop mt-4">
          <div className="rounded bg-white p-4 shadow-card">
            <SectionHeader title="Danh mục sản phẩm" href="/products" linkLabel="Tất cả sản phẩm" />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {topCategories.map((cat) => {
                const iconName = categoryIconName(cat.slug);
                const childNames = (cat.children || []).map((c) => c.name).join(" · ");
                return (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="flex items-center gap-3 rounded-sm border border-surface-100 p-3 transition-colors hover:border-primary-200 hover:bg-primary-50/40"
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${categoryToneClass(iconName)}`}>
                      <Icon name={iconName} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink-primary">{cat.name}</p>
                      <p className="truncate text-[11px] text-ink-secondary">
                        {childNames || cat.description || "Xem sản phẩm"}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* For you */}
      {user && forYou.length > 0 && (
        <section className="container-shop mt-4">
          <div className="rounded bg-white p-4 shadow-card">
            <SectionHeader title="Gợi ý cho bạn" subtitle="Dựa trên hành vi mua sắm của bạn" />
            <RecommendationRow title="" products={forYou} compact />
          </div>
        </section>
      )}

      {/* Featured products */}
      <section className="container-shop mt-4">
        <div className="rounded bg-white p-4 shadow-card">
          <SectionHeader title="Sản phẩm nổi bật" subtitle="Hàng mới lên kệ tại E-Commerce" href="/products" />
          {loading ? (
            <ProductGridSkeleton count={10} />
          ) : (
            <ProductGrid
              products={featured}
              emptyTitle="Cửa hàng đang cập nhật sản phẩm"
              emptyHint="Quay lại sau hoặc khám phá các danh mục khác."
              emptyAction={{ label: "Xem tất cả sản phẩm", href: "/products" }}
            />
          )}
        </div>
      </section>

      {/* Bestsellers */}
      {bestsellers.length > 0 && (
        <section className="container-shop mt-4">
          <div className="rounded bg-white p-4 shadow-card">
            <RecommendationRow title="Hàng bán chạy" products={bestsellers} compact />
          </div>
        </section>
      )}

      {/* Trending */}
      {trending.length > 0 && (
        <section className="container-shop mt-4">
          <div className="rounded bg-white p-4 shadow-card">
            <RecommendationRow title="Đang thịnh hành" products={trending} compact />
          </div>
        </section>
      )}

      {/* Recently viewed */}
      {recent.length > 0 && (
        <section className="container-shop mt-4">
          <div className="rounded bg-white p-4 shadow-card">
            <SectionHeader title="Sản phẩm đã xem" subtitle="Những sản phẩm bạn vừa ghé thăm" />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {recent.slice(0, 5).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Brands */}
      {brands.length > 0 && (
        <section className="container-shop mt-4">
          <div className="rounded bg-white p-4 shadow-card">
            <SectionHeader title="Thương hiệu nổi bật" subtitle="Chọn nhanh thương hiệu bạn yêu thích" />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/search?brandId=${brand.id}`}
                  className="flex flex-col items-center gap-1.5 rounded-sm border border-surface-100 px-3 py-5 text-center transition-all hover:border-primary-200 hover:shadow-card"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-100 text-sm font-bold uppercase text-ink-primary">
                    {brand.name.slice(0, 2)}
                  </span>
                  <span className="text-[13px] font-semibold text-ink-primary">{brand.name}</span>
                  {brand.description && (
                    <span className="line-clamp-1 text-[11px] text-ink-secondary">{brand.description}</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
