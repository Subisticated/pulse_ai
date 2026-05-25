import { BACKEND_URL } from "./utils";
import type {
  Metrics,
  Incident,
  RCAResponse,
  Topology,
  ChaosStatus,
  HealthStatus,
} from "./types";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: { message: res.statusText } }));
    throw new Error(err?.error?.message ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ─── Health ───────────────────────────────────────────────────────────────────

export const fetchHealth = (): Promise<HealthStatus> =>
  apiFetch<HealthStatus>("/api/v1/health");

// ─── Metrics ──────────────────────────────────────────────────────────────────

export const fetchMetrics = (): Promise<Metrics> =>
  apiFetch<Metrics>("/api/v1/metrics");

// ─── Incidents ────────────────────────────────────────────────────────────────

export const fetchIncidents = (status = "all", limit = 20): Promise<Incident[]> =>
  apiFetch<Incident[]>(`/api/v1/incidents?status=${status}&limit=${limit}`);

export const resolveIncident = (id: string): Promise<Incident> =>
  apiFetch<Incident>(`/api/v1/incidents/${id}/resolve`, { method: "PATCH" });

// ─── RCA ──────────────────────────────────────────────────────────────────────

export const fetchRCA = (incidentId: string): Promise<RCAResponse> =>
  apiFetch<RCAResponse>("/api/v1/rca", {
    method: "POST",
    body: JSON.stringify({ incidentId, requester: "ui" }),
  });

// ─── Topology ─────────────────────────────────────────────────────────────────

export const fetchTopology = (): Promise<Topology> =>
  apiFetch<Topology>("/api/v1/topology");

// ─── Chaos ────────────────────────────────────────────────────────────────────

export const activateChaos = (scenario: string, duration = 60): Promise<ChaosStatus> =>
  apiFetch<ChaosStatus>(`/chaos/${scenario}`, {
    method: "POST",
    body: JSON.stringify({ duration }),
  });

export const fetchChaosStatus = (): Promise<ChaosStatus> =>
  apiFetch<ChaosStatus>("/chaos/status");

// ─── SRE Agent ────────────────────────────────────────────────────────────────

export const triggerAgentDemo = (): Promise<any> =>
  apiFetch<any>("/agent/demo", { method: "POST" });

export const triggerAgentAnalyze = (incidentId: string): Promise<any> =>
  apiFetch<any>("/agent/analyze", {
    method: "POST",
    body: JSON.stringify({ incidentId }),
  });

export const fetchAgentStatus = (incidentId?: string): Promise<any> =>
  apiFetch<any>(`/agent/status${incidentId ? `?incidentId=${incidentId}` : ""}`);

export const fetchAgentThoughts = (incidentId?: string): Promise<any> =>
  apiFetch<any>(`/agent/thoughts${incidentId ? `?incidentId=${incidentId}` : ""}`);

export const fetchAgentActions = (incidentId?: string): Promise<any> =>
  apiFetch<any>(`/agent/actions${incidentId ? `?incidentId=${incidentId}` : ""}`);
