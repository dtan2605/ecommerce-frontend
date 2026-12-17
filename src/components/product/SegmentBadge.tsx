import { getSegment } from "@/lib/segments";
import { Icon } from "@/components/ui/Icon";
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
    <span
      className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium leading-none ${theme.badgeClass} ${className ?? ""}`}
    >
      <Icon name={theme.iconName} className="h-3 w-3" strokeWidth={2} />
      {theme.label}
    </span>
  );
}
