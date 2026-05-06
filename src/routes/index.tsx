import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Menu, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

import { Toaster } from "@/components/ui/sonner";
import { AppSidebar } from "@/components/research/AppSidebar";
import { Hero } from "@/components/research/Hero";
import { PipelineTracker } from "@/components/research/PipelineTracker";
import { ResultsView } from "@/components/research/ResultsView";
import {
  API_BASE,
  getRun,
  listRuns,
  startResearch,
  streamResearch,
} from "@/lib/research-api";
import type { ResearchState, RunListItem, StepKey } from "@/lib/research-types";
import { STEPS } from "@/lib/research-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iRes Studio — Multi-agent research, in real time" },
      { name: "description", content: "iRes Studio runs a five-agent research pipeline — search, scrape, write, critique, refine — and streams every step live." },
      { property: "og:title", content: "iRes Studio" },
      { property: "og:description", content: "Multi-agent AI research, streamed in real time." },
    ],
  }),
  component: Index,
});

function Index() {
  const [runs, setRuns] = useState<RunListItem[]>([]);
  const [runsLoading, setRunsLoading] = useState(true);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [state, setState] = useState<ResearchState | null>(null);
  const [currentStep, setCurrentStep] = useState<StepKey | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Set<StepKey>>(new Set());
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const stopStreamRef = useRef<(() => void) | null>(null);

  // true = show hero; false = show pipeline/results
  const showHero = !state && !running;

  const refreshRuns = useCallback(async () => {
    if (!API_BASE) { setRunsLoading(false); return; }
    try { setRuns(await listRuns()); }
    catch (e) { console.warn("Could not load runs", e); }
    finally { setRunsLoading(false); }
  }, []);

  useEffect(() => { void refreshRuns(); }, [refreshRuns]);
  useEffect(() => () => stopStreamRef.current?.(), []);

  const resetPipelineUI = () => {
    setCurrentStep(null);
    setCompletedSteps(new Set());
    setFinished(false);
  };

  const handleNewResearch = () => {
    stopStreamRef.current?.();
    setActiveRunId(null);
    setState(null);
    resetPipelineUI();
    setRunning(false);
    setMobileSidebarOpen(false);
  };

  const handleSubmit = async (topic: string) => {
    if (!API_BASE) {
      toast.error("Backend not configured", { description: "Set VITE_API_URL to your FastAPI base URL and reload." });
      return;
    }
    stopStreamRef.current?.();
    setRunning(true);
    setFinished(false);
    setState({ run_id: "", topic });
    setCurrentStep("search");
    setCompletedSteps(new Set());

    try {
      const { run_id } = await startResearch(topic);
      setActiveRunId(run_id);
      setState((s) => ({ ...(s ?? { topic }), run_id }));

      const orderIdx = (k: StepKey) => STEPS.findIndex((s) => s.key === k);

      stopStreamRef.current = streamResearch(run_id, {
        onEvent: (evt) => {
          setState(evt.state);
          setCompletedSteps((prev) => {
            const next = new Set(prev);
            const idx = orderIdx(evt.step);
            STEPS.slice(0, idx + 1).forEach((s) => next.add(s.key));
            return next;
          });
          const nextIdx = orderIdx(evt.step) + 1;
          setCurrentStep(nextIdx < STEPS.length ? STEPS[nextIdx].key : evt.step);
          if (evt.step === "refiner") {
            setFinished(true);
            setCurrentStep(null);
            setRunning(false);
            void refreshRuns();
          }
        },
        onError: () => {
          toast.error("Stream interrupted", { description: "We lost the connection to the pipeline." });
          setRunning(false);
        },
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error("Could not start research", { description: msg });
      setRunning(false);
      resetPipelineUI();
    }
  };

  const handleSelectRun = async (id: string) => {
    if (id === activeRunId && state) return;
    stopStreamRef.current?.();
    setRunning(false);
    setMobileSidebarOpen(false);
    setActiveRunId(id);
    setState(null);
    resetPipelineUI();
    try {
      const run = await getRun(id);
      setState(run);
      setCompletedSteps(new Set(STEPS.map((s) => s.key)));
      setFinished(true);
    } catch (e) {
      toast.error("Could not load run", { description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const showResults = useMemo(() => {
    if (!state || running) return false;
    return Boolean(state.report || state.refined_report);
  }, [state, running]);

  return (
    <div className="relative flex min-h-svh w-full">
      {/* Ambient globs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-indigo-glow/[0.06] blur-3xl animate-blob" />
        <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-cyan-glow/[0.05] blur-3xl animate-blob [animation-delay:-8s]" />
      </div>

      {/* Mobile sidebar overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity md:hidden ${mobileSidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setMobileSidebarOpen(false)}
      />
      <div className={`fixed inset-y-0 left-0 z-50 transition-transform md:hidden ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <AppSidebar runs={runs} loading={runsLoading} activeRunId={activeRunId} onNewResearch={handleNewResearch} onSelectRun={handleSelectRun} collapsed={false} onToggle={() => setMobileSidebarOpen(false)} />
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <AppSidebar runs={runs} loading={runsLoading} activeRunId={activeRunId} onNewResearch={handleNewResearch} onSelectRun={handleSelectRun} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((v) => !v)} />
      </div>

      {/* Main */}
      <main className="relative min-w-0 flex-1 flex flex-col">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-background/60 px-4 py-3 backdrop-blur-xl md:hidden">
          <button onClick={() => setMobileSidebarOpen(true)} className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-foreground" aria-label="Open menu">
            <Menu className="h-4 w-4" />
          </button>
          <span className="font-semibold tracking-tight">iRes Studio</span>
          <span className="w-9" />
        </div>

        <AnimatePresence mode="wait">
          {showHero ? (
            /* ── Hero view ── */
            <motion.div
              key="hero"
              className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
            >
              <div className="w-full max-w-5xl px-4 sm:px-0">
                <Hero onSubmit={handleSubmit} running={running} initialTopic="" />

                {!API_BASE && (
                  <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-amber-glow/30 bg-amber-glow/[0.06] p-4 text-sm text-amber-glow">
                    <strong className="font-semibold">Backend not configured.</strong>{" "}
                    Set <code className="font-mono text-xs">VITE_API_URL</code> to your FastAPI base URL, then restart.
                  </div>
                )}

                <div className="mx-auto mt-10 sm:mt-16 max-w-3xl">
                  <FeatureGrid />
                </div>
              </div>
            </motion.div>
          ) : (
            /* ── Pipeline / Results view ── */
            <motion.div
              key="pipeline"
              className="flex flex-1 flex-col"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
            >
              {/* Sticky top bar with topic + New Research */}
              <div className="sticky top-0 z-20 border-b border-white/[0.06] bg-background/70 backdrop-blur-xl">
                <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate text-sm text-foreground/80">{state?.topic}</span>
                  </div>
                  <button
                    onClick={handleNewResearch}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/70 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Research
                  </button>
                </div>
              </div>

              <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                {(running || (state && !showResults)) && (
                  <PipelineTracker current={currentStep} completed={completedSteps} state={state} finished={finished} />
                )}
                {showResults && state && (
                  <ResultsView state={state} />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Toaster />
    </div>
  );
}

function FeatureGrid() {
  const items = [
    { title: "Live SSE streaming", desc: "Watch each agent's state arrive the moment it's produced." },
    { title: "Self-critique loop", desc: "A critic chain scores the draft and triggers refinement when it's weak." },
    { title: "Cited sources", desc: "Every claim is traceable to the URL, snippet, and confidence the reader captured." },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((it, i) => (
        <div key={it.title} className="glass rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-white/15" style={{ animation: `slide-up 0.5s ${i * 0.08}s both cubic-bezier(0.22,1,0.36,1)` }}>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-glow">0{i + 1}</div>
          <h3 className="mt-2 text-base font-semibold tracking-tight">{it.title}</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">{it.desc}</p>
        </div>
      ))}
    </div>
  );
}
