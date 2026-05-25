"use client";

import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";
import { GlassCard } from "@/components/ui/GlassCard";
import { cn, formatMs, formatNumber, formatTime } from "@/lib/utils";
import type { Metrics, Incident } from "@/lib/types";
import { Activity, AlertTriangle, Clock, Zap, TrendingUp, TrendingDown } from "lucide-react";

interface RightPanelProps {
  metrics: Metrics | null;
  incidents: Incident[];
}

interface MetricCardProps {
  label: string;
  value: string;
  trend?: "up" | "down" | "neutral";
  trendBad?: boolean; // if true, up = bad
  icon: React.ReactNode;
  color: string;
  subValue?: string;
}

function MetricCard({ label, value, trend, trendBad, icon, color, subValue }: MetricCardProps) {
  const trendUp = trend === "up";
  const isGood = trendBad ? !trendUp : trendUp;
  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-2">
        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", `bg-${color}-500/15`)}>
          <span className={`text-${color}-400`}>{icon}</span>
        </div>
        {trend && trend !== "neutral" && (
          <span className={cn("text-xs flex items-center gap-0.5", isGood ? "text-emerald-400" : "text-red-400")}>
            {trendUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-zinc-100 font-mono leading-tight">{value}</div>
      {subValue && <div className="text-xs text-zinc-500 mt-0.5">{subValue}</div>}
      <div className="text-xs text-zinc-500 mt-1">{label}</div>
    </GlassCard>
  );
}

function CustomTooltip({ active, payload, label, formatter }: {
  active?: boolean;
  payload?: { value: number; color: string }[];
  label?: string;
  formatter?: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-zinc-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="font-mono font-medium" style={{ color: p.color }}>
          {formatter ? formatter(p.value) : p.value.toFixed(1)}
        </p>
      ))}
    </div>
  );
}

export function RightPanel({ metrics, incidents }: RightPanelProps) {
  const activeIncidents = incidents.filter(i => i.status === "active");
  const criticalCount = activeIncidents.filter(i => i.severity === "critical").length;

  // Shape chart data
  const latencyData = (metrics?.latencySeries ?? []).slice(-20).map(p => ({
    t: new Date(p.t).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }),
    value: Math.round(p.value),
  }));

  const errorData = (metrics?.errorSeries ?? []).slice(-20).map(p => ({
    t: new Date(p.t).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }),
    value: parseFloat(p.value.toFixed(2)),
  }));

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-2">
        <MetricCard
          label="Requests/sec"
          value={metrics ? formatNumber(metrics.rps, 1) : "—"}
          subValue={metrics ? `${formatNumber(metrics.requestsLastHour)} last hour` : undefined}
          icon={<Activity className="w-4 h-4" />}
          color="blue"
          trend="neutral"
        />
        <MetricCard
          label="Error Rate"
          value={metrics ? `${metrics.errorRate.toFixed(1)}%` : "—"}
          subValue={metrics ? `${metrics.errorsLastHour} errors/hr` : undefined}
          icon={<AlertTriangle className="w-4 h-4" />}
          color="red"
          trendBad
          trend={metrics && metrics.errorRate > 5 ? "up" : "down"}
        />
        <MetricCard
          label="Avg Latency"
          value={metrics ? formatMs(metrics.avgLatencyMs) : "—"}
          subValue={metrics ? `p95: ${formatMs(metrics.p95LatencyMs)}` : undefined}
          icon={<Clock className="w-4 h-4" />}
          color="amber"
          trend="neutral"
        />
        <MetricCard
          label="Active Incidents"
          value={String(activeIncidents.length)}
          subValue={criticalCount > 0 ? `${criticalCount} critical` : "All clear"}
          icon={<Zap className="w-4 h-4" />}
          color={criticalCount > 0 ? "red" : "emerald"}
          trendBad
          trend={activeIncidents.length > 0 ? "up" : "down"}
        />
      </div>

      {/* Latency Chart */}
      <GlassCard className="p-4 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">Latency (ms)</h3>
          <span className="text-xs text-zinc-600">1-min buckets</span>
        </div>
        <ResponsiveContainer width="100%" height={110}>
          <AreaChart data={latencyData} margin={{ top: 5, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="latGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
            <XAxis dataKey="t" tick={{ fontSize: 9, fill: "#52525b" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 9, fill: "#52525b" }} tickLine={false} axisLine={false} width={30} />
            <Tooltip content={<CustomTooltip formatter={(v) => `${v}ms`} />} />
            <Area type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={1.5} fill="url(#latGrad)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </GlassCard>

      {/* Error Rate Chart */}
      <GlassCard className="p-4 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">Error Rate (%)</h3>
          <span className="text-xs text-zinc-600">1-min buckets</span>
        </div>
        <ResponsiveContainer width="100%" height={110}>
          <AreaChart data={errorData} margin={{ top: 5, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="errGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
            <XAxis dataKey="t" tick={{ fontSize: 9, fill: "#52525b" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 9, fill: "#52525b" }} tickLine={false} axisLine={false} width={30} />
            <Tooltip content={<CustomTooltip formatter={(v) => `${v}%`} />} />
            <Area type="monotone" dataKey="value" stroke="#ef4444" strokeWidth={1.5} fill="url(#errGrad)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </GlassCard>

      {/* Critical Alerts */}
      {criticalCount > 0 && (
        <GlassCard className="p-3" glow="red">
          <div className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">
            🚨 Critical Alerts ({criticalCount})
          </div>
          <div className="space-y-2">
            {activeIncidents.filter(i => i.severity === "critical").slice(0, 3).map(inc => (
              <div key={inc.id} className="flex items-start gap-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0 animate-pulse" />
                <div>
                  <p className="text-zinc-200 font-medium">{inc.title}</p>
                  <p className="text-zinc-500">{inc.service} · {formatTime(inc.startTime)}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
