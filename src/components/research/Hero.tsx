import { AnimatedAIChat } from "@/components/ui/animated-ai-chat";

interface HeroProps {
  onSubmit: (topic: string) => void;
  running: boolean;
  initialTopic?: string;
}

export function Hero({ onSubmit, running, initialTopic }: HeroProps) {
  return (
    <section className="relative flex flex-col items-center justify-center py-6 sm:py-8">
      {/* Ambient glows — hidden on mobile to avoid overflow */}
      <div className="pointer-events-none hidden sm:block absolute top-0 left-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-violet-500/10 rounded-full blur-[128px] animate-pulse" />
      <div className="pointer-events-none hidden sm:block absolute bottom-0 right-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-indigo-500/10 rounded-full blur-[128px] animate-pulse delay-700" />
      <div className="pointer-events-none hidden sm:block absolute top-1/4 right-1/3 w-48 sm:w-64 h-48 sm:h-64 bg-fuchsia-500/10 rounded-full blur-[96px] animate-pulse delay-1000" />

      <AnimatedAIChat
        onSubmit={onSubmit}
        running={running}
        initialTopic={initialTopic}
      />
    </section>
  );
}
