"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { fetchMetrics, fetchIncidents, fetchHealth, fetchChaosStatus } from "@/lib/api";
import type { Metrics, Incident, HealthStatus, ChaosStatus } from "@/lib/types";

const POLL_INTERVAL = 5000; // 5 seconds

export function useDashboardData() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [chaosStatus, setChaosStatus] = useState<ChaosStatus>({ mode: "none" });
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [m, i, h, c] = await Promise.allSettled([
        fetchMetrics(),
        fetchIncidents("all", 30),
        fetchHealth(),
        fetchChaosStatus(),
      ]);

      if (m.status === "fulfilled") setMetrics(m.value);
      if (i.status === "fulfilled") setIncidents(i.value);
      if (h.status === "fulfilled") {
        setHealth(h.value);
        setBackendOnline(true);
      } else {
        setBackendOnline(false);
      }
      if (c.status === "fulfilled") setChaosStatus(c.value);
    } catch {
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    timerRef.current = setInterval(fetchAll, POLL_INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchAll]);

  return {
    metrics,
    incidents,
    health,
    chaosStatus,
    loading,
    backendOnline,
    refresh: fetchAll,
    setIncidents,
    setChaosStatus,
  };
}
