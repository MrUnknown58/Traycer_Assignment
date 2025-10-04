// components/PlanningPanel.tsx

"use client";

import { useState } from "react";
import { Loader2, Sparkles, ChevronDown, ChevronRight } from "lucide-react";
import { usePlannerStore } from "@/lib/store/usePlannerStore";
import { PlanStepCard } from "@/components/PlanStepCard";
import { StreamingIndicator } from "@/components/StreamingIndicator";
import type { PlanStep } from "@/lib/types";

export function PlanningPanel() {
  const {
    currentPlan,
    isStreaming,
    streamingPhase,
    selectedStepId,
    expandedSteps,
    selectStep,
    toggleStepExpanded,
    expandAllSteps,
    collapseAllSteps,
  } = usePlannerStore();

  const [showAnalysis, setShowAnalysis] = useState(true);

  if (!currentPlan && !isStreaming) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-12 text-center text-slate-200/90">
        <Sparkles className="mb-6 h-12 w-12 text-sky-300" />
        <h3 className="text-xl font-semibold text-white">
          Craft your next build strategy
        </h3>
        <p className="mt-3 max-w-md text-sm text-slate-300/80">
          Describe your goal in the chat below and Traycer will translate it
          into a confident, multi-step execution plan you can iterate on.
        </p>
      </div>
    );
  }

  if (isStreaming && !currentPlan) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <StreamingIndicator phase={streamingPhase} />
      </div>
    );
  }

  const allExpanded = currentPlan?.steps.every((step) =>
    expandedSteps.has(step.id)
  );
  const expandedCount = expandedSteps.size;

  return (
    <div className="flex h-full min-h-0 flex-col text-slate-200">
      <div className="relative overflow-hidden rounded-t-[26px] border-b border-white/10 px-6 py-6">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,_rgba(56,189,248,0.12),_transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(147,197,253,0.18),_transparent_60%)]" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.35em] text-slate-200/70">
              <Sparkles className="h-4 w-4 text-sky-300" />
              Execution Plan
            </div>
            <h2 className="text-2xl font-semibold text-white md:text-3xl">
              {currentPlan?.title}
            </h2>
            <p className="text-sm text-slate-200/80">
              {currentPlan?.description}
            </p>
          </div>

          <div className="flex flex-col gap-2 text-xs text-slate-200/80">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.7)]" />
              {currentPlan?.steps.length ?? 0} steps orchestrated
            </div>
            {isStreaming && (
              <div className="flex items-center gap-2 rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-1 text-sky-100">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Streaming updates...
              </div>
            )}
          </div>
        </div>

        {currentPlan?.analysis && (
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/10 p-4">
            <button
              onClick={() => setShowAnalysis(!showAnalysis)}
              className="flex w-full items-center justify-between text-left text-sm font-medium text-white/90"
            >
              <span className="flex items-center gap-2">
                {showAnalysis ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                Strategy insights
              </span>
              <span className="text-xs text-slate-200/80">
                {Math.round(currentPlan.analysis.confidence * 100)}% model
                confidence
              </span>
            </button>

            {showAnalysis && (
              <div className="mt-3 space-y-3 text-sm text-slate-200/85">
                <p>{currentPlan.analysis.finalThought}</p>
                {currentPlan.tags && currentPlan.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {currentPlan.tags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-slate-100"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-b border-white/10 px-6 py-3 text-xs text-slate-300">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/90">
            {currentPlan?.steps.length ?? 0} total steps
          </span>
          <span className="hidden md:inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/90">
            {expandedCount} expanded
          </span>
        </div>
        <button
          onClick={allExpanded ? collapseAllSteps : expandAllSteps}
          className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/20"
        >
          {allExpanded ? "Collapse all" : "Expand all"}
        </button>
      </div>

      <div className="flex-1 min-h-0 px-6 py-5 scrollbar-hide">
        <div className="relative">
          <div className="pointer-events-none absolute left-3 top-2 bottom-4 w-px bg-white/10" />
          <div className="space-y-4">
            {currentPlan?.steps.map((step, index) => {
              const accent =
                timelineAccent[step.type] ?? "bg-slate-200 shadow-slate-300/30";
              return (
                <div
                  key={step.id || `step-${step.stepNumber}-${index}`}
                  className="relative pl-8"
                >
                  <span
                    className={`absolute left-0 top-6 h-3 w-3 -translate-x-1/2 rounded-full ${accent} shadow-[0_0_14px_rgba(255,255,255,0.35)]`}
                  />
                  <PlanStepCard
                    step={step}
                    isSelected={selectedStepId === step.id}
                    isExpanded={expandedSteps.has(step.id)}
                    onSelect={() => selectStep(step.id)}
                    onToggleExpand={() => toggleStepExpanded(step.id)}
                    showDependencies={index > 0}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

const timelineAccent: Record<PlanStep["type"], string> = {
  create: "bg-emerald-400 shadow-emerald-500/30",
  modify: "bg-sky-400 shadow-sky-500/30",
  delete: "bg-rose-400 shadow-rose-500/30",
  refactor: "bg-violet-400 shadow-violet-500/30",
  test: "bg-amber-400 shadow-amber-500/30",
  documentation: "bg-slate-200 shadow-slate-300/30",
};
