"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { cn, formatTime } from "@/lib/utils";
import type { AgentThought, ToolExecution, ThoughtType } from "@/lib/types";
import { Bot, CheckCircle2, Circle, AlertCircle, Wrench, Lightbulb, Zap, RefreshCcw, ChevronDown, ChevronUp, Terminal, ShieldAlert } from "lucide-react";

interface CenterPanelProps {
  thoughts: AgentThought[];
  tools: ToolExecution[];
  agentMode: string;
  isAwaitingApproval?: boolean;
  onApprove?: () => void;
}

const thoughtConfig: Record<ThoughtType, { icon: React.ReactNode; color: string; bg: string; label: string }> = {
  monitoring: { icon: <Circle className="w-3.5 h-3.5" />, color: "text-zinc-400", bg: "bg-zinc-400/10", label: "Monitoring" },
  detection: { icon: <AlertCircle className="w-3.5 h-3.5" />, color: "text-red-400", bg: "bg-red-400/10", label: "Detection" },
  tool_call: { icon: <Wrench className="w-3.5 h-3.5" />, color: "text-blue-400", bg: "bg-blue-400/10", label: "Tool" },
  reasoning: { icon: <Lightbulb className="w-3.5 h-3.5" />, color: "text-violet-400", bg: "bg-violet-400/10", label: "Reasoning" },
  decision: { icon: <Zap className="w-3.5 h-3.5" />, color: "text-amber-400", bg: "bg-amber-400/10", label: "Decision" },
  action: { icon: <CheckCircle2 className="w-3.5 h-3.5" />, color: "text-emerald-400", bg: "bg-emerald-400/10", label: "Action" },
  recovery: { icon: <RefreshCcw className="w-3.5 h-3.5" />, color: "text-teal-400", bg: "bg-teal-400/10", label: "Recovery" },
  info: { icon: <Circle className="w-3.5 h-3.5" />, color: "text-zinc-400", bg: "bg-zinc-400/10", label: "Info" },
};

function ThinkingDots() {
  return (
    <div className="flex items-center gap-1 px-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-blue-400"
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.1, 0.8] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </div>
  );
}

