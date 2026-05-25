"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { AgentThought, ToolExecution, DemoStep } from "@/lib/types";
import { sleep } from "@/lib/utils";
import { activateChaos, triggerAgentDemo, triggerAgentAnalyze, fetchIncidents, fetchAgentThoughts, fetchAgentActions, fetchAgentStatus } from "@/lib/api";

let thoughtIdCounter = 0;
const nextId = () => `thought-${++thoughtIdCounter}`;

let toolIdCounter = 0;
const nextToolId = () => `tool-${++toolIdCounter}-${Date.now()}`;

const DEMO_STEPS: DemoStep[] = [
  { id: "normal", label: "Normal Traffic", description: "System operating normally", status: "pending", durationMs: 5000 },
  { id: "trigger", label: "Payment Failure", description: "Injecting chaos scenario", status: "pending", durationMs: 4000 },
  { id: "detect", label: "Agent Detects", description: "AI agent analyzing anomaly", status: "pending", durationMs: 8000 },
  { id: "investigate", label: "Investigation", description: "Running diagnostics tools", status: "pending", durationMs: 12000 },
  { id: "decide", label: "Decision", description: "Agent reasoning and deciding", status: "pending", durationMs: 8000 },
  { id: "act", label: "Action Taken", description: "Executing remediation", status: "pending", durationMs: 6000 },
  { id: "recover", label: "Recovery", description: "System recovering", status: "pending", durationMs: 10000 },
  { id: "resolved", label: "Resolved ✓", description: "Incident closed", status: "pending", durationMs: 5000 },
];

