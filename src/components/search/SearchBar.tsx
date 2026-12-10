"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { searchApi } from "@/lib/api";
import type { AutocompleteSuggestion } from "@/types";

interface SearchBarProps {
  className?: string;
  placeholder?: string;
  initialValue?: string;
  mobile?: boolean;
}

export function SearchBar({
  className = "",
  placeholder = "Tìm sản phẩm...",
  initialValue = "",
  mobile = false,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    try {
      const result = await searchApi.autocomplete(q.trim(), 8);
      setSuggestions(result.suggestions);
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(query);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, fetchSuggestions]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowDropdown(false);
    const q = query.trim();
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    }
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

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => {
            if (suggestions.length > 0 || query.trim().length >= 2) {
              setShowDropdown(true);
            }
          }}
          placeholder={placeholder}
          className={`w-full h-10 pl-10 pr-4 rounded-lg bg-surface-100 border-0 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
            mobile ? "" : ""
          }`}
        />
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
              setShowDropdown(false);
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </form>

      {showDropdown && (suggestions.length > 0 || loading) && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50 max-h-80 overflow-y-auto"
        >
          {loading && (
            <div className="px-4 py-2 text-sm text-text-secondary">Đang tìm...</div>
          )}
          {!loading && suggestions.length === 0 && query.trim().length >= 2 && (
            <div className="px-4 py-2 text-sm text-text-secondary">Không tìm thấy gợi ý</div>
          )}
          {suggestions.map((s, i) => (
            <button
              key={`${s.id}-${i}`}
              onClick={() => handleSuggestionClick(s)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-surface-100 transition-colors text-left"
            >
              <svg
                className="w-4 h-4 text-text-secondary shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <span className="text-text-primary truncate">{s.text}</span>
              {s.type === "product" && (
                <span className="ml-auto text-xs text-text-secondary shrink-0">Sản phẩm</span>
              )}
            </button>
          ))}
          {suggestions.length > 0 && (
            <button
              onClick={handleSubmit}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-primary font-medium hover:bg-surface-100 transition-colors border-t border-gray-100 mt-1 pt-2"
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              Xem tất cả kết quả cho &quot;{query}&quot;
            </button>
          )}
        </div>
      )}
    </div>
  );
}
