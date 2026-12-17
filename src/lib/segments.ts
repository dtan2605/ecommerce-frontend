import type { PriceSegment } from "@/types";
import type { IconName } from "@/components/ui/Icon";

export interface SegmentTheme {
  key: PriceSegment;
  label: string;
  slogan: string;
  description: string;
  iconName: IconName;
  priceLabel: string;
  badgeClass: string;
  accentText: string;
  accentBg: string;
  border: string;
  /** Soft tinted surface used for segment headers and filters. */
  surface: string;
}

export const SEGMENT_ORDER: PriceSegment[] = ["binh-dan", "trung-binh", "cao-cap"];

export const SEGMENTS: Record<PriceSegment, SegmentTheme> = {
  "binh-dan": {
    key: "binh-dan",
    label: "Bình dân",
    slogan: "Chọn lọc, thông minh",
    description: "Sản phẩm thiết thực, giá phải chăng cho mọi gia đình",
    iconName: "tag",
    priceLabel: "0 – 20 triệu",
    badgeClass: "bg-emerald-50 text-emerald-700",
    accentText: "text-emerald-700",
    accentBg: "bg-emerald-50",
    border: "border-emerald-200",
    surface: "bg-emerald-50/70",
  },
  "trung-binh": {
    key: "trung-binh",
    label: "Trung bình",
    slogan: "Cân bằng hoàn hảo",
    description: "Chất lượng tốt hơn, trải nghiệm nâng tầm",
    iconName: "star",
    priceLabel: "20 – 60 triệu",
    badgeClass: "bg-amber-50 text-amber-700",
    accentText: "text-amber-700",
    accentBg: "bg-amber-50",
    border: "border-amber-200",
    surface: "bg-amber-50/70",
  },
  "cao-cap": {
    key: "cao-cap",
    label: "Cao cấp",
    slogan: "Đẳng cấp & tinh tế",
    description: "Hàng hiệu, sang trọng, dịch vụ đỉnh cao",
    iconName: "shield",
    priceLabel: "Trên 60 triệu",
    badgeClass: "bg-zinc-900 text-white",
    accentText: "text-zinc-900",
    accentBg: "bg-zinc-100",
    border: "border-zinc-300",
    surface: "bg-zinc-100",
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
