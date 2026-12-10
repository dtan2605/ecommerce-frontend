import type { PriceSegment } from "@/types";

export interface SegmentTheme {
  key: PriceSegment;
  label: string;
  slogan: string;
  description: string;
  icon: string;
  priceLabel: string;
  badgeClass: string;
  gradient: string;
  accentText: string;
  accentBg: string;
  border: string;
}

export const SEGMENT_ORDER: PriceSegment[] = ["binh-dan", "trung-binh", "cao-cap"];

export const SEGMENTS: Record<PriceSegment, SegmentTheme> = {
  "binh-dan": {
    key: "binh-dan",
    label: "Bình dân",
    slogan: "Chọn lọc, thông minh",
    description: "Sản phẩm thiết thực, giá phải chăng cho mọi gia đình",
    icon: "🌾",
    priceLabel: "0 – 20 triệu",
    badgeClass: "bg-emerald-100 text-emerald-700 border border-emerald-200",
    gradient: "from-emerald-500 via-green-500 to-teal-400",
    accentText: "text-emerald-600",
    accentBg: "bg-emerald-50",
    border: "border-emerald-200",
  },
  "trung-binh": {
    key: "trung-binh",
    label: "Trung bình",
    slogan: "Cân bằng hoàn hảo",
    description: "Chất lượng tốt hơn, trải nghiệm nâng tầm",
    icon: "⭐",
    priceLabel: "20 – 60 triệu",
    badgeClass: "bg-amber-100 text-amber-700 border border-amber-200",
    gradient: "from-amber-400 via-orange-400 to-orange-300",
    accentText: "text-amber-600",
    accentBg: "bg-amber-50",
    border: "border-amber-200",
  },
  "cao-cap": {
    key: "cao-cap",
    label: "Cao cấp",
    slogan: "Đẳng cấp & tinh tế",
    description: "Hàng hiệu, sang trọng, dịch vụ đỉnh cao",
    icon: "💎",
    priceLabel: "Trên 60 triệu",
    badgeClass: "bg-white text-black border border-red-500",
    gradient: "from-black via-zinc-950 to-red-950",
    accentText: "text-red-500",
    accentBg: "bg-white",
    border: "border-red-500",
  },
};

export function getSegment(key: string | undefined | null): SegmentTheme | null {
  if (!key || !(key in SEGMENTS)) return null;
  return SEGMENTS[key as PriceSegment];
}

export function isPriceSegment(key: string | undefined | null): key is PriceSegment {
  return !!key && key in SEGMENTS;
}

export function visibleSegmentKeys(isPlatinum: boolean): PriceSegment[] {
  return SEGMENT_ORDER.filter((k) => k !== "cao-cap" || isPlatinum);
}

export function canAccessLuxury(tier?: string | null): boolean {
  return tier === "Platinum";
}
