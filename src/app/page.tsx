"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { catalogApi, recommendApi, flashDealApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { RecommendationRow } from "@/components/product/RecommendationRow";
import { FlashCountdown } from "@/components/flash/FlashCountdown";
import { SEGMENTS, visibleSegmentKeys } from "@/lib/segments";
import { formatPrice } from "@/lib/utils";
import type { Category, Brand, RecommendedProduct, FlashDeal } from "@/types";

const CATEGORY_GRADIENTS: Record<string, string> = {
  "11111111-1111-1111-1111-111111111111": "from-blue-500 to-cyan-400",
  "22222222-2222-2222-2222-222222222222": "from-pink-500 to-rose-400",
  "33333333-3333-3333-3333-333333333333": "from-emerald-500 to-teal-400",
  "44444444-4444-4444-4444-444444444444": "from-orange-500 to-amber-400",
  "55555555-5555-5555-5555-555555555555": "from-violet-500 to-purple-400",
};

const CATEGORY_ICONS: Record<string, string> = {
  "11111111-1111-1111-1111-111111111111": "⚡",
  "22222222-2222-2222-2222-222222222222": "👕",
  "33333333-3333-3333-3333-333333333333": "🏠",
  "44444444-4444-4444-4444-444444444444": "📚",
  "55555555-5555-5555-5555-555555555555": "⚽",
};

export default function HomePage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [forYou, setForYou] = useState<RecommendedProduct[]>([]);
  const [bestsellers, setBestsellers] = useState<RecommendedProduct[]>([]);
  const [trending, setTrending] = useState<RecommendedProduct[]>([]);
  const [flashDeals, setFlashDeals] = useState<FlashDeal[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [cats, brds, best, trend, flash] = await Promise.all([
          catalogApi.getCategories(),
          catalogApi.getBrands(),
          recommendApi.getBestsellers(12),
          recommendApi.getTrending(12),
          flashDealApi.getActive(),
        ]);
        setCategories(cats);
        setBrands(brds);
        setBestsellers(best);
        setTrending(trend);
        setFlashDeals(flash);
      } catch {
        // handle error
      }
      if (user) {
        recommendApi.getForYou(12).then(setForYou).catch(() => {});
      }
      setLoading(false);
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-50 to-white">
        <div className="max-w-7xl mx-auto px-4 py-12 md:py-20">
          <div className="max-w-lg">
            <h1 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
              Mua sắm <span className="text-primary">dễ dàng</span>
            </h1>
            <p className="text-text-secondary text-base mb-6">
              Hàng ngàn sản phẩm từ các thương hiệu uy tín. Giá tốt mỗi ngày.
            </p>
          </div>
        </div>
      </section>

      {/* Seller banner */}
      {user?.role === "seller" && (
        <section className="max-w-7xl mx-auto px-4 py-6">
          <div className="rounded-2xl bg-gradient-to-r from-accent/10 to-accent/5 border border-accent/20 p-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-text-primary">Kênh bán hàng</h2>
              <p className="text-sm text-text-secondary mt-1">Quản lý sản phẩm, đơn hàng và tồn kho</p>
            </div>
            <Link href="/seller/products">
              <Button className="bg-accent text-white hover:bg-accent-600">Vào kênh bán</Button>
            </Link>
          </div>
        </section>
      )}

      {/* Flash sale banner */}
      {flashDeals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-6">
          <Link href="/flash-sale">
            <div className="rounded-2xl bg-gradient-to-r from-red-600 via-orange-500 to-red-500 text-white p-6 flex flex-col md:flex-row md:items-center gap-5 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-4">
                <span className="text-4xl">⚡</span>
                <div>
                  <h2 className="text-xl font-bold">Flash Sale đang diễn ra</h2>
                  <p className="text-sm text-white/80 mt-0.5 line-clamp-1">
                    {flashDeals[0].product?.name} chỉ còn {formatPrice(flashDeals[0].flashPrice)} ({flashDeals.length} sản phẩm)
                  </p>
                </div>
              </div>
              <div className="md:ml-auto">
                <FlashCountdown endAt={flashDeals[0].endAt} size="sm" />
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Gợi ý cho bạn (khi đã đăng nhập) */}
      {user && <RecommendationRow title="Gợi ý cho bạn" products={forYou} />}

      {/* Hàng bán chạy */}
      <RecommendationRow title="Hàng bán chạy" products={bestsellers} />

      {/* Đang thịnh hành */}
      <RecommendationRow title="Đang thịnh hành" products={trending} />

      {/* Khu vực mua sắm (price segments) */}
      <section className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-text-primary">Khu vực mua sắm</h2>
            <p className="text-sm text-text-secondary mt-0.5">Chọn khu vực theo mức giá phù hợp với bạn</p>
          </div>
          <Link href="/products" className="text-sm text-primary font-medium hover:underline">
            Xem tất cả
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {visibleSegmentKeys(user?.tier === "Platinum").map((key) => {
            const s = SEGMENTS[key];
            return (
              <Link key={key} href={`/segments/${key}`}>
                <div className={`relative rounded-2xl bg-gradient-to-br ${s.gradient} p-6 text-white shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 text-8xl opacity-20">{s.icon}</div>
                  <div className="relative">
                    <span className="text-3xl">{s.icon}</span>
                    <h3 className="text-lg font-bold mt-3">{s.label}</h3>
                    <p className="text-xs text-white/80 mt-0.5">{s.priceLabel}</p>
                    <p className="text-sm text-white/90 mt-2 line-clamp-1">{s.slogan} · {s.description}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-medium mt-3 bg-white/20 px-3 py-1 rounded-full">
                      Khám phá →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-10">
        <h2 className="text-xl font-bold text-text-primary mb-6">Danh mục sản phẩm</h2>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-36 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/categories/${cat.slug}`}>
                <div
                  className={`relative h-36 rounded-2xl bg-gradient-to-br ${CATEGORY_GRADIENTS[cat.id] || "from-gray-500 to-gray-400"} p-5 flex flex-col justify-between text-white shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-200`}
                >
                  <span className="text-3xl">{cat.icon || CATEGORY_ICONS[cat.id] || "📦"}</span>
                  <div>
                    <h3 className="font-semibold text-sm leading-tight">{cat.name}</h3>
                    <p className="text-xs text-white/70 mt-0.5">{cat.productCount} sản phẩm</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Brand Sponsors */}
      <section className="max-w-7xl mx-auto px-4 py-10">
        <h2 className="text-xl font-bold text-text-primary mb-6">Thương hiệu đối tác</h2>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {brands.map((brand) => (
              <div key={brand.id} className="h-24 rounded-xl bg-white border border-gray-200 flex items-center justify-center p-4">
                <div className="text-center">
                  <p className="font-semibold text-text-primary">{brand.name}</p>
                  {brand.description && (
                    <p className="text-xs text-text-secondary mt-0.5 line-clamp-1">{brand.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
