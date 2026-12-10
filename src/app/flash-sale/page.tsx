"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { flashDealApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { FlashCountdown } from "@/components/flash/FlashCountdown";
import { Skeleton } from "@/components/ui/Skeleton";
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
  const progress = deal.quantity > 0 ? Math.min(100, (deal.soldCount / deal.quantity) * 100) : 100;
  const soldOut = deal.soldCount >= deal.quantity;

  return (
    <Link href={`/products/${deal.productId}`}>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all overflow-hidden group">
        <div className="relative aspect-square overflow-hidden bg-surface-100">
          <img
            src={deal.product?.thumbnailUrl || "/placeholder.svg"}
            alt={deal.product?.name || "Sản phẩm"}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            -{deal.discountPercent}%
          </span>
          {soldOut && (
            <span className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-bold text-lg">
              HẾT HÀNG
            </span>
          )}
        </div>

        <div className="p-4">
          <h3 className="text-sm font-medium text-text-primary line-clamp-2 leading-5 min-h-10">
            {deal.product?.name}
          </h3>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold text-red-500">{formatPrice(deal.flashPrice)}</span>
            {deal.originalPrice && deal.originalPrice > deal.flashPrice && (
              <span className="text-sm text-text-secondary line-through">{formatPrice(deal.originalPrice)}</span>
            )}
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-text-secondary">Đã bán {deal.soldCount}/{deal.quantity}</span>
              <span className={soldOut ? "text-red-500 font-medium" : "text-primary font-medium"}>
                {soldOut ? "Hết hàng" : `Còn ${deal.available}`}
              </span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-orange-400 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-text-secondary">
              {deal.state === "active" ? "Kết thúc sau" : "Bắt đầu sau"}
            </span>
            <FlashCountdown endAt={deal.state === "active" ? deal.endAt : deal.startAt} size="sm" />
          </div>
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

  const load = async (status: Tab, seg: string) => {
    setLoading(true);
    try {
      const data = await flashDealApi.getAll({ status, segment: seg || undefined });
      setDeals(data);
    } catch { setDeals([]); }
    setLoading(false);
  };

  useEffect(() => { load(tab, segment); }, [tab, segment]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="rounded-2xl bg-gradient-to-r from-red-600 via-orange-500 to-red-500 p-6 text-white mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">⚡ Flash Sale</h1>
        <p className="text-sm text-white/80 mt-1">Giá sốc có giới hạn trong thời gian ngắn — nhanh tay kẻo hết!</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex gap-2 flex-wrap">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors",
                tab === t.key
                  ? "bg-primary text-white"
                  : "bg-surface-100 text-text-secondary hover:bg-surface-200"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-secondary">Khu vực:</span>
          <select
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className="h-10 px-3 rounded-lg border border-gray-200 text-sm"
          >
            <option value="">Tất cả</option>
            {visibleSegmentKeys(user?.tier === "Platinum").map((key) => (
              <option key={key} value={key}>{SEGMENTS[key].label}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : deals.length === 0 ? (
        <div className="text-center py-16 text-text-secondary">
          <div className="text-5xl mb-4">🛍️</div>
          <p className="text-lg">Chưa có chương trình flash sale trong mục này.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {deals.map((deal) => <DealCard key={deal.id} deal={deal} />)}
        </div>
      )}
    </div>
  );
}
