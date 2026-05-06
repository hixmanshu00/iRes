import { useState } from "react";
import { ChevronDown, FileText, Sparkles, Quote, Link as LinkIcon, ExternalLink, Calendar, Globe, Download, FileJson, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ResearchState, Source, StepKey } from "@/lib/research-types";
import { Markdown } from "./Markdown";

interface ResultsViewProps {
  state: ResearchState;
}

function scoreTone(score?: number) {
  if (score == null) return { ring: "ring-white/10", text: "text-muted-foreground", label: "—", glow: "" };
  if (score >= 7.5)
    return {
      ring: "ring-emerald-glow/40",
      text: "text-emerald-glow",
      label: "Strong",
      glow: "shadow-[0_0_50px_-10px_oklch(0.78_0.16_165/0.6)]",
    };
  if (score >= 5)
    return {
      ring: "ring-amber-glow/40",
      text: "text-amber-glow",
      label: "Decent",
      glow: "shadow-[0_0_50px_-10px_oklch(0.84_0.16_85/0.55)]",
    };
  return {
    ring: "ring-rose-glow/40",
    text: "text-rose-glow",
    label: "Weak",
    glow: "shadow-[0_0_50px_-10px_oklch(0.72_0.2_20/0.55)]",
  };
}

function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function buildMarkdownExport(state: ResearchState): string {
  const body = state.was_refined && state.refined_report ? state.refined_report : state.report ?? "";
  const lines = [
    `# ${state.topic}`,
    ``,
    `> Critic score: ${state.critic_score?.toFixed(2) ?? "n/a"} · Total time: ${state.metrics?.total_latency_s?.toFixed(2) ?? "n/a"}s`,
    ``,
    body,
    ``,
    `---`,
    ``,
    `## Critic feedback`,
    ``,
    state.feedback ?? "_No feedback._",
    ``,
    `## Sources`,
    ``,
    ...(state.sources ?? []).map(
      (s) => `- [${s.title}](${s.url})${s.domain ? ` — _${s.domain}_` : ""}`,
    ),
  ];
  return lines.join("\n");
}

