"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { PulseButton } from "@/components/ui/PulseButton";
import { formatTime, cn } from "@/lib/utils";
import type { Incident, RCAData } from "@/lib/types";
import { fetchRCA } from "@/lib/api";
import {
  X, AlertTriangle, Bot, Lightbulb, CheckCircle2,
  Zap, ShieldAlert, Cpu, Terminal, ArrowRight, Brain
} from "lucide-react";

interface CommandCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  incidents: Incident[];
  onResolveIncident: (id: string) => void;
  onTriggerAgentAnalyze: (id: string) => void;
}

export function CommandCenterModal({
  isOpen,
  onClose,
  incidents,
  onResolveIncident,
  onTriggerAgentAnalyze,
}: CommandCenterModalProps) {
  const activeIncidents = incidents.filter((i) => i.status === "active");
  const [selectedId, setSelectedId] = useState<string | null>(
    activeIncidents[0]?.id ?? null
  );

  const selectedIncident = activeIncidents.find((i) => i.id === selectedId);

  // AI RCA state
  const [rca, setRca] = useState<RCAData | null>(null);
  const [rcaLoading, setRcaLoading] = useState(false);
  const [rcaError, setRcaError] = useState<string | null>(null);

  const handleFetchRCA = async (incidentId: string) => {
    setRcaLoading(true);
    setRcaError(null);
    setRca(null);
    try {
      const res = await fetchRCA(incidentId);
      setRca(res.rca);
    } catch (err: any) {
      setRcaError(err.message ?? "Failed to perform AI analysis");
    } finally {
      setRcaLoading(false);
    }
  };

  // Keep state synced if selection changes
  const handleSelectIncident = (id: string) => {
    setSelectedId(id);
    setRca(null);
    setRcaError(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-4xl h-[600px] flex flex-col bg-[#09090b]/95 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-10"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0 bg-zinc-950/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center justify-center">
                  <ShieldAlert className="w-4.5 h-4.5 text-red-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                    Active Incidents Command Center
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 font-mono">
                      {activeIncidents.length} active alerts
                    </span>
                  </h2>
                  <p className="text-xs text-zinc-500">Engage real-time diagnostics and trigger autonomous AI resolution workflows</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-zinc-400 hover:text-zinc-100 p-1.5 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              {/* Left Column — Incidents List */}
              <div className="w-80 border-r border-zinc-800 flex flex-col bg-zinc-950/20 min-h-0">
                <div className="p-3 border-b border-zinc-800 shrink-0">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Active Alert Feed</span>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scrollbar-thin">
                  {activeIncidents.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center text-zinc-500">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
                      <p className="text-sm font-medium">All Systems Nominal</p>
                      <p className="text-xs text-zinc-600 mt-1">No active incidents detected.</p>
                    </div>
                  ) : (
                    activeIncidents.map((inc) => (
                      <div
                        key={inc.id}
                        onClick={() => handleSelectIncident(inc.id)}
                        className={cn(
                          "p-3 rounded-xl border transition-all cursor-pointer text-left select-none",
                          inc.id === selectedId
                            ? "bg-red-500/5 border-red-500/30 shadow-md shadow-red-500/2"
                            : "bg-transparent border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/10"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <span className="text-xs font-semibold text-zinc-200 line-clamp-1 flex-1">
                            {inc.title}
                          </span>
                          <span className={cn(
                            "text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-bold shrink-0",
                            inc.severity === "critical" ? "bg-red-500/20 text-red-400" :
                            inc.severity === "medium" ? "bg-amber-500/20 text-amber-400" :
                            "bg-blue-500/20 text-blue-400"
                          )}>
                            {inc.severity}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-zinc-500">
                          <span>{inc.service}</span>
                          <span className="font-mono">{formatTime(inc.startTime)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column — Details & AI Operations */}
              <div className="flex-1 flex flex-col min-h-0 bg-[#0c0c0e]">
                {selectedIncident ? (
                  <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-5 space-y-5 scrollbar-thin">
                    {/* Selected incident header details */}
                    <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-950/40">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">{selectedIncident.service} Service</span>
                          <h3 className="text-base font-bold text-zinc-200 mt-0.5">{selectedIncident.title}</h3>
                        </div>
                        <span className={cn(
                          "text-xs px-2.5 py-0.5 rounded-full font-semibold border shrink-0",
                          selectedIncident.severity === "critical" ? "bg-red-500/15 border-red-500/30 text-red-400" :
                          selectedIncident.severity === "medium" ? "bg-amber-500/15 border-amber-500/30 text-amber-400" :
                          "bg-blue-500/15 border-blue-500/30 text-blue-400"
                        )}>
                          Severity: {selectedIncident.severity}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed mb-3">{selectedIncident.detail}</p>
                      <div className="flex gap-4 text-[10px] font-mono text-zinc-500 border-t border-zinc-800/60 pt-2.5">
                        <div>ID: <span className="text-zinc-400">{selectedIncident.id}</span></div>
                        <div>Triggered: <span className="text-zinc-400">{new Date(selectedIncident.startTime).toLocaleTimeString()}</span></div>
                      </div>
                    </div>

                    {/* AI RESOLUTION OPTIONS */}
                    <div className="space-y-3">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">AI Resolution Options</span>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Option 1: Engage SRE Agent */}
                        <div className="border border-blue-500/25 bg-blue-500/5 hover:bg-blue-500/10 p-4 rounded-xl flex flex-col justify-between transition-all group">
                          <div>
                            <div className="flex items-center gap-2 text-blue-400 mb-1.5">
                              <Bot className="w-4 h-4" />
                              <span className="text-xs font-bold">1. Autonomous AI SRE Investigation</span>
                            </div>
                            <p className="text-[11px] text-zinc-400 leading-relaxed mb-4">
                              Instructs the autonomous SRE loop to invoke diagnostic tools, compile raw logs, run Groq AI RCA, and execute healing remediation code automatically.
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              onTriggerAgentAnalyze(selectedIncident.id);
                              onClose();
                            }}
                            className="w-full text-xs py-2 bg-blue-600 hover:bg-blue-500 border border-blue-500/50 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-lg shadow-blue-600/15"
                          >
                            Engage SRE Agent <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>

                        {/* Option 2: Live AI Root Cause Analysis */}
                        <div className="border border-violet-500/25 bg-violet-500/5 hover:bg-violet-500/10 p-4 rounded-xl flex flex-col justify-between transition-all group">
                          <div>
                            <div className="flex items-center gap-2 text-violet-400 mb-1.5">
                              <Brain className="w-4 h-4" />
                              <span className="text-xs font-bold">2. On-Demand AI Root Cause Report</span>
                            </div>
                            <p className="text-[11px] text-zinc-400 leading-relaxed mb-4">
                              Calls Groq Llama-3 to run an immediate root-cause synthesis of current errors, service map anomalies, and database logs, then displays the exact suggested fix.
                            </p>
                          </div>
                          <button
                            onClick={() => handleFetchRCA(selectedIncident.id)}
                            disabled={rcaLoading}
                            className="w-full text-xs py-2 bg-violet-600 hover:bg-violet-500 border border-violet-500/50 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-violet-600/15"
                          >
                            {rcaLoading ? "Analyzing..." : "Perform AI Analysis"}
                          </button>
                        </div>
                      </div>

                      {/* AI RCA Output Panel */}
                      {rcaLoading && (
                        <div className="p-4 border border-zinc-800 rounded-xl bg-zinc-950/30 flex items-center justify-center gap-2 py-8 select-none">
                          <span className="inline-block w-4 h-4 border border-violet-400 border-t-transparent rounded-full animate-spin shrink-0" />
                          <span className="text-xs text-zinc-400 font-mono">Running LLM-based root cause synthesis...</span>
                        </div>
                      )}

                      {rcaError && (
                        <div className="p-3 border border-red-500/30 rounded-xl bg-red-500/10 text-xs text-red-400">
                          ⚠️ {rcaError}
                        </div>
                      )}

                      {rca && !rcaLoading && (
                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 border border-violet-500/30 rounded-xl bg-violet-500/5 space-y-3"
                        >
                          <div className="flex items-center justify-between border-b border-violet-500/20 pb-2">
                            <span className="text-xs font-bold text-violet-400 flex items-center gap-1.5">
                              <Brain className="w-3.5 h-3.5" /> AI Diagnostic Result
                            </span>
                            <span className="text-[10px] font-mono text-zinc-500">
                              Confidence: <span className="text-violet-300 font-semibold">{Math.round(rca.confidence * 100)}%</span>
                            </span>
                          </div>
                          
                          <div>
                            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block mb-0.5">Probable Root Cause</span>
                            <p className="text-xs text-zinc-300 leading-relaxed font-semibold">{rca.probableRootCause}</p>
                          </div>

                          {rca.evidence.length > 0 && (
                            <div>
                              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block mb-1">Evidence Captured</span>
                              <div className="space-y-1">
                                {rca.evidence.map((ev, idx) => (
                                  <div key={idx} className="flex items-start gap-1.5 text-xs text-zinc-400 font-mono text-[11px]">
                                    <span className="text-violet-400">»</span> {ev}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="p-2.5 rounded bg-emerald-500/5 border border-emerald-500/20 flex gap-2">
                            <Lightbulb className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                              <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block mb-0.5">Recommended Remediation Action</span>
                              <p className="text-xs text-zinc-300 leading-relaxed font-semibold">{rca.suggestedFix}</p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </div>

                    {/* Standard Actions Card */}
                    <div className="border border-zinc-800 bg-zinc-950/20 p-4 rounded-xl flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-zinc-200">Standard Manual Control</h4>
                        <p className="text-[11px] text-zinc-500">Acknowledge incident severity and mark this alert as resolved manually.</p>
                      </div>
                      <button
                        onClick={() => {
                          onResolveIncident(selectedIncident.id);
                          onClose();
                        }}
                        className="text-xs px-4 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 hover:text-emerald-300 rounded-lg font-semibold transition-colors cursor-pointer"
                      >
                        Resolve Alert
                      </button>
                    </div>

                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-500">
                    <ShieldAlert className="w-12 h-12 text-zinc-700 mb-3" />
                    <p className="text-sm font-semibold">No Incident Selected</p>
                    <p className="text-xs text-zinc-600 mt-1 max-w-[280px]">
                      Select an active incident from the list on the left to investigate and resolve it.
                    </p>
                  </div>
                )}
              </div>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
