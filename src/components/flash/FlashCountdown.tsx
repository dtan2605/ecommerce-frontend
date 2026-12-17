"use client";

import { useState, useEffect } from "react";

interface FlashCountdownProps {
  endAt: string;
  size?: "sm" | "md";
  /** Inline compact variant for white backgrounds (default) or light-on-accent. */
  tone?: "default" | "onAccent";
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function diffParts(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now());
  const totalSeconds = Math.floor(ms / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function FlashCountdown({ endAt, size = "md", tone = "default" }: FlashCountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const d = diffParts(new Date(endAt));
  const ended = now >= new Date(endAt).getTime();

  if (ended) {
    return (
      <span className={`${size === "md" ? "text-sm" : "text-xs"} font-semibold text-red-600`}>
        Đã kết thúc
      </span>
    );
  }

  const showDays = d.days > 0;
  const blockSize = size === "md" ? "h-8 min-w-8 px-1.5 text-sm" : "h-6 min-w-6 px-1 text-xs";
  const blockTone =
    tone === "onAccent"
      ? "bg-white/20 text-white"
      : "bg-zinc-900 text-white";

  return (
    <span className="inline-flex items-center gap-0.5 font-mono tabular-nums" aria-label="Thời gian còn lại">
      {showDays && (
        <>
          <span className={`flex items-center justify-center rounded-sm font-semibold ${blockSize} ${blockTone}`}>
            {d.days}
          </span>
          <span className={`px-0.5 text-xs font-semibold ${tone === "onAccent" ? "text-white" : "text-ink-primary"}`}>ngày</span>
        </>
      )}
      <span className={`flex items-center justify-center rounded-sm font-semibold ${blockSize} ${blockTone}`}>
        {pad(d.hours)}
      </span>
      <span className={`px-0.5 text-xs font-semibold ${tone === "onAccent" ? "text-white" : "text-ink-primary"}`}>:</span>
      <span className={`flex items-center justify-center rounded-sm font-semibold ${blockSize} ${blockTone}`}>
        {pad(d.minutes)}
      </span>
      <span className={`px-0.5 text-xs font-semibold ${tone === "onAccent" ? "text-white" : "text-ink-primary"}`}>:</span>
      <span className={`flex items-center justify-center rounded-sm font-semibold ${blockSize} ${blockTone}`}>
        {pad(d.seconds)}
      </span>
    </span>
  );
}