export function ResultsView({ state }: ResultsViewProps) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [showSources, setShowSources] = useState(false);

  const refined = !!state.was_refined;
  const reportText = refined && state.refined_report ? state.refined_report : state.report ?? "";
  const tone = scoreTone(state.critic_score);

  return (
    <div className="space-y-6 animate-[fade-in_0.6s_ease-out]">
      {/* Report */}
      <section className="glass relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-32 -top-32 h-72 w-72 rounded-full bg-indigo-glow/15 blur-3xl" />
        <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                Report
              </p>
              <h3 className="text-lg font-semibold tracking-tight">{state.topic}</h3>
            </div>
          </div>
          {refined && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/30 bg-emerald-glow/10 px-3 py-1 text-xs font-medium text-emerald-glow">
              <Sparkles className="h-3.5 w-3.5" /> AI Refined
            </span>
          )}
        </div>

        <div className="relative">
          <Markdown source={reportText} />
        </div>

        {refined && state.report && state.report !== state.refined_report && (
          <div className="relative mt-6 rounded-2xl border border-white/10 bg-white/[0.02]">
            <button
              onClick={() => setShowOriginal((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-2 text-muted-foreground">
                <Quote className="h-4 w-4" /> View original draft
              </span>
              <ChevronDown
                className={cn("h-4 w-4 transition-transform", showOriginal && "rotate-180")}
              />
            </button>
            {showOriginal && (
              <div className="border-t border-white/10 px-5 py-4">
                <Markdown source={state.report} />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Critic */}
      <section className="glass rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex shrink-0 flex-col items-center gap-2">
            <div
              className={cn(
                "relative grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-white/[0.06] to-white/[0.02] ring-2",
                tone.ring,
                tone.glow,
              )}
            >
              <div className="text-center">
                <div className={cn("font-mono text-3xl font-bold tabular-nums", tone.text)}>
                  {state.critic_score != null ? state.critic_score.toFixed(1) : "—"}
                </div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                  / 10
                </div>
              </div>
            </div>
            <span className={cn("font-mono text-[10px] uppercase tracking-widest", tone.text)}>
              {tone.label}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Critic feedback
            </p>
            <h3 className="mt-1 text-lg font-semibold tracking-tight">How the draft scored</h3>
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-sm leading-relaxed text-foreground/90">
              {state.feedback ? <Markdown source={state.feedback} /> : (
                <span className="text-muted-foreground italic">No feedback returned.</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sources */}
      <section className="glass overflow-hidden rounded-3xl">
        <button
          onClick={() => setShowSources((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left transition hover:bg-white/[0.02]"
        >
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-cyan-glow">
              <LinkIcon className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                Sources
              </p>
              <h3 className="text-base font-semibold tracking-tight">
                {state.sources?.length ?? 0} references
              </h3>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "h-5 w-5 text-muted-foreground transition-transform",
              showSources && "rotate-180",
            )}
          />
        </button>
        {showSources && (
          <div className="space-y-3 border-t border-white/5 px-6 pb-6 pt-4">
            {(state.sources ?? []).map((src) => (
              <SourceCard key={String(src.id)} src={src} />
            ))}
            {(!state.sources || state.sources.length === 0) && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No sources captured for this run.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Metrics */}
      <section>
        <div className="mb-3 flex items-center gap-2 px-1">
          <Timer className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Step latency
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <MetricTile label="Search" value={state.metrics?.search_latency_s} step="search" />
          <MetricTile label="Reader" value={state.metrics?.reader_latency_s} step="reader" />
          <MetricTile label="Writer" value={state.metrics?.writer_latency_s} step="writer" />
          <MetricTile label="Critic" value={state.metrics?.critic_latency_s} step="critic" />
          <MetricTile label="Refiner" value={state.metrics?.refiner_latency_s} step="refiner" />
          <MetricTile label="Total" value={state.metrics?.total_latency_s} highlight />
        </div>
      </section>

      {/* Export */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <div>
          <p className="text-sm font-medium">Export this run</p>
          <p className="text-xs text-muted-foreground">
            Take it offline as Markdown or raw JSON.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() =>
              downloadFile(
                `${slug(state.topic)}.md`,
                buildMarkdownExport(state),
                "text/markdown;charset=utf-8",
              )
            }
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium transition hover:border-cyan-glow/40 hover:bg-cyan-glow/[0.08] hover:text-cyan-glow"
          >
            <Download className="h-4 w-4" /> Markdown
          </button>
          <button
            onClick={() =>
              downloadFile(
                `${slug(state.topic)}.json`,
                JSON.stringify(state, null, 2),
                "application/json",
              )
            }
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium transition hover:border-indigo-glow/40 hover:bg-indigo-glow/[0.08] hover:text-indigo-glow"
          >
            <FileJson className="h-4 w-4" /> JSON
          </button>
        </div>
      </section>
    </div>
  );
}

function slug(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "research"
  );
}

function SourceCard({ src }: { src: Source }) {
  const conf = Math.max(0, Math.min(1, src.confidence ?? 0));
  const confPct = Math.round(conf * 100);
  return (
    <div className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-cyan-glow/30 hover:bg-white/[0.035]">
      <div className="flex items-start justify-between gap-3">
        <a
          href={src.url}
          target="_blank"
          rel="noreferrer noopener"
          className="line-clamp-2 text-sm font-semibold text-foreground transition group-hover:text-cyan-glow"
        >
          {src.title || src.url}
        </a>
        <a
          href={src.url}
          target="_blank"
          rel="noreferrer noopener"
          className="shrink-0 text-muted-foreground transition hover:text-foreground"
          aria-label="Open source"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
      {src.snippet && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {src.snippet}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {src.domain && (
          <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-foreground/80">
            <Globe className="h-3 w-3" /> {src.domain}
          </span>
        )}
        {src.publish_date && (
          <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-foreground/80">
            <Calendar className="h-3 w-3" /> {src.publish_date}
          </span>
        )}
        {src.confidence != null && (
          <div className="ml-auto flex items-center gap-2">
            <span className="font-mono text-[10px] text-muted-foreground">conf</span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-glow to-indigo-glow"
                style={{ width: `${confPct}%` }}
              />
            </div>
            <span className="font-mono text-[10px] tabular-nums text-foreground/80">{confPct}%</span>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricTile({
  label,
  value,
  step,
  highlight,
}: {
  label: string;
  value?: number;
  step?: StepKey;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 transition",
        highlight
          ? "border-cyan-glow/30 bg-gradient-to-br from-cyan-glow/[0.08] to-indigo-glow/[0.05]"
          : "border-white/10 bg-white/[0.02] hover:bg-white/[0.04]",
      )}
    >
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          "mt-1 font-mono text-xl font-semibold tabular-nums",
          highlight ? "text-cyan-glow" : "text-foreground",
        )}
      >
        {value != null ? `${value.toFixed(2)}s` : "—"}
      </div>
    </div>
  );
}
