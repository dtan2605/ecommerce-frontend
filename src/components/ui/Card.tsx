import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: boolean;
  hover?: boolean;
}

export function Card({ children, className, padding = true, hover = false }: CardProps) {
  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-gray-100 shadow-sm",
        padding && "p-4",
        hover && "hover:shadow-md hover:border-gray-200 transition-all duration-200",
        className
      )}
    >
      {children}
    </div>
  );
}
