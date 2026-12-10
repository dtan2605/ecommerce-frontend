import { cn } from "@/lib/utils";
import { TIER_LABELS, type MemberTier } from "@/types";

const TIER_STYLES: Record<MemberTier, string> = {
  Bronze: "bg-amber-100 text-amber-800 border-amber-200",
  Silver: "bg-gray-100 text-gray-700 border-gray-200",
  Gold: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Platinum: "bg-gradient-to-r from-violet-100 to-cyan-100 text-violet-700 border-violet-200",
};

const TIER_ICONS: Record<MemberTier, string> = {
  Bronze: "🥉",
  Silver: "🥈",
  Gold: "🥇",
  Platinum: "💎",
};

export function TierBadge({ tier, className }: { tier?: string; className?: string }) {
  if (!tier) return null;
  const key = (Object.keys(TIER_LABELS).includes(tier) ? tier : "Bronze") as MemberTier;
  return (
    <span className={cn(
      "inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium",
      TIER_STYLES[key],
      className
    )} title={`Hạng thành viên: ${TIER_LABELS[key]}`}>
      <span>{TIER_ICONS[key]}</span>
      {TIER_LABELS[key]}
    </span>
  );
}
