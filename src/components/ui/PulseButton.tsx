"use client";

import { cn } from "@/lib/utils";
import type { ReactNode, ButtonHTMLAttributes } from "react";

interface PulseButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "danger" | "ghost" | "success" | "warning";
  size?: "sm" | "md" | "lg";
  icon?: ReactNode;
  loading?: boolean;
  children: ReactNode;
}

const variantMap = {
  primary: "bg-blue-600 hover:bg-blue-500 text-white border border-blue-500/50 shadow-blue-500/20",
  danger: "bg-red-600 hover:bg-red-500 text-white border border-red-500/50 shadow-red-500/20",
  ghost: "bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10",
  success: "bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500/50 shadow-emerald-500/20",
  warning: "bg-amber-600 hover:bg-amber-500 text-white border border-amber-500/50 shadow-amber-500/20",
};

const sizeMap = {
  sm: "text-xs px-2.5 py-1.5 gap-1.5",
  md: "text-sm px-4 py-2 gap-2",
  lg: "text-base px-5 py-2.5 gap-2.5",
};

export function PulseButton({
  variant = "primary",
  size = "md",
  icon,
  loading,
  children,
  className,
  disabled,
  ...props
}: PulseButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-medium",
        "transition-all duration-200 shadow-lg",
        "disabled:opacity-40 disabled:cursor-not-allowed",
        "active:scale-[0.97]",
        variantMap[variant],
        sizeMap[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
