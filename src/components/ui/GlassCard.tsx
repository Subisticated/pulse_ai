"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface GlassCardProps {
  className?: string;
  children: ReactNode;
  glow?: "red" | "amber" | "emerald" | "blue" | "purple" | "none";
  onClick?: () => void;
}

const glowMap = {
  red: "shadow-red-500/20 border-red-500/20",
  amber: "shadow-amber-500/20 border-amber-500/20",
  emerald: "shadow-emerald-500/20 border-emerald-500/20",
  blue: "shadow-blue-500/20 border-blue-500/20",
  purple: "shadow-purple-500/20 border-purple-500/20",
  none: "border-white/5",
};

export function GlassCard({ className, children, glow = "none", onClick }: GlassCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl border bg-white/[0.03] backdrop-blur-sm shadow-lg",
        glowMap[glow],
        onClick && "cursor-pointer hover:bg-white/[0.05] transition-colors",
        className
      )}
    >
      {children}
    </div>
  );
}
