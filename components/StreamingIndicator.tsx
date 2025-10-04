// components/StreamingIndicator.tsx

"use client";

import { Loader2, Search, Eye, Lightbulb, ListChecks } from "lucide-react";
import type { StreamingResponse } from "@/lib/types";

interface StreamingIndicatorProps {
  phase: StreamingResponse["type"] | null;
}

const phaseConfig = {
  thinking: {
    icon: Search,
    label: "Analysis",
    description: "Gathering context and analyzing your request...",
    color: "text-blue-500",
  },
  observation: {
    icon: Eye,
    label: "Observation",
    description: "Examining patterns and insights...",
    color: "text-purple-500",
  },
  approach: {
    icon: Lightbulb,
    label: "Approach",
    description: "Formulating strategic approach...",
    color: "text-yellow-500",
  },
  plan: {
    icon: ListChecks,
    label: "Planning",
    description: "Generating execution steps...",
    color: "text-green-500",
  },
  code: {
    icon: Loader2,
    label: "Generating",
    description: "Creating code...",
    color: "text-primary",
  },
};

export function StreamingIndicator({ phase }: StreamingIndicatorProps) {
  const config = phase ? phaseConfig[phase] : null;
  const Icon = config?.icon ?? Loader2;

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-8">
      <div className="relative">
        <Icon
          className={`h-12 w-12 animate-spin ${config?.color ?? "text-primary"}`}
        />
        <div className="absolute inset-0 animate-ping opacity-20">
          <Icon className={`h-12 w-12 ${config?.color ?? "text-primary"}`} />
        </div>
      </div>

      <div className="text-center">
        <h3 className="text-lg font-medium text-foreground mb-1">
          {config?.label ?? "Processing"}
        </h3>
        <p className="text-sm text-muted-foreground">
          {config?.description ?? "Working on your request..."}
        </p>
      </div>

      {/* Progress dots */}
      <div className="flex gap-2 mt-2">
        <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
        <div className="h-2 w-2 rounded-full bg-primary animate-pulse delay-100" />
        <div className="h-2 w-2 rounded-full bg-primary animate-pulse delay-200" />
      </div>
    </div>
  );
}
