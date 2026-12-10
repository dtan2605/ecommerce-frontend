"use client";

import { useState, useRef } from "react";
import { catalogApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  value?: string;
  onChange: (url: string) => void;
  accept?: string;
  label?: string;
  multiple?: boolean;
  values?: string[];
  onValuesChange?: (urls: string[]) => void;
}

export function FileUpload({ value, onChange, accept = "image/*", label }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await catalogApi.uploadFile(file);
      onChange(url);
    } catch {
      alert("Tải file thất bại");
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-medium text-text-primary">{label}</label>}
      <div className="flex items-start gap-3">
        {value && (
          <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-200 shrink-0">
            <img src={value} alt="preview" className="w-full h-full object-cover" />
            <button type="button" onClick={() => onChange("")}
              className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center">
              ✕
            </button>
          </div>
        )}
        <label className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 cursor-pointer",
          "hover:border-primary hover:bg-primary/5 transition-colors text-sm text-text-secondary",
          uploading && "opacity-50 pointer-events-none"
        )}>
          {uploading ? "Đang tải..." : "Chọn file"}
          <input ref={inputRef} type="file" accept={accept} onChange={handleFile} className="hidden" />
        </label>
      </div>
    </div>
  );
}

export function MultiFileUpload({ values = [], onValuesChange, accept = "image/*", label }: {
  values?: string[];
  onValuesChange?: (urls: string[]) => void;
  accept?: string;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) {
        const url = await catalogApi.uploadFile(f);
        urls.push(url);
      }
      onValuesChange?.([...values, ...urls]);
    } catch {
      alert("Tải file thất bại");
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function isVideo(url: string) {
    return /\.(mp4|webm|ogg|mov)$/i.test(url.split("?")[0]);
  }

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-medium text-text-primary">{label}</label>}
      <div className="flex flex-wrap gap-3">
        {values.map((url, i) => (
          <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-200">
            {isVideo(url) ? (
              <video src={url} controls className="w-full h-full object-cover bg-black" />
            ) : (
              <img src={url} alt={`preview ${i}`} className="w-full h-full object-cover" />
            )}
            <button type="button" onClick={() => onValuesChange?.(values.filter((_, idx) => idx !== i))}
              className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center">
              ✕
            </button>
          </div>
        ))}
        <label className={cn(
          "flex items-center justify-center w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 cursor-pointer",
          "hover:border-primary hover:bg-primary/5 transition-colors text-sm text-text-secondary",
          uploading && "opacity-50 pointer-events-none"
        )}>
          {uploading ? "..." : "+"}
          <input ref={inputRef} type="file" accept={accept} multiple onChange={handleFiles} className="hidden" />
        </label>
      </div>
    </div>
  );
}
