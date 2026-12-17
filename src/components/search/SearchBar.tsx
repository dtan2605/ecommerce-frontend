"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { searchApi } from "@/lib/api";
import { fallbackAutocomplete } from "@/lib/catalog-search";
import { Icon } from "@/components/ui/Icon";
import type { AutocompleteSuggestion } from "@/types";

/** Once the search autocomplete endpoint fails, skip it for the session. */
let autocompleteServiceDown = false;

interface SearchBarProps {
  className?: string;
  placeholder?: string;
  initialValue?: string;
  /** "header" sits on the brand-colored header; "default" is for white pages. */
  variant?: "default" | "header";
  mobile?: boolean;
}

export function SearchBar({
  className = "",
  placeholder = "Tìm sản phẩm, thương hiệu...",
  initialValue = "",
  variant = "header",
  mobile = false,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let remote: AutocompleteSuggestion[] = [];
    if (!autocompleteServiceDown) {
      try {
        const result = await searchApi.autocomplete(q.trim(), 8);
        remote = result.suggestions || [];
      } catch {
        autocompleteServiceDown = true;
      }
    }
    if (remote.length > 0) {
      setSuggestions(remote);
    } else {
      try {
        setSuggestions(await fallbackAutocomplete(q.trim(), 8));
      } catch {
        setSuggestions([]);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSuggestions(query);
    }, 280);
    return () => clearTimeout(timer);
  }, [query, fetchSuggestions]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setShowDropdown(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const submit = (raw?: string) => {
    const q = (raw ?? query).trim();
    setShowDropdown(false);
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
      inputRef.current?.blur();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit();
  };

  const handleSuggestionClick = (suggestion: AutocompleteSuggestion) => {
    setShowDropdown(false);
    if (suggestion.id) {
      router.push(`/products/${suggestion.id}`);
    } else if (suggestion.text) {
      setQuery(suggestion.text);
      router.push(`/search?q=${encodeURIComponent(suggestion.text)}`);
    }
  };

  const showPanel = showDropdown && query.trim().length >= 2;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        onSubmit={handleSubmit}
        role="search"
        className={`flex h-10 items-stretch overflow-hidden rounded-sm bg-white transition-shadow ${
          variant === "default" ? "border border-surface-300 focus-within:border-primary" : ""
        }`}
      >
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => {
              if (query.trim().length >= 2) setShowDropdown(true);
            }}
            placeholder={placeholder}
            aria-label="Tìm kiếm sản phẩm"
            enterKeyHint="search"
            className="h-full w-full bg-transparent pl-3 pr-8 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Xóa từ khóa"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
                setShowDropdown(false);
                inputRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-100 hover:text-ink-primary"
            >
              <Icon name="close" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="flex shrink-0 items-center justify-center gap-1.5 bg-primary px-3 text-white transition-colors hover:bg-primary-600 sm:px-5"
        >
          <Icon name="search" className="h-4.5 w-4.5 h-[18px] w-[18px]" strokeWidth={2.1} />
          {!mobile && variant === "default" && <span className="hidden text-sm font-medium sm:inline">Tìm kiếm</span>}
        </button>
      </form>

      {showPanel && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-sm border border-surface-200 bg-white text-ink-primary shadow-pop">
          {loading && suggestions.length === 0 && (
            <div className="flex items-center gap-2 px-3 py-2.5 text-sm text-ink-secondary">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-surface-300 border-t-primary" />
              Đang tìm gợi ý...
            </div>
          )}
          {!loading && suggestions.length === 0 && (
            <div className="px-3 py-2.5 text-sm text-ink-secondary">
              Không có gợi ý cho &ldquo;{query.trim()}&rdquo;
            </div>
          )}
          {suggestions.map((s, i) => (
            <button
              key={`${s.id ?? s.text}-${i}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSuggestionClick(s)}
              className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors hover:bg-surface-50"
            >
              <Icon
                name={s.type === "product" ? "package" : "search"}
                className="h-4 w-4 shrink-0 text-ink-muted"
              />
              <span className="truncate">{s.text}</span>
              {s.type === "product" && (
                <span className="ml-auto shrink-0 rounded-sm bg-surface-100 px-1.5 py-0.5 text-[11px] text-ink-secondary">
                  Sản phẩm
                </span>
              )}
            </button>
          ))}
          {suggestions.length > 0 && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => submit()}
              className="flex w-full items-center gap-2 border-t border-surface-100 px-3 py-2.5 text-left text-sm font-medium text-primary transition-colors hover:bg-primary-50"
            >
              <Icon name="search" className="h-4 w-4 shrink-0" />
              Xem tất cả kết quả cho &ldquo;{query.trim()}&rdquo;
            </button>
          )}
        </div>
      )}
    </div>
  );
}
