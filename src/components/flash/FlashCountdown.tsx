"use client";

import { useState, useEffect } from "react";

interface FlashCountdownProps {
  endAt: string;
  size?: "sm" | "md";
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

function Block({ value, label, size }: { value: number; label: string; size: "sm" | "md" }) {
  const cls = size === "md"
    ? "min-w-12 h-12 text-xl"
    : "min-w-8 h-8 text-sm";
  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className={`${cls} bg-primary text-white rounded-lg flex items-center justify-center font-bold px-1`}>
        {pad(value)}
      </div>
      <span className="text-[10px] text-text-secondary">{label}</span>
    </div>
  );
}

export function FlashCountdown({ endAt, size = "md" }: FlashCountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const d = diffParts(new Date(endAt));
  const ended = Date.now() >= new Date(endAt).getTime();

  if (ended) {
    return (
      <span className={`${size === "md" ? "text-lg" : "text-sm"} font-bold text-red-500`}>
        Đã kết thúc
      </span>
    );
  }

  return (
    <div className="flex items-end gap-1">
      <Block value={d.days} label="Ngày" size={size} />
      <Block value={d.hours} label="Giờ" size={size} />
      <Block value={d.minutes} label="Phút" size={size} />
      <Block value={d.seconds} label="Giây" size={size} />
    </div>
  );
}
