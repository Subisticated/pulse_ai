"use client";

import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { cn, formatTime, severityColor, severityBg } from "@/lib/utils";
import type { Incident } from "@/lib/types";
import { CheckCircle2, AlertCircle, Clock, Activity } from "lucide-react";

interface BottomPanelProps {
  incidents: Incident[];
  demoSteps?: { id: string; label: string; description: string; status: "pending" | "active" | "completed" }[];
  demoProgress?: number;
  isDemoRunning?: boolean;
  onResolveIncident?: (id: string) => void;
}

const timelineStages = [
  { key: "incident", label: "Incident", icon: AlertCircle },
  { key: "analysis", label: "Analysis", icon: Activity },
  { key: "action", label: "Action", icon: Clock },
  { key: "recovery", label: "Recovery", icon: Activity },
  { key: "resolved", label: "Resolved", icon: CheckCircle2 },
];

export function BottomPanel({ incidents, demoSteps, demoProgress, isDemoRunning, onResolveIncident }: BottomPanelProps) {
  const recentIncidents = incidents.slice(0, 5);

  return (
    <div className="flex flex-col gap-3">
      {/* Demo Progress Bar */}
      {isDemoRunning && demoSteps && (
        <GlassCard className="p-4" glow="blue">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-zinc-200">Autonomous Demo Progress</h3>
            <span className="text-xs font-mono text-blue-400">{Math.round(demoProgress ?? 0)}%</span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-1.5 bg-zinc-800 rounded-full mb-4 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
              initial={{ width: 0 }}
              animate={{ width: `${demoProgress}%` }}
              transition={{ ease: "easeOut" }}
            />
          </div>

          {/* Steps */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {demoSteps.map((step, idx) => (
              <div key={step.id} className="flex items-center shrink-0">
                <div className={cn(
                  "flex flex-col items-center gap-1 px-3 py-2 rounded-lg text-center min-w-[80px]",
                  step.status === "completed" ? "bg-emerald-500/10 border border-emerald-500/30" :
                  step.status === "active" ? "bg-blue-500/10 border border-blue-500/30" :
                  "bg-zinc-800/50 border border-white/5"
                )}>
                  <span className="text-xs">
                    {step.status === "completed" ? "✓" :
                     step.status === "active" ? (
                       <span className="inline-block w-2.5 h-2.5 border border-blue-400 border-t-transparent rounded-full animate-spin" />
                     ) : `${idx + 1}`}
                  </span>
                  <span className={cn(
                    "text-xs font-medium",
                    step.status === "completed" ? "text-emerald-400" :
                    step.status === "active" ? "text-blue-300" : "text-zinc-600"
                  )}>
                    {step.label}
                  </span>
                </div>
                {idx < demoSteps.length - 1 && (
                  <div className={cn(
                    "w-4 h-px mx-0.5",
                    step.status === "completed" ? "bg-emerald-500/50" : "bg-zinc-700"
                  )} />
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Incident Timeline */}
      <GlassCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-zinc-200">Incident Timeline</h3>
          <span className="text-xs text-zinc-500">{incidents.length} total · {incidents.filter(i => i.status === "active").length} active</span>
        </div>

        {recentIncidents.length === 0 ? (
          <div className="text-center py-6">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm text-zinc-500">No incidents — all systems healthy</p>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-1">
            <AnimatePresence mode="popLayout">
              {recentIncidents.map((incident) => (
                <motion.div
                  key={incident.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={cn(
                    "shrink-0 w-72 rounded-xl border p-4",
                    severityBg(incident.severity)
                  )}
                >
                  {/* Timeline stages */}
                  <div className="flex items-center gap-1 mb-3">
                    {timelineStages.map((stage, i) => {
                      const isResolved = incident.resolved;
                      const isActive = incident.status === "active";
                      let filled = false;
                      if (isResolved) filled = true;
                      else if (isActive) filled = i <= 2; // show up to action

                      return (
                        <div key={stage.key} className="flex items-center">
                          <div className={cn(
                            "w-5 h-5 rounded-full flex items-center justify-center text-xs",
                            filled ? severityColor(incident.severity).replace("text-", "bg-").replace("-400", "-500/20") + " " + severityColor(incident.severity) :
                            "bg-zinc-800 text-zinc-600"
                          )}>
                            {filled ? "✓" : <span className="text-[8px]">{i + 1}</span>}
                          </div>
                          {i < timelineStages.length - 1 && (
                            <div className={cn("w-4 h-px", filled ? "bg-zinc-600" : "bg-zinc-800")} />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="text-xs font-semibold text-zinc-200 leading-tight">{incident.title}</h4>
                    <span className={cn(
                      "shrink-0 text-xs px-1.5 py-0.5 rounded font-medium",
                      incident.severity === "critical" ? "bg-red-500/20 text-red-400" :
                      incident.severity === "medium" ? "bg-amber-500/20 text-amber-400" :
                      "bg-blue-500/20 text-blue-400"
                    )}>
                      {incident.severity}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-400 mb-2 line-clamp-2">{incident.detail}</p>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">{incident.service}</span>
                    <span className="text-zinc-600 font-mono">{formatTime(incident.startTime)}</span>
                  </div>

                  <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between">
                    <span className={cn(
                      "text-xs font-medium",
                      incident.status === "active" ? "text-amber-400" : "text-emerald-400"
                    )}>
                      {incident.status === "active" ? "● Active" : "✓ Resolved"}
                    </span>
                    {incident.status === "active" && onResolveIncident && (
                      <button
                        onClick={() => onResolveIncident(incident.id)}
                        className="text-[10px] px-2 py-0.5 bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/30 text-emerald-300 rounded font-semibold transition-colors shrink-0"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
