export type StepKey = "search" | "reader" | "writer" | "critic" | "refiner";

export interface Source {
  id: string | number;
  title: string;
  url: string;
  domain?: string;
  publish_date?: string;
  snippet?: string;
  confidence?: number;
}

export interface RunMetrics {
  search_latency_s?: number;
  reader_latency_s?: number;
  writer_latency_s?: number;
  critic_latency_s?: number;
  refiner_latency_s?: number;
  total_latency_s?: number;
}

export interface ResearchState {
  run_id: string;
  topic: string;
  search_results?: string;
  scraped_content?: string;
  sources?: Source[];
  report?: string;
  refined_report?: string;
  was_refined?: boolean;
  feedback?: string;
  critic_score?: number;
  metrics?: RunMetrics;
  errors?: Partial<Record<StepKey, string>>;
}

export interface RunListItem {
  run_id: string;
  topic: string;
  created_at: string;
  critic_score?: number;
  total_latency_s?: number;
}

export interface SSEEvent {
  step: StepKey;
  state: ResearchState;
}

export const STEPS: { key: StepKey; label: string; description: string }[] = [
  { key: "search", label: "Search Agent", description: "Querying the open web" },
  { key: "reader", label: "Reader Agent", description: "Scraping top sources" },
  { key: "writer", label: "Writer Chain", description: "Drafting your report" },
  { key: "critic", label: "Critic Chain", description: "Scoring the draft" },
  { key: "refiner", label: "Refiner Chain", description: "Polishing if needed" },
];
