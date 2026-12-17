"use client";

import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

export interface SortOption {
  value: string;
  label: string;
}

interface SortBarProps {
  options: SortOption[];
  value: string;
  onChange: (value: string) => void;
  /** Optional left-hand summary such as "128 sản phẩm". */
  summary?: string;
}

/** Horizontal sort tabs, mirroring the marketplace listing toolbar. */
export function SortBar({ options, value, onChange, summary }: SortBarProps) {
  return (
    <div className="mb-3 flex items-center gap-2 rounded bg-white px-3 py-2 shadow-card">
      <span className="hidden shrink-0 text-xs text-ink-secondary sm:inline">Sắp xếp theo:</span>
      <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={active}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1 rounded-sm px-3 text-[13px] transition-colors",
                active
                  ? "bg-primary font-medium text-white"
                  : "text-ink-primary hover:text-primary"
              )}
            >
              {opt.label}
              {active && opt.value.startsWith("-price") && <Icon name="chevron-down" className="h-3 w-3" />}
              {active && opt.value.startsWith("+price") && <Icon name="chevron-down" className="h-3 w-3 rotate-180" />}
            </button>
          );
        })}
      </div>
      {summary && <span className="hidden shrink-0 text-xs text-ink-secondary lg:inline">{summary}</span>}
    </div>
  );
}
