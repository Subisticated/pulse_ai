"use client";

import { GlassCard } from "@/components/ui/GlassCard";
import { StatusDot } from "@/components/ui/StatusDot";
import { PulseButton } from "@/components/ui/PulseButton";
import {
  Zap, AlertTriangle, Clock, Shield, GitBranch,
  Play, Square, Bot, ShieldAlert
} from "lucide-react";
import type { ChaosScenario } from "@/lib/types";

interface LeftPanelProps {
  backendOnline: boolean;
  agentMode: string;
  autoRemediation: boolean;
  isDemoRunning: boolean;
  onTrigger: (scenario: ChaosScenario) => void;
  onStartDemo: () => void;
  onStopDemo: () => void;
  onToggleRemediation: () => void;
  onOpenCommandCenter?: () => void;
}

const scenarios: { id: ChaosScenario; label: string; icon: React.ReactNode; variant: "ghost" | "danger" | "warning" }[] = [
  { id: "normal", label: "Normal Traffic", icon: <Zap className="w-3.5 h-3.5" />, variant: "ghost" },
  { id: "payment_failure", label: "Payment Failure", icon: <AlertTriangle className="w-3.5 h-3.5" />, variant: "danger" },
  { id: "latency_spike", label: "Latency Spike", icon: <Clock className="w-3.5 h-3.5" />, variant: "warning" },
  { id: "auth_storm", label: "Auth Storm", icon: <Shield className="w-3.5 h-3.5" />, variant: "warning" },
  { id: "cascade_failure", label: "Cascade Failure", icon: <GitBranch className="w-3.5 h-3.5" />, variant: "danger" },
];

export function LeftPanel({
  backendOnline,
  agentMode,
  autoRemediation,
  isDemoRunning,
  onTrigger,
  onStartDemo,
  onStopDemo,
  onToggleRemediation,
  onOpenCommandCenter,
}: LeftPanelProps) {
  return (
    <div className="flex flex-col gap-3 h-full">
      {/* System Status */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-6 h-6 rounded-md bg-blue-500/20 flex items-center justify-center">
            <Bot className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <h2 className="text-sm font-semibold text-zinc-200">System Status</h2>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">Agent</span>
            <StatusDot
              status={agentMode === "idle" ? "online" : agentMode === "demo" ? "degraded" : "online"}
              label={agentMode === "idle" ? "Online" : agentMode.charAt(0).toUpperCase() + agentMode.slice(1)}
              size="sm"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">Backend</span>
            <StatusDot
              status={backendOnline ? "online" : "offline"}
              label={backendOnline ? "Healthy" : "Offline"}
              size="sm"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">Monitoring</span>
            <StatusDot status="online" label="Active" size="sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">Auto-Remediation</span>
            <button
              onClick={onToggleRemediation}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                autoRemediation ? "bg-emerald-500" : "bg-zinc-700"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  autoRemediation ? "translate-x-4.5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
          {onOpenCommandCenter && (
            <div className="pt-2 border-t border-zinc-800/40">
              <button
                onClick={onOpenCommandCenter}
                className="w-full text-[11px] py-1.5 bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700/50 text-zinc-300 hover:text-white rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                Incidents Command Center 🚨
              </button>
            </div>
          )}
        </div>
      </GlassCard>

      {/* Scenario Triggers */}
      <GlassCard className="p-4 flex-1">
        <h2 className="text-sm font-semibold text-zinc-200 mb-1">Test Scenarios</h2>
        <p className="text-xs text-zinc-500 mb-3">Trigger chaos · Agent responds autonomously</p>

        <div className="flex flex-col gap-2">
          {scenarios.map((s) => (
            <PulseButton
              key={s.id}
              variant={s.variant}
              size="sm"
              icon={s.icon}
              onClick={() => onTrigger(s.id)}
              disabled={isDemoRunning}
              className="w-full justify-start"
            >
              {s.label}
            </PulseButton>
          ))}
        </div>
      </GlassCard>

      {/* Judge Mode */}
      <GlassCard className="p-4" glow={isDemoRunning ? "blue" : "none"}>
        <div className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wider">Judge Mode ⭐</div>
        <p className="text-xs text-zinc-400 mb-3 leading-relaxed">
          Full autonomous demo: normal → failure → detection → remediation → recovery in ~90 seconds.
        </p>
        {isDemoRunning ? (
          <PulseButton
            variant="danger"
            size="sm"
            icon={<Square className="w-3.5 h-3.5" />}
            onClick={onStopDemo}
            className="w-full"
          >
            Stop Demo
          </PulseButton>
        ) : (
          <PulseButton
            variant="primary"
            size="sm"
            icon={<Play className="w-3.5 h-3.5" />}
            onClick={onStartDemo}
            className="w-full bg-gradient-to-r from-blue-600 to-violet-600 border-blue-500/50 hover:from-blue-500 hover:to-violet-500"
          >
            Start Autonomous Demo
          </PulseButton>
        )}
      </GlassCard>
    </div>
  );
}
