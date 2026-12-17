import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

interface RatingStarsProps {
  value: number;
  className?: string;
  starClassName?: string;
}

/** Five-star display; supports fractional averages by clipping a filled row. */
export function RatingStars({ value, className, starClassName = "h-3.5 w-3.5" }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(5, value || 0));
  return (
    <span className={cn("relative inline-flex shrink-0", className)} aria-label={`${clamped.toFixed(1)} trên 5 sao`}>
      <span className="flex text-surface-300">
        {[1, 2, 3, 4, 5].map((star) => (
          <Icon key={star} name="star" filled className={starClassName} strokeWidth={0} />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex overflow-hidden text-amber-400"
        style={{ width: `${(clamped / 5) * 100}%` }}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Icon
            key={star}
            name="star"
            filled
            className={cn(starClassName, "shrink-0")}
            strokeWidth={0}
          />
        ))}
      </span>
    </span>
  );
}
