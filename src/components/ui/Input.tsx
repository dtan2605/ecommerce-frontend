"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[13px] font-medium text-ink-primary">
            {label}
            {props.required && <span className="ml-0.5 text-primary">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "h-10 w-full rounded border bg-white px-3 text-sm text-ink-primary placeholder:text-ink-muted",
            "transition-colors duration-150",
            "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15",
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
              : "border-surface-300 hover:border-gray-400",
            "disabled:cursor-not-allowed disabled:bg-surface-100 disabled:text-ink-secondary",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        {helperText && !error && (
          <p className="text-xs text-ink-secondary">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
