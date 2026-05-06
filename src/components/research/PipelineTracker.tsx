import { Check, Loader2, AlertTriangle, Search, BookOpen, PenLine, Gauge, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { STEPS, type StepKey, type ResearchState } from "@/lib/research-types";

export type StepStatus = "waiting" | "running" | "done" | "error";

interface PipelineTrackerProps {
  current: StepKey | null;
  completed: Set<StepKey>;
  state: ResearchState | null;
  finished: boolean;
}

const STEP_ICONS: Record<StepKey, React.ComponentType<{ className?: string }>> = {
  search: Search,
  reader: BookOpen,
  writer: PenLine,
  critic: Gauge,
  refiner: Wand2,
};

const LATENCY_KEYS: Record<StepKey, keyof NonNullable<ResearchState["metrics"]>> = {
  search: "search_latency_s",
  reader: "reader_latency_s",
  writer: "writer_latency_s",
  critic: "critic_latency_s",
  refiner: "refiner_latency_s",
};

function statusFor(
  step: StepKey,
  current: StepKey | null,
  completed: Set<StepKey>,
  hasError: boolean,
  finished: boolean,
): StepStatus {
  if (hasError) return "error";
  if (completed.has(step)) return "done";
  if (current === step && !finished) return "running";
  // If a later step is current/done, this earlier step is done
  const order = STEPS.map((s) => s.key);
  const currentIdx = current ? order.indexOf(current) : -1;
  const stepIdx = order.indexOf(step);
  if (currentIdx > stepIdx) return "done";
  return "waiting";
}

export function PipelineTracker({ current, completed, state, finished }: PipelineTrackerProps) {
  return (
    <div className="glass relative overflow-hidden rounded-3xl p-6 sm:p-8">
      {/* Decorative blob */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-glow/20 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -left-32 bottom-0 h-72 w-72 rounded-full bg-cyan-glow/15 blur-3xl animate-blob [animation-delay:-6s]" />

      <div className="relative mb-6 flex items-center justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-glow">
            Pipeline · live
          </p>
          <h3 className="mt-1 text-xl font-semibold tracking-tight">
            {finished ? "Pipeline complete" : "Agents at work"}
          </h3>
        </div>
        {!finished && (
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
            <span className="dot-running" />
            <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              streaming
            </span>
          </div>
        )}
      </div>

      <ol className="relative space-y-3">
        {STEPS.map((step, idx) => {
          const Icon = STEP_ICONS[step.key];
          const hasError = !!state?.errors?.[step.key];
          const status = statusFor(step.key, current, completed, hasError, finished);
          const latency = state?.metrics?.[LATENCY_KEYS[step.key]] as number | undefined;

          return (
            <li
              key={step.key}
              className={cn(
                "group relative flex items-center gap-4 rounded-2xl border p-4 transition-all duration-500",
                status === "running" &&
                  "border-cyan-glow/40 bg-gradient-to-r from-cyan-glow/[0.08] to-indigo-glow/[0.05] shadow-[0_0_40px_-10px_oklch(0.82_0.16_210/0.4)]",
                status === "done" && "border-emerald-glow/25 bg-emerald-glow/[0.04]",
                status === "error" && "border-rose-glow/40 bg-rose-glow/[0.06]",
                status === "waiting" && "border-white/[0.06] bg-white/[0.015] opacity-60",
              )}
            >
              {/* Index */}
              <div
                className={cn(
                  "shrink-0 font-mono text-[10px] tabular-nums tracking-widest",
                  status === "running" ? "text-cyan-glow" : "text-muted-foreground/60",
                )}
              >
                {String(idx + 1).padStart(2, "0")}
              </div>

              {/* Icon disc */}
              <div
                className={cn(
                  "relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition",
                  status === "running" &&
                    "border-cyan-glow/40 bg-gradient-primary text-white shadow-[0_0_30px_-5px_oklch(0.82_0.16_210/0.6)]",
                  status === "done" && "border-emerald-glow/30 bg-emerald-glow/15 text-emerald-glow",
                  status === "error" && "border-rose-glow/40 bg-rose-glow/15 text-rose-glow",
                  status === "waiting" && "border-white/10 bg-white/[0.03] text-muted-foreground",
                )}
              >
                {status === "running" && (
                  <span className="absolute inset-0 rounded-xl border-2 border-cyan-glow/40 animate-pulse-soft" />
                )}
                {status === "done" ? (
                  <Check className="h-5 w-5" strokeWidth={2.5} />
                ) : status === "error" ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : status === "running" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </div>

              {/* Text */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-sm font-semibold tracking-tight",
                      status === "running" && "shimmer-text",
                    )}
                  >
                    {step.label}
                  </span>
                  {status === "done" && latency != null && (
                    <span className="font-mono text-[10px] text-emerald-glow/90">
                      {latency.toFixed(2)}s
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {hasError
                    ? state?.errors?.[step.key]
                    : status === "running"
                    ? `${step.description}…`
                    : step.description}
                </p>
              </div>

              {/* Status pill */}
              <span
                className={cn(
                  "ml-auto hidden shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest sm:inline-block",
                  status === "running" && "border-cyan-glow/30 text-cyan-glow",
                  status === "done" && "border-emerald-glow/30 text-emerald-glow",
                  status === "error" && "border-rose-glow/40 text-rose-glow",
                  status === "waiting" && "border-white/10 text-muted-foreground/70",
                )}
              >
                {status}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
