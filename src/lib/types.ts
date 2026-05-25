// ─── Metrics ─────────────────────────────────────────────────────────────────

export interface TimeSeriesPoint {
  t: number; // epoch ms
  value: number;
}

export interface ServiceMetrics {
  errorRate: number;
  avgLatencyMs: number;
}

export interface Metrics {
  start: string;
  end: string;
  rps: number;
  rpm: number;
  totalRequests: number;
  errorRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  requestsLastHour: number;
  errorsLastHour: number;
  latencySeries: TimeSeriesPoint[];
  errorSeries: TimeSeriesPoint[];
  byService: Record<string, ServiceMetrics>;
}

// ─── Incidents ────────────────────────────────────────────────────────────────

export interface IncidentLinks {
  trace?: string;
  rca?: string;
}

export interface Incident {
  id: string;
  title: string;
  detail: string;
  severity: "low" | "medium" | "critical";
  cause?: string;
  status: "active" | "resolved";
  service: string;
  services: string[];
  environment: string;
  startTime: string;
  endTime: string | null;
  resolved: boolean;
  links?: IncidentLinks;
}

// ─── RCA ──────────────────────────────────────────────────────────────────────

export interface RCAData {
  summary: string;
  probableRootCause: string;
  evidence: string[];
  suggestedFix: string;
  confidence: number;
}

export interface RCAResponse {
  incidentId: string;
  rca: RCAData;
  generatedAt: string;
}

// ─── Topology ─────────────────────────────────────────────────────────────────

export interface ServiceNode {
  id: string;
  name: string;
  status: "healthy" | "degraded" | "critical" | "unknown";
  meta: {
    avgLatencyMs: number;
    totalRequests: number;
    errorCount: number;
  };
}

export interface ServiceEdge {
  from: string;
  to: string;
  type: string;
  avgLatencyMs: number;
}

export interface Topology {
  services: ServiceNode[];
  edges: ServiceEdge[];
}

// ─── Agent / AI ───────────────────────────────────────────────────────────────

export type ThoughtType =
  | "monitoring"
  | "detection"
  | "tool_call"
  | "reasoning"
  | "decision"
  | "action"
  | "recovery"
  | "info";

export interface AgentThought {
  id: string;
  timestamp: string;
  type: ThoughtType;
  message: string;
  tool?: string;
  confidence?: number;
  durationMs?: number;
}

export interface AgentStatus {
  online: boolean;
  mode: "idle" | "investigating" | "remediating" | "demo";
  autoRemediation: boolean;
}

export interface ToolExecution {
  id: string;
  name: string;
  status: "running" | "completed" | "failed";
  durationMs?: number;
  result?: string;
}

// ─── Chaos ────────────────────────────────────────────────────────────────────

export type ChaosScenario =
  | "normal"
  | "payment_failure"
  | "latency_spike"
  | "error_storm"
  | "auth_storm"
  | "cascade_failure";

export interface ChaosStatus {
  mode: string;
  expiresAt?: string;
  expiresIn?: number;
}

// ─── WebSocket Messages ───────────────────────────────────────────────────────

export interface WSMessage {
  type:
    | "incident"
    | "metrics"
    | "topology"
    | "event"
    | "agent_thought"
    | "agent_action"
    | "agent_complete"
    | "tool_execution";
  payload: unknown;
}

// ─── Demo ─────────────────────────────────────────────────────────────────────

export interface DemoStep {
  id: string;
  label: string;
  description: string;
  status: "pending" | "active" | "completed";
  durationMs: number;
}

export interface HealthStatus {
  status: string;
  version: string;
  uptime: number;
}
