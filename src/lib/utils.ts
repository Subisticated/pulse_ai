import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  } catch {
    return isoString;
  }
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatNumber(n: number, decimals = 1): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(decimals)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(decimals)}K`;
  return n.toFixed(decimals);
}

export function severityColor(severity: string): string {
  switch (severity) {
    case "critical": return "text-red-400";
    case "medium": return "text-amber-400";
    case "low": return "text-blue-400";
    default: return "text-zinc-400";
  }
}

export function severityBg(severity: string): string {
  switch (severity) {
    case "critical": return "bg-red-500/10 border-red-500/30";
    case "medium": return "bg-amber-500/10 border-amber-500/30";
    case "low": return "bg-blue-500/10 border-blue-500/30";
    default: return "bg-zinc-800 border-zinc-700";
  }
}

export function statusColor(status: string): string {
  switch (status) {
    case "healthy": return "text-emerald-400";
    case "degraded": return "text-amber-400";
    case "critical": return "text-red-400";
    default: return "text-zinc-400";
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "https://pulse-backend-production-817f.up.railway.app";

export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? "wss://pulse-backend-production-817f.up.railway.app/ws";
