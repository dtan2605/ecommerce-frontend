import { getSegment } from "@/lib/segments";
import type { PriceSegment } from "@/types";

interface SegmentBadgeProps {
  segment?: PriceSegment;
  className?: string;
}

export function SegmentBadge({ segment, className }: SegmentBadgeProps) {
  if (!segment) return null;
  const theme = getSegment(segment);
  if (!theme) return null;

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full ${theme.badgeClass} ${className ?? ""}`}>
      <span className="text-[10px]">{theme.icon}</span>
      {theme.label}
    </span>
  );
}
