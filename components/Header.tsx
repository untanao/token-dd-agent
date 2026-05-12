import { Sparkles } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-border/60 bg-bg/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-accent to-accent-dim flex items-center justify-center glow-accent">
            <Sparkles className="w-5 h-5 text-bg" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight">
              Token DD Agent
            </h1>
            <p className="text-xs text-gray-400">
              AI-powered crypto due diligence · powered by Kimi K2
            </p>
          </div>
        </div>
        <div className="hidden sm:inline-flex items-center gap-2 text-xs text-gray-400 px-3 py-1.5 rounded-md border border-border">
          <span>not financial advice · DYOR</span>
        </div>
      </div>
    </header>
  );
}