export function useAgentSimulation() {
  const [thoughts, setThoughts] = useState<AgentThought[]>([]);
  const [tools, setTools] = useState<ToolExecution[]>([]);
  const [demoSteps, setDemoSteps] = useState<DemoStep[]>(DEMO_STEPS.map(s => ({ ...s })));
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [demoProgress, setDemoProgress] = useState(0); // 0–100
  const [autoRemediation, setAutoRemediation] = useState(false);
  const [agentMode, setAgentMode] = useState<"idle" | "investigating" | "remediating" | "demo">("idle");
  const [isAwaitingApproval, setIsAwaitingApproval] = useState(false);
  const abortRef = useRef(false);
  const isRealDemoRef = useRef(false);

  const addThought = useCallback((thought: Omit<AgentThought, "id" | "timestamp">) => {
    const newThought: AgentThought = {
      id: nextId(),
      timestamp: new Date().toISOString(),
      ...thought,
    };
    setThoughts(prev => [newThought, ...prev].slice(0, 50));
    return newThought;
  }, []);

  const addTool = useCallback((tool: Omit<ToolExecution, "id">) => {
    const newTool: ToolExecution = { id: nextToolId(), ...tool };
    setTools(prev => [newTool, ...prev].slice(0, 10));
    return newTool;
  }, []);

  const updateTool = useCallback((id: string, updates: Partial<ToolExecution>) => {
    setTools(prev => prev.map(t => (t.id === id ? { ...t, ...updates } : t)));
  }, []);

  const setStepStatus = useCallback((stepId: string, status: DemoStep["status"]) => {
    setDemoSteps(prev => prev.map(s => (s.id === stepId ? { ...s, status } : s)));
  }, []);

  // ─── WebSocket Event Helpers ──────────────────────────────────────────────────

  const mapThoughtType = (msg: string): AgentThought["type"] => {
    const lower = msg.toLowerCase();
    if (lower.includes("nominal") || lower.includes("resumed")) return "monitoring";
    if (lower.includes("anomaly") || lower.includes("incident") || lower.includes("detected") || lower.includes("🚨")) return "detection";
    if (lower.includes("fetching") || lower.includes("collecting") || lower.includes("scanning") || lower.includes("tool") || lower.includes("calling") || lower.includes("diagnostics")) return "tool_call";
    if (lower.includes("reasoning") || lower.includes("evidence") || lower.includes("ai analysis")) return "reasoning";
    if (lower.includes("identified") || lower.includes("decision") || lower.includes("root cause")) return "decision";
    if (lower.includes("sending alert") || lower.includes("dispatched") || lower.includes("action") || lower.includes("circuit") || lower.includes("breaker")) return "action";
    if (lower.includes("recovery") || lower.includes("stabilizing") || lower.includes("restored") || lower.includes("resolved") || lower.includes("recovering") || lower.includes("passing") || lower.includes("closed") || lower.includes("complete")) return "recovery";
    return "info";
  };

  const mapToolName = (tool: string): string => {
    switch (tool) {
      case "fetch_logs": return "FetchLogs()";
      case "fetch_metrics": return "FetchMetrics()";
      case "fetch_incidents": return "FetchIncidents()";
      case "send_alert": return "AlertTool()";
      case "monitor_recovery": return "MonitorRecovery()";
      default: return `${tool.charAt(0).toUpperCase() + tool.slice(1)}()`;
    }
  };

  const handleAgentThought = useCallback((thoughtMsg: string) => {
    if (!isRealDemoRef.current) return;

    // Add thought to feed
    addThought({
      type: mapThoughtType(thoughtMsg),
      message: thoughtMsg,
    });

    // Update demo steps dynamically
    const msg = thoughtMsg.toLowerCase();
    if (msg.includes("starting autonomous")) {
      setStepStatus("normal", "completed");
      setStepStatus("trigger", "completed");
      setStepStatus("detect", "active");
      setAgentMode("investigating");
    } else if (msg.includes("incident:") || msg.includes("severity:")) {
      setStepStatus("detect", "completed");
      setStepStatus("investigate", "active");
    } else if (msg.includes("reasoning over evidence")) {
      setStepStatus("investigate", "completed");
      setStepStatus("decide", "active");
    } else if (msg.includes("root cause identified")) {
      setStepStatus("decide", "completed");
      setStepStatus("act", "active");
      setAgentMode("remediating");
    } else if (msg.includes("sending alert") || msg.includes("dispatched") || msg.includes("circuit breaker")) {
      setStepStatus("act", "completed");
      setStepStatus("recover", "active");
    } else if (msg.includes("recovery") || msg.includes("stabilizing") || msg.includes("latency recovering")) {
      setStepStatus("recover", "active");
    } else if (msg.includes("resolved") || msg.includes("closed")) {
      setStepStatus("recover", "completed");
      setStepStatus("resolved", "active");
    }
  }, [addThought, setStepStatus]);

  const handleAgentAction = useCallback((action: any) => {
    if (!isRealDemoRef.current) return;

    const mappedName = mapToolName(action.tool);

    setTools(prev => {
      const exists = prev.find(t => t.id === action.id);
      if (exists) {
        return prev.map(t => t.id === action.id ? {
          ...t,
          status: action.status === "completed" ? "completed" as const : action.status === "failed" ? "failed" as const : "running" as const,
          result: action.output ? action.output.split("\n")[0] || action.output : undefined,
          durationMs: action.endedAt ? Math.round(new Date(action.endedAt).getTime() - new Date(action.startedAt).getTime()) : undefined
        } : t);
      } else {
        return [{
          id: action.id,
          name: mappedName,
          status: action.status === "completed" ? "completed" as const : action.status === "failed" ? "failed" as const : "running" as const,
          result: action.output ? action.output.split("\n")[0] || action.output : undefined,
          durationMs: action.endedAt ? Math.round(new Date(action.endedAt).getTime() - new Date(action.startedAt).getTime()) : undefined
        }, ...prev].slice(0, 10);
      }
    });
  }, []);

  // ─── SRE Agent REST Polling for Network Tab DevTools ────────────────────────
  useEffect(() => {
    if (agentMode === "idle" || !isRealDemoRef.current) return;

    const poll = async () => {
      try {
        // 1. Poll Thoughts
        const thoughtsRes = await fetchAgentThoughts();
        if (thoughtsRes && Array.isArray(thoughtsRes.thoughts)) {
          const mappedThoughts = thoughtsRes.thoughts.map((msg: string, idx: number) => ({
            id: `polled-thought-${idx}-${thoughtsRes.sessionId || Date.now()}`,
            timestamp: new Date().toISOString(),
            type: mapThoughtType(msg),
            message: msg
          }));
          // Newest first to match our UI design
          setThoughts(mappedThoughts.reverse());
        }
      } catch (e) {
        console.warn("SRE thoughts polling warning:", e);
      }

      try {
        // 2. Poll Actions
        const actionsRes = await fetchAgentActions();
        if (actionsRes && Array.isArray(actionsRes.actions)) {
          const mappedTools = actionsRes.actions.map((act: any) => ({
            id: act.id || `polled-tool-${act.tool}-${Date.now()}`,
            name: mapToolName(act.tool),
            status: act.status === "completed" ? "completed" as const : act.status === "failed" ? "failed" as const : "running" as const,
            result: act.output,
            durationMs: act.endedAt && act.startedAt ? Math.max(10, new Date(act.endedAt).getTime() - new Date(act.startedAt).getTime()) : undefined
          }));
          setTools(mappedTools);
        }
      } catch (e) {
        console.warn("SRE actions polling warning:", e);
      }

      try {
        // 3. Poll Status
        const statusRes = await fetchAgentStatus();
        if (statusRes && statusRes.state) {
          if (statusRes.state === "completed" || statusRes.state === "failed") {
            setStepStatus("recover", "completed");
            setStepStatus("resolved", "completed");
            setDemoProgress(100);
            setAgentMode("idle");
            setIsDemoRunning(false);
            isRealDemoRef.current = false;
          }
        }
      } catch (e) {
        console.warn("SRE status polling warning:", e);
      }
    };

    // Run poll immediately
    poll();

    // Poll every 1.5 seconds
    const interval = setInterval(poll, 1500);
    return () => clearInterval(interval);
  }, [agentMode, setStepStatus]);

  const handleAgentComplete = useCallback((session: any) => {
    if (!isRealDemoRef.current) return;

    setStepStatus("recover", "completed");
    setStepStatus("resolved", "completed");
    setDemoProgress(100);
    setAgentMode("idle");
    setIsDemoRunning(false);
    isRealDemoRef.current = false;
  }, [setStepStatus]);

  // ─── Trigger SRE Demo ─────────────────────────────────────────────────────────

  const runDemo = useCallback(async () => {
    if (isDemoRunning) return;
    abortRef.current = false;
    setIsDemoRunning(true);
    setDemoProgress(0);
    setAgentMode("demo");
    setThoughts([]);
    setTools([]);
    setDemoSteps(DEMO_STEPS.map(s => ({ ...s, status: "pending" as const })));

    try {
      // 1. Try to trigger the real SRE agent loop on the Go backend
      isRealDemoRef.current = true;
      setStepStatus("normal", "active");
      addThought({ type: "monitoring", message: "⚡ Contacting backend SRE agent..." });

      await triggerAgentDemo();

      addThought({ type: "monitoring", message: "🚀 Live backend SRE agent demo triggered successfully!" });

      // WebSocket events will drive the actual thought/tool updates
      // Ticking timer up to 98% in ~90s
      const totalMs = 90000;
      const startTime = Date.now();
      const progressTimer = setInterval(() => {
        if (!isRealDemoRef.current || abortRef.current) {
          clearInterval(progressTimer);
          return;
        }
        const elapsed = Date.now() - startTime;
        setDemoProgress(Math.min(98, (elapsed / totalMs) * 100));
      }, 500);

      return;
    } catch (err: any) {
      console.warn("Failed to start live backend SRE demo, falling back to local simulation:", err);
      isRealDemoRef.current = false;
      addThought({
        type: "info",
        message: `⚠️ Live SRE agent offline/error (${err.message}). Starting local zero-dependency simulation instead.`
      });
      await sleep(1500);
    }

    // ─── LOCAL SIMULATION FALLBACK ───
    const totalMs = DEMO_STEPS.reduce((sum, s) => sum + s.durationMs, 0); // ~58s
    const startTime = Date.now();

    const updateProgress = () => {
      const elapsed = Date.now() - startTime;
      setDemoProgress(Math.min(99, (elapsed / totalMs) * 100));
    };
    const progressTimer = setInterval(updateProgress, 200);

    try {
      // ── Step 1: Normal Traffic ─────────────────────────────────────────────
      setStepStatus("normal", "active");
      addThought({ type: "monitoring", message: "All systems nominal. Monitoring 847 endpoints across 6 services." });
      await sleep(1500);
      addThought({ type: "monitoring", message: "Traffic: 340 req/s | Latency: 142ms avg | Error rate: 0.3%" });
      await sleep(3500);
      setStepStatus("normal", "completed");

      if (abortRef.current) return;

      // ── Step 2: Trigger Chaos ──────────────────────────────────────────────
      setStepStatus("trigger", "active");
      addThought({ type: "info", message: "⚡ Demo: Injecting payment_failure chaos scenario..." });
      try { await activateChaos("payment_failure", 90); } catch { /* backend offline ok */ }
      await sleep(1500);
      addThought({ type: "detection", message: "🚨 ANOMALY DETECTED — Sudden spike in 5xx errors on payments service!" });
      await sleep(2500);
      setStepStatus("trigger", "completed");

      if (abortRef.current) return;

      // ── Step 3: Detection ──────────────────────────────────────────────────
      setStepStatus("detect", "active");
      setAgentMode("investigating");
      addThought({ type: "detection", message: "Error rate jumped from 0.3% → 34.7% in last 60 seconds. Threshold: 10%." });
      await sleep(2000);
      addThought({ type: "detection", message: "Affected services: payments, checkout. Severity: CRITICAL." });
      await sleep(3000);
      addThought({ type: "reasoning", message: "Pattern matches: payment gateway timeout OR upstream dependency failure." });
      await sleep(3000);
      setStepStatus("detect", "completed");

      if (abortRef.current) return;

      // ── Step 4: Investigation / Tool Calls ────────────────────────────────
      setStepStatus("investigate", "active");
      addThought({ type: "tool_call", message: "Initiating parallel diagnostics...", tool: "FetchLogs" });

      const t1 = addTool({ name: "FetchLogs()", status: "running" });
      const t2 = addTool({ name: "FetchMetrics()", status: "running" });
      addThought({ type: "tool_call", message: "✓ Calling FetchLogs() — retrieving last 1000 error logs", tool: "FetchLogs" });
      await sleep(2000);
      addThought({ type: "tool_call", message: "✓ Calling FetchMetrics() — sampling time-series data", tool: "FetchMetrics" });
      await sleep(1500);
      updateTool(t1.id, { status: "completed", durationMs: 132, result: "Found 487 5xx errors, all on /api/payments/charge" });
      addThought({ type: "tool_call", message: "✓ FetchLogs completed: 487 errors on /api/payments/charge (132ms)", tool: "FetchLogs", durationMs: 132 });
      await sleep(1000);
      updateTool(t2.id, { status: "completed", durationMs: 84, result: "p95 latency: 4,200ms (baseline: 180ms)" });
      addThought({ type: "tool_call", message: "✓ FetchMetrics completed: p95 latency 4,200ms vs baseline 180ms (84ms)", tool: "FetchMetrics", durationMs: 84 });
      await sleep(1500);

      const t3 = addTool({ name: "FetchIncidents()", status: "running" });
      addThought({ type: "tool_call", message: "✓ Calling FetchIncidents() — checking incident history", tool: "FetchIncidents" });
      await sleep(1800);
      updateTool(t3.id, { status: "completed", durationMs: 67, result: "2 similar incidents in last 7 days" });
      addThought({ type: "tool_call", message: "✓ FetchIncidents: 2 similar patterns in last 7d — both payment gateway related", durationMs: 67 });
      await sleep(2000);
      setStepStatus("investigate", "completed");

      if (abortRef.current) return;

      // ── Step 5: Reasoning ─────────────────────────────────────────────────
      setStepStatus("decide", "active");
      addThought({ type: "reasoning", message: "Evidence synthesis: All 487 errors trace to payment gateway (Stripe). Error: 'upstream connect timeout 3000ms'." });
      await sleep(2500);
      addThought({ type: "reasoning", message: "Historical match: 91% similar to incident INC-2024-1847 on 2026-05-18. Root cause was Stripe API degradation.", confidence: 0.92 });
      await sleep(3000);
      addThought({ type: "decision", message: "ROOT CAUSE IDENTIFIED: Stripe payment gateway experiencing degradation. Confidence: 92%." });
      await sleep(2500);
      setStepStatus("decide", "completed");

      if (abortRef.current) return;

      // ── Step 6: Action ────────────────────────────────────────────────────
      setStepStatus("act", "active");
      setAgentMode("remediating");
      addThought({ type: "action", message: "Decision: ESCALATE + AUTO-REMEDIATE (circuit breaker enabled)" });
      await sleep(1500);

      const t4 = addTool({ name: "AlertTool()", status: "running" });
      addThought({ type: "action", message: "✓ AlertTool() — sending PagerDuty P1 alert to on-call engineer" });
      await sleep(1200);
      updateTool(t4.id, { status: "completed", durationMs: 203, result: "PagerDuty alert sent: INC-2026-0031" });
      addThought({ type: "action", message: "✓ Alert dispatched: INC-2026-0031 → On-call: @payments-oncall (203ms)" });
      await sleep(1500);

      const t5 = addTool({ name: "CircuitBreaker()", status: "running" });
      addThought({ type: "action", message: "✓ CircuitBreaker() — enabling fallback payment processor" });
      await sleep(1800);
      updateTool(t5.id, { status: "completed", durationMs: 156, result: "Fallback processor activated: PayPal Braintree" });
      addThought({ type: "action", message: "✓ Circuit breaker open. Failover → Braintree. Error rate falling..." });
      await sleep(1000);
      setStepStatus("act", "completed");

      if (abortRef.current) return;

      // ── Step 7: Recovery ─────────────────────────────────────────────────
      setStepStatus("recover", "active");
      await sleep(2000);
      addThought({ type: "recovery", message: "Error rate: 34.7% → 18.2% → 6.1% → 1.8%... System stabilizing." });
      await sleep(3000);
      addThought({ type: "recovery", message: "Latency recovering: 4,200ms → 2,100ms → 650ms → 198ms ✓" });
      await sleep(2500);
      addThought({ type: "recovery", message: "All health checks passing. Payments flowing via fallback processor." });
      await sleep(2500);
      setStepStatus("recover", "completed");

      if (abortRef.current) return;

      // ── Step 8: Resolved ─────────────────────────────────────────────────
      setStepStatus("resolved", "active");
      await sleep(2000);
      addThought({ type: "monitoring", message: "✅ INCIDENT RESOLVED — INC-2026-0031 closed. MTTR: ~90 seconds. Zero human intervention required." });
      await sleep(1500);
      addThought({ type: "monitoring", message: "Post-incident summary generated. Monitoring resumed at heightened sensitivity (5m)." });
      await sleep(1500);
      setStepStatus("resolved", "completed");
      setDemoProgress(100);
      setAgentMode("idle");
    } finally {
      clearInterval(progressTimer);
      setIsDemoRunning(false);
    }
  }, [isDemoRunning, addThought, addTool, updateTool, setStepStatus]);

  const stopDemo = useCallback(() => {
    abortRef.current = true;
    setIsDemoRunning(false);
    setAgentMode("idle");
    isRealDemoRef.current = false;
  }, []);

  const triggerScenario = useCallback(async (scenario: string) => {
    setAgentMode("investigating");
    const labels: Record<string, string> = {
      payment_failure: "Payment Failure",
      latency_spike: "Latency Spike",
      error_storm: "Auth Storm",
      auth_storm: "Auth Storm",
      cascade_failure: "Cascade Failure",
    };
    const label = labels[scenario] ?? scenario;
    addThought({ type: "detection", message: `🚨 Scenario ${label} triggered on backend. Monitoring metrics...` });

    try {
      // 1. Trigger chaos scenario in backend
      await activateChaos(scenario, 90);

      // 2. Wait for background detector to trigger active incident
      await sleep(3500);
      const incidents = await fetchIncidents("active", 5);
      const activeInc = incidents.find(i =>
        i.service === "shopfast" ||
        i.service === "demo-shopfast" ||
        i.severity?.toLowerCase() === "critical" ||
        i.severity?.toLowerCase() === "high" ||
        i.cause?.includes(scenario)
      );

      if (activeInc) {
        addThought({ type: "monitoring", message: `🔍 Detected active incident ${activeInc.id}. Launching autonomous agent SRE investigation...` });
        isRealDemoRef.current = true;
        await triggerAgentAnalyze(activeInc.id);
        return; // Hand off to WebSocket events
      }
    } catch (e: any) {
      console.warn("Failed to trigger real backend agent analyze, falling back to simulated scenario:", e);
    }

    // --- LOCAL FALLBACK ---
    isRealDemoRef.current = false;
    await sleep(500);
    addThought({ type: "tool_call", message: "Pulling diagnostics data...", tool: "FetchLogs" });
    const t = addTool({ name: "FetchLogs()", status: "running" });
    await sleep(1200);
    updateTool(t.id, { status: "completed", durationMs: 98 });
    addThought({ type: "reasoning", message: `Analysis complete for ${label}. Confidence: ${Math.floor(80 + Math.random() * 18)}%`, confidence: 0.85 });
    await sleep(800);
    
    if (autoRemediation) {
      addThought({ type: "action", message: "Auto-remediation plan initiated: Re-routing standby shards..." });
      const t3 = addTool({ name: "AutoRemediate()", status: "running" });
      await sleep(1500);
      updateTool(t3.id, { status: "completed", durationMs: 250, result: "Remediation Successful:\n- scaled database connection limits to 500\n- verified response latency recovered to nominal <50ms" });
      addThought({ type: "recovery", message: "✓ Incident resolved successfully by SRE Agent! Telemetry restored to normal." });
      setAgentMode("idle");
    } else {
      addThought({ type: "action", message: "Awaiting human approval for remediation." });
      setIsAwaitingApproval(true);
    }
  }, [addThought, addTool, updateTool, autoRemediation]);

  const triggerIncidentInvestigation = useCallback(async (incidentId: string) => {
    setAgentMode("investigating");
    setThoughts([]);
    setTools([]);
    isRealDemoRef.current = true;
    addThought({ type: "detection", message: `🔍 Engaging autonomous SRE agent to investigate active incident: ${incidentId}...` });
    try {
      await triggerAgentAnalyze(incidentId);
      // Real SRE investigation started successfully! WS will stream events.
      return;
    } catch (e: any) {
      console.warn("Failed to trigger real SRE agent investigation, running client fallback:", e);
    }

    // Fallback: run simulated steps for the incident
    isRealDemoRef.current = false;
    await sleep(800);
    addThought({ type: "tool_call", message: "Fetching metric anomalies on active service...", tool: "FetchMetrics" });
    const t1 = addTool({ name: "FetchMetrics()", status: "running" });
    await sleep(1500);
    updateTool(t1.id, { status: "completed", durationMs: 142, result: "Metric Check:\n- cpu_utilization: 42%\n- error_rate: 100.0% (HIGH)\n- average_latency: 1.6s" });
    
    addThought({ type: "reasoning", message: "Error spike confirmed on payment/checkout flow. Analysing application container log stream...", confidence: 0.95 });
    await sleep(1000);
    addThought({ type: "tool_call", message: "Scanning stdout/stderr logs...", tool: "FetchLogs" });
    const t2 = addTool({ name: "FetchLogs()", status: "running" });
    await sleep(1500);
    updateTool(t2.id, {
      status: "completed",
      durationMs: 89,
      result: "Log analysis for payment-service:\n- 13:28:55 [ERROR] Payment service failed to process transaction: Timeout\n- 13:28:56 [ERROR] database connection pool exhausted\n- 13:28:57 [ERROR] database healthcheck failed on cluster-0"
    });

    addThought({ type: "reasoning", message: "Database connection exhaustion detected. Formulating root cause and auto-healing plan...", confidence: 0.89 });
    await sleep(1200);
    if (autoRemediation) {
      addThought({ type: "action", message: "Auto-remediation plan initiated: Scaling database connection limits and triggering circuit breaker failover..." });
      const t3 = addTool({ name: "AutoRemediate()", status: "running" });
      await sleep(1500);
      updateTool(t3.id, { status: "completed", durationMs: 250, result: "Remediation Successful:\n- scaled database connection limits to 500\n- triggered auto-recovery of connection pool\n- verified response latency recovered to nominal <50ms" });
      addThought({ type: "recovery", message: "✓ Incident resolved successfully by SRE Agent! Telemetry restored to normal." });
      setAgentMode("idle");
    } else {
      addThought({ type: "action", message: "Awaiting human approval for remediation." });
      setIsAwaitingApproval(true);
    }
  }, [addThought, addTool, updateTool, autoRemediation]);

  const approveRemediation = useCallback(async () => {
    setIsAwaitingApproval(false);
    setAgentMode("remediating");
    addThought({ type: "action", message: "✓ SRE Plan Approved by Operator. Initiating failover..." });
    const t3 = addTool({ name: "AutoRemediate()", status: "running" });
    await sleep(1500);
    updateTool(t3.id, { status: "completed", durationMs: 250, result: "Remediation Successful:\n- scaled database connection limits to 500\n- triggered auto-recovery of connection pool\n- verified response latency recovered to nominal <50ms" });
    addThought({ type: "recovery", message: "✓ Incident resolved successfully by SRE Agent! Telemetry restored to normal." });
    setAgentMode("idle");
  }, [addThought, addTool, updateTool]);

  return {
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
  };
}
