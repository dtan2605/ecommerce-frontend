"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Icon, categoryIconName } from "@/components/ui/Icon";

/**
 * Product artwork with a designed fallback. The catalogue can legitimately
 * have no photo yet, so the fallback shows a tinted tile with the category
 * glyph instead of a broken image icon.
 */
const TONES: Record<string, string> = {
  phone: "bg-sky-50 text-sky-500/70",
  laptop: "bg-sky-50 text-sky-500/70",
  shirt: "bg-rose-50 text-rose-400/80",
  sofa: "bg-amber-50 text-amber-500/70",
  book: "bg-indigo-50 text-indigo-400/80",
  ball: "bg-emerald-50 text-emerald-500/70",
  tag: "bg-surface-200 text-ink-muted",
};

interface ProductImageProps {
  src?: string | null;
  alt: string;
  categorySlug?: string | null;
  className?: string;
  iconClassName?: string;
  /** Keeps the fallback even if a URL exists (useful for avatars/thumbs). */
  eager?: boolean;
}

export function ProductImage({
  src,
  alt,
  categorySlug,
  className,
  iconClassName = "w-1/3 h-1/3",
  eager = false,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const iconName = categoryIconName(categorySlug);
  const showImage = !!src && !failed;

  return (
    <div className={cn("relative overflow-hidden bg-surface-100", className)}>
      {showImage ? (
        // Plain <img>: product photos can live on any host (MinIO, CDN, seed data).
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src as string}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      ) : (
        <div
          className={cn(
            "flex h-full w-full items-center justify-center",
            TONES[iconName] || TONES.tag
          )}
          role="img"
          aria-label={alt}
        >
          <Icon name={iconName} className={iconClassName} strokeWidth={1.2} />
        </div>
      )}
    </div>
  );
}
