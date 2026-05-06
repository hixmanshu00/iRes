import type { ResearchState, RunListItem, SSEEvent, StepKey } from "./research-types";

const RAW_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
export const API_BASE = RAW_BASE.replace(/\/+$/, "");

const url = (path: string) => `${API_BASE}${path}`;

export async function startResearch(topic: string): Promise<{ run_id: string }> {
  const res = await fetch(url("/api/research"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic }),
  });
  if (!res.ok) throw new Error(`Failed to start research (${res.status})`);
  return res.json();
}

export async function listRuns(): Promise<RunListItem[]> {
  const res = await fetch(url("/api/runs"));
  if (!res.ok) throw new Error(`Failed to list runs (${res.status})`);
  return res.json();
}

export async function getRun(runId: string): Promise<ResearchState> {
  const res = await fetch(url(`/api/runs/${runId}`));
  if (!res.ok) throw new Error(`Failed to load run (${res.status})`);
  return res.json();
}

export interface StreamHandlers {
  onEvent: (event: SSEEvent) => void;
  onError?: (err: Event) => void;
  onDone?: () => void;
}

export function streamResearch(runId: string, handlers: StreamHandlers): () => void {
  const es = new EventSource(url(`/api/research/${runId}/stream`));

  const handleMessage = (e: MessageEvent) => {
    try {
      const data = JSON.parse(e.data) as SSEEvent;
      handlers.onEvent(data);
      if (data.step === "refiner") {
        es.close();
        handlers.onDone?.();
      }
    } catch (err) {
      console.error("Failed to parse SSE event", err, e.data);
    }
  };

  es.onmessage = handleMessage;

  // Also listen to a generic "step" event in case the server uses named events.
  (["search", "reader", "writer", "critic", "refiner"] as StepKey[]).forEach((step) => {
    es.addEventListener(step, handleMessage as EventListener);
  });

  es.onerror = (err) => {
    handlers.onError?.(err);
    es.close();
  };

  return () => es.close();
}
