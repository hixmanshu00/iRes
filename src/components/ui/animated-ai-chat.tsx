import { useEffect, useRef, useCallback } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  FileSearch,
  GitCompare,
  Layers,
  TrendingUp,
  SendIcon,
  XIcon,
  LoaderIcon,
  Command,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import * as React from "react";

// ── Auto-resize hook ──────────────────────────────────────────────────────────

function useAutoResizeTextarea({ minHeight, maxHeight }: { minHeight: number; maxHeight?: number }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = `${minHeight}px`;
      if (!reset) {
        el.style.height = `${Math.max(minHeight, Math.min(el.scrollHeight, maxHeight ?? Infinity))}px`;
      }
    },
    [minHeight, maxHeight],
  );

  useEffect(() => {
    if (textareaRef.current) textareaRef.current.style.height = `${minHeight}px`;
  }, [minHeight]);

  useEffect(() => {
    window.addEventListener("resize", () => adjustHeight());
    return () => window.removeEventListener("resize", () => adjustHeight());
  }, [adjustHeight]);

  return { textareaRef, adjustHeight };
}

// ── Inline Textarea with focus ring ──────────────────────────────────────────

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  containerClassName?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, containerClassName, ...props }, ref) => {
    const [focused, setFocused] = React.useState(false);
    return (
      <div className={cn("relative", containerClassName)}>
        <textarea
          ref={ref}
          className={cn(
            "flex w-full bg-transparent px-3 py-2 text-sm placeholder:text-white/20",
            "border-none outline-none resize-none disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
        <AnimatePresence>
          {focused && (
            <motion.span
              className="absolute inset-0 rounded-[inherit] pointer-events-none ring-1 ring-violet-500/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            />
          )}
        </AnimatePresence>
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

// ── Types ─────────────────────────────────────────────────────────────────────

interface CommandSuggestion {
  icon: React.ReactNode;
  label: string;
  description: string;
  prefix: string;
  query: string;
}

interface AnimatedAIChatProps {
  onSubmit: (topic: string) => void;
  running?: boolean;
  initialTopic?: string;
}

// ── Main component ────────────────────────────────────────────────────────────

export function AnimatedAIChat({ onSubmit, running = false, initialTopic = "" }: AnimatedAIChatProps) {
  const [value, setValue] = useState(initialTopic);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [recentCommand, setRecentCommand] = useState<string | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [inputFocused, setInputFocused] = useState(false);
  const commandPaletteRef = useRef<HTMLDivElement>(null);

  const { textareaRef, adjustHeight } = useAutoResizeTextarea({ minHeight: 60, maxHeight: 200 });

  useEffect(() => { setValue(initialTopic); }, [initialTopic]);

  const commandSuggestions: CommandSuggestion[] = [
    { icon: <FileSearch className="w-4 h-4" />, label: "Latest News", description: "Breaking developments", prefix: "/news",    query: "latest news and developments about " },
    { icon: <GitCompare  className="w-4 h-4" />, label: "Compare",     description: "Side-by-side analysis", prefix: "/compare", query: "compare and contrast " },
    { icon: <Layers      className="w-4 h-4" />, label: "Deep Dive",   description: "Comprehensive research", prefix: "/deep",    query: "comprehensive deep dive into " },
    { icon: <TrendingUp  className="w-4 h-4" />, label: "Trends",      description: "Market & trend analysis", prefix: "/trend",   query: "trends and future outlook for " },
  ];

  // Show command palette when user types /
  useEffect(() => {
    if (value.startsWith("/") && !value.includes(" ")) {
      setShowCommandPalette(true);
      const idx = commandSuggestions.findIndex((c) => c.prefix.startsWith(value));
      setActiveSuggestion(idx >= 0 ? idx : -1);
    } else {
      setShowCommandPalette(false);
    }
  }, [value]);

  useEffect(() => {
    const fn = (e: MouseEvent) => setMousePosition({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", fn);
    return () => window.removeEventListener("mousemove", fn);
  }, []);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      const btn = document.querySelector("[data-command-button]");
      if (commandPaletteRef.current && !commandPaletteRef.current.contains(e.target as Node) && !btn?.contains(e.target as Node)) {
        setShowCommandPalette(false);
      }
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const selectSuggestion = (index: number) => {
    const s = commandSuggestions[index];
    setValue(s.query);
    setShowCommandPalette(false);
    setRecentCommand(s.label);
    setTimeout(() => setRecentCommand(null), 2000);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showCommandPalette) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActiveSuggestion((p) => (p < commandSuggestions.length - 1 ? p + 1 : 0)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActiveSuggestion((p) => (p > 0 ? p - 1 : commandSuggestions.length - 1)); }
      else if (e.key === "Tab" || e.key === "Enter") { e.preventDefault(); if (activeSuggestion >= 0) selectSuggestion(activeSuggestion); }
      else if (e.key === "Escape") { e.preventDefault(); setShowCommandPalette(false); }
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const t = value.trim();
    if (!t || running) return;
    onSubmit(t);
  };

  return (
    <div className="w-full max-w-2xl mx-auto relative">
      <motion.div
        className="relative z-10 space-y-12"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        {/* Heading */}
        <div className="text-center space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-block"
          >
            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white/90 to-white/40 pb-1">
              How can I help today?
            </h1>
            <motion.div
              className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "100%", opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            />
          </motion.div>
          <motion.p
            className="text-sm text-white/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            Type a research topic or use a / command
          </motion.p>
        </div>

        {/* Input card */}
        <motion.div
          className="relative backdrop-blur-2xl bg-white/[0.02] rounded-2xl border border-white/[0.05] shadow-2xl"
          initial={{ scale: 0.98 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          {/* Command palette */}
          <AnimatePresence>
            {showCommandPalette && (
              <motion.div
                ref={commandPaletteRef}
                className="absolute left-4 right-4 bottom-full mb-2 backdrop-blur-xl bg-black/90 rounded-lg z-50 shadow-lg border border-white/10 overflow-hidden"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 5 }}
                transition={{ duration: 0.15 }}
              >
                <div className="py-1 bg-black/95">
                  {commandSuggestions.map((s, i) => (
                    <motion.div
                      key={s.prefix}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer",
                        activeSuggestion === i ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5",
                      )}
                      onClick={() => selectSuggestion(i)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <div className="w-5 h-5 flex items-center justify-center text-white/60">{s.icon}</div>
                      <div className="font-medium">{s.label}</div>
                      <div className="text-white/40 text-xs ml-1">{s.prefix}</div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Textarea */}
          <div className="p-4">
            <Textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => { setValue(e.target.value); adjustHeight(); }}
              onKeyDown={handleKeyDown}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="Ask a research question..."
              containerClassName="w-full"
              className="w-full px-4 py-3 text-white/90 text-sm min-h-[60px]"
              style={{ overflow: "hidden" }}
              disabled={running}
            />
          </div>

          {/* Toolbar */}
          <div className="p-4 border-t border-white/[0.05] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <motion.button
                type="button"
                data-command-button
                onClick={(e) => { e.stopPropagation(); setShowCommandPalette((v) => !v); }}
                whileTap={{ scale: 0.94 }}
                className={cn(
                  "p-2 text-white/40 hover:text-white/90 rounded-lg transition-colors relative group",
                  showCommandPalette && "bg-white/10 text-white/90",
                )}
              >
                <Command className="w-4 h-4" />
                <motion.span className="absolute inset-0 bg-white/[0.05] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.button>

              <AnimatePresence>
                {recentCommand && (
                  <motion.span
                    className="text-[10px] font-mono text-white/40"
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {recentCommand} active
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              onClick={handleSend}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              disabled={running || !value.trim()}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                value.trim() && !running
                  ? "bg-white text-[#0A0A0B] shadow-lg shadow-white/10"
                  : "bg-white/[0.05] text-white/40",
              )}
            >
              {running ? (
                <><LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" /><span>Running…</span></>
              ) : (
                <><SendIcon className="w-4 h-4" /><span>Send</span></>
              )}
            </motion.button>
          </div>
        </motion.div>

        {/* Suggestion chips */}
        <div className="flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-webkit-overflow-scrolling:touch]">
          {commandSuggestions.map((s, i) => (
            <motion.button
              key={s.prefix}
              onClick={() => selectSuggestion(i)}
              disabled={running}
              className="flex shrink-0 items-center gap-2 px-3 py-2 bg-white/[0.02] hover:bg-white/[0.05] rounded-lg text-sm text-white/60 hover:text-white/90 transition-all relative group border border-white/[0.04] hover:border-white/[0.09] disabled:opacity-30"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              {s.icon}
              <span>{s.label}</span>
              <motion.div
                className="absolute inset-0 border border-white/[0.05] rounded-lg"
                initial={false}
                animate={{ opacity: [0, 1], scale: [0.98, 1] }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              />
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Mouse-follow glow on focus */}
      {inputFocused && (
        <motion.div
          className="fixed w-[50rem] h-[50rem] rounded-full pointer-events-none z-0 opacity-[0.02] bg-gradient-to-r from-violet-500 via-fuchsia-500 to-indigo-500 blur-[96px]"
          animate={{ x: mousePosition.x - 400, y: mousePosition.y - 400 }}
          transition={{ type: "spring", damping: 25, stiffness: 150, mass: 0.5 }}
        />
      )}
    </div>
  );
}

export function TypingDots() {
  return (
    <div className="flex items-center ml-1">
      {[1, 2, 3].map((dot) => (
        <motion.div
          key={dot}
          className="w-1.5 h-1.5 bg-white/90 rounded-full mx-0.5"
          initial={{ opacity: 0.3 }}
          animate={{ opacity: [0.3, 0.9, 0.3], scale: [0.85, 1.1, 0.85] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: dot * 0.15, ease: "easeInOut" }}
          style={{ boxShadow: "0 0 4px rgba(255,255,255,0.3)" }}
        />
      ))}
    </div>
  );
}
