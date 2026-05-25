"use client";

import { cn } from "@/lib/utils";

interface StatusDotProps {
  status: "online" | "offline" | "degraded" | "warning";
  label?: string;
  className?: string;
  size?: "sm" | "md";
}

const dotColor = {
  online: "bg-emerald-400 shadow-emerald-400/50",
  offline: "bg-red-400 shadow-red-400/50",
  degraded: "bg-amber-400 shadow-amber-400/50",
  warning: "bg-amber-400 shadow-amber-400/50",
};

const labelColor = {
  online: "text-emerald-400",
  offline: "text-red-400",
  degraded: "text-amber-400",
  warning: "text-amber-400",
};

export function StatusDot({ status, label, className, size = "md" }: StatusDotProps) {
  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <span className="relative flex">
        <span
          className={cn(
            "rounded-full shadow-lg",
            status === "online" ? "animate-ping absolute inline-flex opacity-50" : "",
            size === "sm" ? "h-2 w-2" : "h-2.5 w-2.5",
            dotColor[status]
          )}
        />
        <span
          className={cn(
            "relative inline-flex rounded-full",
            size === "sm" ? "h-2 w-2" : "h-2.5 w-2.5",
            dotColor[status]
          )}
        />
      </span>
      {label && (
        <span className={cn("text-sm font-medium", labelColor[status])}>
          {label}
        </span>
      )}
    </div>
  );
}
