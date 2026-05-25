"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { WS_URL } from "@/lib/utils";
import type { WSMessage } from "@/lib/types";

export type WSReadyState = "connecting" | "open" | "closed" | "error";

interface UseWebSocketOptions {
  onMessage?: (msg: WSMessage) => void;
  reconnectDelay?: number;
}

export function useWebSocket({ onMessage, reconnectDelay = 3000 }: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [readyState, setReadyState] = useState<WSReadyState>("connecting");
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setReadyState("connecting");

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => setReadyState("open");

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as WSMessage;
          onMessageRef.current?.(msg);
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => setReadyState("error");

      ws.onclose = () => {
        setReadyState("closed");
        reconnectTimer.current = setTimeout(connect, reconnectDelay);
      };
    } catch {
      setReadyState("error");
      reconnectTimer.current = setTimeout(connect, reconnectDelay);
    }
  }, [reconnectDelay]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return { readyState };
}
