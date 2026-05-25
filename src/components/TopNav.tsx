"use client";

import { StatusDot } from "@/components/ui/StatusDot";
import { cn } from "@/lib/utils";
import type { WSReadyState } from "@/hooks/useWebSocket";
import { Wifi, WifiOff, Zap } from "lucide-react";

interface TopNavProps {
  backendOnline: boolean;
  wsState: WSReadyState;
  activeIncidents: number;
  currentTime: string;
  onOpenCommandCenter?: () => void;
}

export function TopNav({ backendOnline, wsState, activeIncidents, currentTime, onOpenCommandCenter }: TopNavProps) {
  const wsOnline = wsState === "open";

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-white/5 bg-black/30 backdrop-blur-md shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <div>
          <span className="text-base font-bold text-zinc-100 tracking-tight">Pulse</span>
          <span className="text-base font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent"> AI</span>
        </div>
        <span className="text-xs text-zinc-600 font-medium border border-zinc-800 px-2 py-0.5 rounded-full ml-2 select-none">
          Autonomous Monitoring
        </span>
      </div>

      {/* Center — active incident banner / command button */}
      {activeIncidents > 0 ? (
        <button
          onClick={onOpenCommandCenter}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 active:bg-red-500/25 transition-all cursor-pointer shadow-lg shadow-red-500/5 group"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
          <span className="text-xs font-semibold text-red-400 group-hover:text-red-300 transition-colors">
            {activeIncidents} Active Incident{activeIncidents > 1 ? "s" : ""} · Command Center 🚨
          </span>
        </button>
      ) : (
        <button
          onClick={onOpenCommandCenter}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-800/40 hover:bg-zinc-800 border border-zinc-700/30 transition-all cursor-pointer"
        >
          <span className="text-xs font-semibold text-zinc-400 hover:text-zinc-200">
            Open Command Center 🚨
          </span>
        </button>
      )}

      {/* Right — status indicators */}
      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5 text-zinc-500">
          {wsOnline ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-red-400" />
          )}
          <span className={wsOnline ? "text-emerald-400" : "text-red-400"}>
            WS {wsState}
          </span>
        </div>

        <StatusDot
          status={backendOnline ? "online" : "offline"}
          label={backendOnline ? "Backend" : "Offline"}
          size="sm"
        />

        <span className="text-zinc-600 font-mono text-xs tabular-nums select-none">{currentTime}</span>
      </div>
    </header>
  );
}
