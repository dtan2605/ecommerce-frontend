"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { flashDealApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { FlashCountdown } from "@/components/flash/FlashCountdown";
import { ProductImage } from "@/components/ui/ProductImage";
import { Icon } from "@/components/ui/Icon";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { formatPrice, cn } from "@/lib/utils";
import { SEGMENTS, visibleSegmentKeys } from "@/lib/segments";
import type { FlashDeal } from "@/types";

type Tab = "active" | "upcoming" | "ended";

const TABS: { key: Tab; label: string }[] = [
  { key: "active", label: "Đang diễn ra" },
  { key: "upcoming", label: "Sắp diễn ra" },
  { key: "ended", label: "Đã kết thúc" },
];

function DealCard({ deal }: { deal: FlashDeal }) {
  const progress = deal.quantity > 0 ? Math.min(100, Math.round((deal.soldCount / deal.quantity) * 100)) : 100;
  const soldOut = deal.soldCount >= deal.quantity;

  return (
    <Link
      href={`/products/${deal.productId}`}
      className="group flex flex-col overflow-hidden rounded bg-white shadow-card transition-shadow hover:shadow-card-hover"
    >
      <div className="relative">
        <ProductImage
          src={deal.product?.thumbnailUrl}
          alt={deal.product?.name || "Sản phẩm Flash Sale"}
          className="aspect-square w-full"
          iconClassName="h-16 w-16"
        />
        {deal.discountPercent > 0 && (
          <span className="absolute right-0 top-0 rounded-bl-sm bg-primary px-2 py-1 text-xs font-bold leading-none text-white">
            -{deal.discountPercent}%
          </span>
        )}
        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-bold uppercase tracking-wider text-white">
            Hết hàng
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-ink-primary transition-colors group-hover:text-primary">
          {deal.product?.name || "Sản phẩm đang giảm giá"}
        </h3>

        <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
          <span className="text-base font-semibold leading-none text-primary">{formatPrice(deal.flashPrice)}</span>
          {deal.originalPrice && deal.originalPrice > deal.flashPrice && (
            <span className="text-xs text-ink-muted line-through">{formatPrice(deal.originalPrice)}</span>
          )}
        </div>

        <div className="mt-3">
          <div className="h-3.5 overflow-hidden rounded-full bg-primary-100">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px]">
            <span className="text-ink-secondary">Đã bán {deal.soldCount}</span>
            <span className={cn("font-medium", soldOut ? "text-ink-muted" : "text-primary")}>
              {soldOut ? "Hết hàng" : `Còn ${deal.available}`}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-surface-100 pt-3">
          <span className="text-[11px] text-ink-secondary">
            {deal.state === "active" ? "Kết thúc sau" : "Bắt đầu sau"}
          </span>
          <FlashCountdown
            endAt={deal.state === "active" ? deal.endAt : deal.startAt}
            size="sm"
          />
        </div>
      </div>
    </Link>
  );
}

export default function FlashSalePage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("active");
  const [segment, setSegment] = useState("");
  const [deals, setDeals] = useState<FlashDeal[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (status: Tab, seg: string) => {
    setLoading(true);
    try {
      const data = await flashDealApi.getAll({ status, segment: seg || undefined });
      setDeals(data);
    } catch {
      setDeals([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load(tab, segment);
  }, [load, tab, segment]);

  const segmentKeys = visibleSegmentKeys(user?.tier === "Platinum");

  return (
    <div className="container-shop py-4">
      <nav className="mb-2.5 flex items-center gap-1.5 text-xs text-ink-secondary" aria-label="Breadcrumb">
        <Link href="/" className="transition-colors hover:text-primary">
          Trang chủ
        </Link>
        <Icon name="chevron-right" className="h-3 w-3 text-ink-muted" />
        <span className="text-ink-primary">Flash Sale</span>
      </nav>

      {/* Header */}
      <section className="overflow-hidden rounded bg-gradient-to-r from-primary to-[#ff8f45] px-5 py-5 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-1.5 text-xl font-bold uppercase italic tracking-wide md:text-2xl">
              <Icon name="zap" filled className="h-6 w-6 text-amber-300" strokeWidth={0} />
              Flash Sale
            </h1>
            <p className="mt-1 text-[13px] text-white/90">
              Giá sốc có giới hạn trong thời gian ngắn — nhanh tay kẻo hết!
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-white px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-50"
          >
            Mua sắm thêm
            <Icon name="arrow-right" className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Filters */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded bg-white px-4 py-3 shadow-card">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Trạng thái Flash Sale">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "h-8 rounded-sm px-3.5 text-[13px] font-medium transition-colors",
                tab === t.key ? "bg-primary text-white" : "text-ink-primary hover:bg-surface-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-ink-secondary">
          <span className="shrink-0">Khu vực:</span>
          <select
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            aria-label="Lọc theo khu vực mua sắm"
            className="h-8 rounded-sm border border-surface-300 bg-white px-2 text-[13px] text-ink-primary focus:border-primary focus:outline-none"
          >
            <option value="">Tất cả</option>
            {segmentKeys.map((key) => (
              <option key={key} value={key}>
                {SEGMENTS[key].label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="mt-3">
          <ProductGridSkeleton count={10} />
        </div>
      ) : deals.length === 0 ? (
        <div className="mt-3 flex flex-col items-center justify-center rounded bg-white px-4 py-16 text-center shadow-card">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary">
            <Icon name="zap" className="h-7 w-7" />
          </span>
          <h2 className="text-base font-semibold text-ink-primary">Chưa có chương trình Flash Sale</h2>
          <p className="mt-1 max-w-md text-sm text-ink-secondary">
            {tab === "active"
              ? "Hiện chưa có ưu đãi nào đang diễn ra trong mục này. Ghé lại sau hoặc khám phá sản phẩm đang bán."
              : tab === "upcoming"
                ? "Chưa có lịch Flash Sale sắp diễn ra. Bạn có thể xem các ưu đãi đang chạy."
                : "Chưa có chương trình nào kết thúc gần đây."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {tab !== "active" && (
              <button
                type="button"
                onClick={() => setTab("active")}
                className="inline-flex h-9 items-center rounded-sm border border-primary px-4 text-sm font-medium text-primary transition-colors hover:bg-primary-50"
              >
                Xem đang diễn ra
              </button>
            )}
            <Link
              href="/products"
              className="inline-flex h-9 items-center rounded-sm bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-600"
            >
              Tất cả sản phẩm
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      )}
    </div>
  );
}