function ToolBadge({ tool }: { tool: ToolExecution }) {
  const [expanded, setExpanded] = useState(false);
  const hasOutput = !!tool.result;

  return (
    <div className="flex flex-col gap-1">
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => hasOutput && setExpanded(!expanded)}
        className={cn(
          "flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-mono select-none transition-all",
          hasOutput ? "cursor-pointer hover:bg-white/[0.04]" : "",
          tool.status === "completed" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" :
          tool.status === "failed" ? "bg-red-500/10 border-red-500/30 text-red-300" :
          "bg-blue-500/10 border-blue-500/30 text-blue-300"
        )}
      >
        <div className="flex items-center gap-2">
          {tool.status === "running" ? (
            <span className="inline-block w-3.5 h-3.5 border border-blue-400 border-t-transparent rounded-full animate-spin" />
          ) : tool.status === "completed" ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
          )}
          <span className="text-zinc-200 font-semibold">{tool.name}</span>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex flex-col items-end gap-0.5 text-[11px]">
            <span className={cn(
              "font-medium",
              tool.status === "completed" ? "text-emerald-400" :
              tool.status === "failed" ? "text-red-400" : "text-blue-400"
            )}>
              {tool.status === "running" ? "Running..." :
               tool.status === "completed" ? `Completed: ${tool.durationMs}ms` : "Failed"}
            </span>
            {tool.result && !expanded && (
              <span className="text-zinc-500 max-w-[200px] truncate text-[10px]">
                {tool.result.split("\n")[0]}
              </span>
            )}
          </div>
          {hasOutput && (
            <div className="text-zinc-500 hover:text-zinc-300 shrink-0">
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </div>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {expanded && tool.result && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="bg-black/50 border border-white/5 rounded-lg p-2.5 font-mono text-[11px] leading-relaxed text-zinc-300 whitespace-pre-wrap flex gap-2">
              <Terminal className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
              <div className="flex-1 overflow-x-auto select-text scrollbar-thin">
                {tool.result}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CenterPanel({ thoughts, tools, agentMode, isAwaitingApproval, onApprove }: CenterPanelProps) {
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [thoughts.length]);

  const isThinking = agentMode === "investigating" || agentMode === "remediating" || agentMode === "demo";

  return (
    <div className="flex flex-col gap-3 h-full min-h-0">
      {/* Header */}
      <GlassCard className="p-4" glow={isThinking ? "blue" : "none"}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              isThinking ? "bg-blue-500/20" : "bg-zinc-800"
            )}>
              <Bot className={cn("w-4.5 h-4.5", isThinking ? "text-blue-400" : "text-zinc-400")} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">Agent Activity Feed</h2>
              <p className="text-xs text-zinc-500">Real-time AI reasoning & actions</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isThinking && <ThinkingDots />}
            <span className={cn(
              "text-xs px-2 py-1 rounded-full font-medium",
              isThinking ? "bg-blue-500/20 text-blue-300" : "bg-zinc-800 text-zinc-400"
            )}>
              {agentMode === "idle" ? "Idle" :
               agentMode === "demo" ? "Demo Running" :
               agentMode === "investigating" ? "Investigating" : "Remediating"}
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Tool Executions */}
      {tools.length > 0 && (
        <GlassCard className="p-3">
          <div className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-2">
            Tool Executions
          </div>
          <div className="flex flex-col gap-1.5">
            <AnimatePresence mode="popLayout">
              {tools.map((tool) => (
                <ToolBadge key={tool.id} tool={tool} />
              ))}
            </AnimatePresence>
          </div>
        </GlassCard>
      )}

      {/* Thoughts Feed */}
      <GlassCard className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="p-3 border-b border-white/5 flex items-center justify-between shrink-0">
          <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Thought Stream</span>
          <span className="text-xs text-zinc-600">{thoughts.length} entries</span>
        </div>

        <div
          ref={feedRef}
          className="flex-1 overflow-y-auto p-3 space-y-2 scroll-smooth"
          style={{ scrollbarWidth: "thin", scrollbarColor: "#3f3f46 transparent" }}
        >
          <AnimatePresence>
            {isAwaitingApproval && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-xl mb-3 flex flex-col items-start gap-3 shadow-lg shadow-amber-500/2"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5 animate-pulse">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 select-none">
                      Operator Decision Required (HITL)
                    </h4>
                    <p className="text-[11px] text-zinc-300 leading-relaxed mt-0.5">
                      SRE Agent is proposing: <strong>Scale database connection limits to 500</strong> & <strong>Auto-recover connection pool</strong> to resolve the current checkout degradation.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 w-full">
                  <button
                    onClick={onApprove}
                    className="flex-1 text-[10px] py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 rounded-lg font-bold transition-all flex items-center justify-center gap-1 cursor-pointer select-none"
                  >
                    Approve SRE Auto-Remediation Plan
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {thoughts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <Bot className="w-8 h-8 text-zinc-700 mb-3" />
              <p className="text-sm text-zinc-600">Agent is monitoring...</p>
              <p className="text-xs text-zinc-700 mt-1">Trigger a scenario or run the autonomous demo to see real-time reasoning</p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {thoughts.map((thought) => {
                const cfg = thoughtConfig[thought.type] ?? thoughtConfig.info;
                return (
                  <motion.div
                    key={thought.id}
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex gap-2.5 group"
                  >
                    <div className={cn("w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5", cfg.bg, cfg.color)}>
                      {cfg.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={cn("text-xs font-medium", cfg.color)}>{cfg.label}</span>
                        {thought.confidence !== undefined && (
                          <span className="text-xs text-violet-400 font-mono">
                            {Math.round(thought.confidence * 100)}% confidence
                          </span>
                        )}
                        {thought.durationMs !== undefined && (
                          <span className="text-xs text-zinc-600 font-mono">{thought.durationMs}ms</span>
                        )}
                        <span className="text-xs text-zinc-700 ml-auto font-mono">
                          {formatTime(thought.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-300 leading-relaxed">{thought.message}</p>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
