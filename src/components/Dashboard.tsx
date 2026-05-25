"use client";

import { useState, useEffect, useCallback } from "react";
import { TopNav } from "@/components/TopNav";
import { LeftPanel } from "@/components/panels/LeftPanel";
import { CenterPanel } from "@/components/panels/CenterPanel";
import { RightPanel } from "@/components/panels/RightPanel";
import { BottomPanel } from "@/components/panels/BottomPanel";
import { RCACard } from "@/components/RCACard";
import { CommandCenterModal } from "@/components/CommandCenterModal";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useAgentSimulation } from "@/hooks/useAgentSimulation";
import { useWebSocket } from "@/hooks/useWebSocket";
import { resolveIncident } from "@/lib/api";
import { Shield, Terminal, Eye, Database } from "lucide-react";
import type { WSMessage, Incident, Metrics, ChaosScenario } from "@/lib/types";

export default function Dashboard() {
  const {
    metrics,
    incidents,
    backendOnline,
    refresh,
    setIncidents,
  } = useDashboardData();

  const {
    thoughts,
    tools,
    demoSteps,
    isDemoRunning,
    demoProgress,
    autoRemediation,
    agentMode,
    isAwaitingApproval,
    setAutoRemediation,
    runDemo,
    stopDemo,
    triggerScenario,
    triggerIncidentInvestigation,
    approveRemediation,
    handleAgentThought,
    handleAgentAction,
    handleAgentComplete,
  } = useAgentSimulation();

  const [currentTime, setCurrentTime] = useState("");
  const [isCommandCenterOpen, setIsCommandCenterOpen] = useState(false);

  // Live clock
  useEffect(() => {
    const tick = () =>
      setCurrentTime(
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  // Handle WebSocket messages
  const handleWsMessage = useCallback(
    (msg: WSMessage) => {
      if (msg.type === "incident") {
        const incoming = msg.payload as Incident;
        setIncidents((prev) => {
          const exists = prev.find((i) => i.id === incoming.id);
          if (exists) {
            return prev.map((i) => (i.id === incoming.id ? incoming : i));
          }
          return [incoming, ...prev];
        });
      } else if (msg.type === "metrics") {
        // metrics updated via WebSocket — refresh
        refresh();
      } else if (msg.type === "agent_thought") {
        const payload = msg.payload as any;
        if (payload?.thought) {
          handleAgentThought(payload.thought);
        }
      } else if (msg.type === "agent_action") {
        handleAgentAction(msg.payload);
      } else if (msg.type === "agent_complete") {
        handleAgentComplete(msg.payload);
      }
    },
    [setIncidents, refresh, handleAgentThought, handleAgentAction, handleAgentComplete]
  );

  const handleResolveIncident = useCallback(async (id: string) => {
    try {
      await resolveIncident(id);
      refresh();
    } catch (err: any) {
      console.error("Failed to resolve incident, applying local optimistic update:", err);
      setIncidents(prev => prev.map(i => i.id === id ? { ...i, status: "resolved" as const, resolved: true } : i));
    }
  }, [refresh, setIncidents]);

  const { readyState: wsState } = useWebSocket({ onMessage: handleWsMessage });

  const activeIncidents = incidents.filter((i) => i.status === "active");

  return (
    <div className="h-screen flex flex-col bg-[#09090b] text-zinc-100 overflow-hidden">
      <TopNav
        backendOnline={backendOnline}
        wsState={wsState}
        activeIncidents={activeIncidents.length}
        currentTime={currentTime}
        onOpenCommandCenter={() => setIsCommandCenterOpen(true)}
      />

      {/* Main 3-column layout */}
      <div className="flex-1 flex gap-3 p-3 min-h-0">
        {/* Left — 260px */}
        <div className="w-[260px] shrink-0 flex flex-col min-h-0 gap-2">
          <div className="flex items-center gap-1.5 px-2 py-0.5 shrink-0 select-none">
            <Shield className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">1. SRE Control Center</span>
          </div>
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
            <LeftPanel
              backendOnline={backendOnline}
              agentMode={agentMode}
              autoRemediation={autoRemediation}
              isDemoRunning={isDemoRunning}
              onTrigger={(scenario: ChaosScenario) => triggerScenario(scenario)}
              onStartDemo={runDemo}
              onStopDemo={stopDemo}
              onToggleRemediation={() => setAutoRemediation(!autoRemediation)}
              onOpenCommandCenter={() => setIsCommandCenterOpen(true)}
            />
          </div>
        </div>

        {/* Center — flex-1 */}
        <div className="flex-1 min-w-0 flex flex-col min-h-0 gap-2">
          <div className="flex items-center gap-1.5 px-2 py-0.5 shrink-0 select-none">
            <Terminal className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">2. AI SRE Agent Execution</span>
          </div>
          <div className="flex-1 min-h-0">
            <CenterPanel
              thoughts={thoughts}
              tools={tools}
              agentMode={agentMode}
              isAwaitingApproval={isAwaitingApproval}
              onApprove={approveRemediation}
            />
          </div>
        </div>

        {/* Right — 300px */}
        <div className="w-[300px] shrink-0 flex flex-col min-h-0 gap-2">
          <div className="flex items-center gap-1.5 px-2 py-0.5 shrink-0 select-none">
            <Eye className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">3. System Telemetry</span>
          </div>
          <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3" style={{ scrollbarWidth: "thin", scrollbarColor: "#27272a transparent" }}>
            <RightPanel metrics={metrics} incidents={incidents} />

            {/* RCA Cards for active incidents */}
            {activeIncidents.length > 0 && (
              <div className="mt-3 space-y-2 shrink-0">
                <p className="text-xs text-zinc-600 uppercase tracking-wider font-medium px-1">AI RCA</p>
                {activeIncidents.slice(0, 3).map((inc) => (
                  <RCACard key={inc.id} incident={inc} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="px-3 pb-3 shrink-0 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 px-2 select-none">
          <Database className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">4. Incident History & Demo Stage</span>
        </div>
        <BottomPanel
          incidents={incidents}
          demoSteps={demoSteps}
          demoProgress={demoProgress}
          isDemoRunning={isDemoRunning}
          onResolveIncident={handleResolveIncident}
        />
      </div>

      {/* Command Center Modal */}
      <CommandCenterModal
        isOpen={isCommandCenterOpen}
        onClose={() => setIsCommandCenterOpen(false)}
        incidents={incidents}
        onResolveIncident={handleResolveIncident}
        onTriggerAgentAnalyze={triggerIncidentInvestigation}
      />
    </div>
  );
}
