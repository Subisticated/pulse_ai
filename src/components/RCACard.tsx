"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { PulseButton } from "@/components/ui/PulseButton";
import { cn } from "@/lib/utils";
import { fetchRCA } from "@/lib/api";
import type { Incident, RCAData } from "@/lib/types";
import { Brain, ChevronDown, ChevronUp, RefreshCw, AlertTriangle, CheckCircle2, Lightbulb } from "lucide-react";

interface RCACardProps {
  incident: Incident;
}

export function RCACard({ incident }: RCACardProps) {
  const [rca, setRca] = useState<RCAData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const handleFetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRCA(incident.id);
      setRca(res.rca);
      setExpanded(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const confidencePct = rca ? Math.round(rca.confidence * 100) : 0;

  return (
    <GlassCard className="overflow-hidden" glow={rca ? "purple" : "none"}>
      <div
        className="flex items-center justify-between p-3 gap-2 cursor-pointer select-none"
        onClick={() => rca && setExpanded(e => !e)}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-lg bg-violet-500/15 flex items-center justify-center shrink-0">
            <Brain className="w-4 h-4 text-violet-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-zinc-200 truncate">AI Root Cause Analysis</p>
            <p className="text-[10px] text-zinc-500 truncate">{incident.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {rca && (
            <span className="text-xs font-mono text-violet-400">{confidencePct}%</span>
          )}
          {!rca && (
            <PulseButton
              variant="ghost"
              size="sm"
              loading={loading}
              onClick={(e) => { e.stopPropagation(); handleFetch(); }}
              icon={<Brain className="w-3.5 h-3.5" />}
              className="shrink-0"
            >
              Analyze
            </PulseButton>
          )}
          {rca && (expanded ? <ChevronUp className="w-4 h-4 text-zinc-500" /> : <ChevronDown className="w-4 h-4 text-zinc-500" />)}
        </div>
      </div>

      {error && (
        <div className="px-4 pb-3">
          <p className="text-xs text-red-400">{error}</p>
        </div>
      )}

      <AnimatePresence>
        {expanded && rca && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="p-4 space-y-4">
              {/* Confidence bar */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-500">AI Confidence</span>
                  <span className="text-violet-400 font-mono">{confidencePct}%</span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${confidencePct}%` }}
                    transition={{ delay: 0.1, duration: 0.6 }}
                  />
                </div>
              </div>

              {/* Root Cause */}
              <div className="flex gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-zinc-500 mb-0.5">Root Cause</p>
                  <p className="text-sm text-zinc-200">{rca.probableRootCause}</p>
                </div>
              </div>

              {/* Evidence */}
              {rca.evidence.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 mb-2">Evidence</p>
                  <div className="space-y-1">
                    {rca.evidence.map((ev, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-zinc-400">
                        <span className="w-4 h-4 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-500 shrink-0">{i + 1}</span>
                        {ev}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Fix */}
              <div className="flex gap-2 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                <Lightbulb className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-emerald-400 mb-0.5">Suggested Fix</p>
                  <p className="text-xs text-zinc-300">{rca.suggestedFix}</p>
                </div>
              </div>

              <PulseButton
                variant="ghost"
                size="sm"
                icon={<RefreshCw className="w-3 h-3" />}
                onClick={handleFetch}
                loading={loading}
                className="w-full"
              >
                Re-analyze
              </PulseButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}
