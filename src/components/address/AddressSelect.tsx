"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { getProvinces, getWards } from "@/lib/address-data";

interface AddressSelectProps {
  province: string;
  ward: string;
  onProvinceChange: (province: string) => void;
  onWardChange: (ward: string) => void;
  className?: string;
}

const SELECT_CLASSES = cn(
  "w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-text-primary placeholder-gray-400",
  "transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary",
  "border-gray-300 hover:border-gray-400 disabled:bg-gray-50 disabled:cursor-not-allowed"
);

export default function AddressSelect({
  province,
  ward,
  onProvinceChange,
  onWardChange,
  className,
}: AddressSelectProps) {
  const provinces = useMemo(() => getProvinces(), []);
  const wards = useMemo(() => (province ? getWards(province) : []), [province]);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (province && ward && !wards.includes(ward)) {
      onWardChange("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [province, wards]);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-text-primary">Tỉnh/Thành phố</label>
        <select
          value={province}
          onChange={(e) => {
            onProvinceChange(e.target.value);
            setTouched(true);
          }}
          className={SELECT_CLASSES}
        >
          <option value="">-- Chọn tỉnh/thành phố --</option>
          {provinces.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-text-primary">Phường/Xã</label>
        <select
          value={ward}
          onChange={(e) => {
            onWardChange(e.target.value);
            setTouched(true);
          }}
          className={cn(SELECT_CLASSES, !province && "bg-gray-50")}
          disabled={!province}
        >
          <option value="">{province ? "-- Chọn phường/xã --" : "-- Chọn tỉnh/thành phố trước --"}</option>
          {wards.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
        {touched && (!province || (province && !ward)) && (
          <p className="text-xs text-red-500">Vui lòng chọn tỉnh/thành phố và phường/xã</p>
        )}
      </div>
    </div>
  );
}
