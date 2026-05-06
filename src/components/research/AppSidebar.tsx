import { Sparkles, Plus, Clock, History, PanelLeftClose, PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RunListItem } from "@/lib/research-types";
import { Button } from "@/components/ui/button";

interface AppSidebarProps {
  runs: RunListItem[];
  loading?: boolean;
  activeRunId?: string | null;
  onNewResearch: () => void;
  onSelectRun: (id: string) => void;
  collapsed: boolean;
  onToggle: () => void;
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function scoreColor(score?: number) {
  if (score == null) return "text-muted-foreground border-border";
  if (score >= 7.5) return "text-emerald-glow border-emerald-glow/40 bg-emerald-glow/10";
  if (score >= 5) return "text-amber-glow border-amber-glow/40 bg-amber-glow/10";
  return "text-rose-glow border-rose-glow/40 bg-rose-glow/10";
}

export function AppSidebar({
  runs,
  loading,
  activeRunId,
  onNewResearch,
  onSelectRun,
  collapsed,
  onToggle,
}: AppSidebarProps) {
  return (
    <aside
      className={cn(
        "relative shrink-0 transition-[width] duration-300 ease-out",
        collapsed ? "w-[68px]" : "w-[296px]",
      )}
    >
      <div className={cn(
        "glass-strong fixed top-0 flex h-svh flex-col overflow-hidden transition-[width] duration-300 ease-out",
        collapsed ? "w-[68px]" : "w-[296px]",
      )}>
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 px-4 pt-5 pb-4">
          <div className={cn("flex items-center gap-2.5", collapsed && "justify-center w-full")}>
            <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-vibrant ring-glow-accent">
              <Sparkles className="h-4 w-4 text-white" strokeWidth={2.5} />
            </div>
            {!collapsed && (
              <div className="flex flex-col leading-tight">
                <span className="text-base font-bold tracking-tight">iRes</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Studio
                </span>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={onToggle}
              aria-label="Collapse sidebar"
              className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            onClick={onToggle}
            aria-label="Expand sidebar"
            className="mx-auto mb-3 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        )}

        {/* New research */}
        <div className="px-3">
          <Button
            onClick={onNewResearch}
            className={cn(
              "group relative w-full overflow-hidden border border-white/10 bg-gradient-primary text-primary-foreground shadow-[0_8px_30px_-10px_oklch(0.78_0.16_215/0.5)] transition hover:brightness-110",
              collapsed && "h-10 w-10 p-0",
            )}
          >
            <Plus className="h-4 w-4" />
            {!collapsed && <span className="ml-1 font-medium">New Research</span>}
          </Button>
        </div>

        {/* History header */}
        {!collapsed && (
          <div className="mt-6 flex items-center gap-2 px-5 pb-2">
            <History className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Recent runs
            </span>
          </div>
        )}

        {/* List */}
        <div className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-4">
          {loading && (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl border border-white/5 bg-white/[0.02]"
                />
              ))}
            </div>
          )}

          {!loading && runs.length === 0 && !collapsed && (
            <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-muted-foreground">
              Your past research runs will appear here.
            </div>
          )}

          <ul className="space-y-1.5">
            {runs.map((r) => {
              const active = r.run_id === activeRunId;
              return (
                <li key={r.run_id}>
                  <button
                    onClick={() => onSelectRun(r.run_id)}
                    className={cn(
                      "group w-full rounded-xl border px-3 py-2.5 text-left transition",
                      "border-white/5 hover:border-white/15 hover:bg-white/[0.04]",
                      active && "border-cyan-glow/40 bg-cyan-glow/[0.06] ring-1 ring-cyan-glow/20",
                      collapsed && "flex items-center justify-center px-0 py-2",
                    )}
                    title={r.topic}
                  >
                    {collapsed ? (
                      <div
                        className={cn(
                          "h-2 w-2 rounded-full",
                          active ? "bg-cyan-glow" : "bg-white/20",
                        )}
                      />
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <span className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground/90">
                            {r.topic}
                          </span>
                          {r.critic_score != null && (
                            <span
                              className={cn(
                                "shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px]",
                                scoreColor(r.critic_score),
                              )}
                            >
                              {r.critic_score.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>{relativeTime(r.created_at)}</span>
                          {r.total_latency_s != null && (
                            <>
                              <span className="opacity-40">•</span>
                              <span className="font-mono">{r.total_latency_s.toFixed(1)}s</span>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {!collapsed && (
          <div className="border-t border-white/5 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70">
            v1.0 · multi-agent
          </div>
        )}
      </div>
    </aside>
  );
}
