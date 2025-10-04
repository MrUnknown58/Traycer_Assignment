// lib/types/plan.types.ts

import type { ThinkingIteration, PlanStep } from "./agent.types";

export interface Plan {
  id: string;
  title: string;
  description: string;
  userIntent: string;
  status: PlanStatus;
  steps: PlanStep[];
  analysis?: AnalysisResult;
  observations?: string[];
  approach?: string;
  createdAt: Date;
  updatedAt: Date;
  tags?: string[];
}

export type PlanStatus =
  | "draft"
  | "ready"
  | "executing"
  | "completed"
  | "failed";

export type StepType =
  | "create"
  | "modify"
  | "delete"
  | "refactor"
  | "test"
  | "documentation";

export type StepStatus =
  | "pending"
  | "in-progress"
  | "completed"
  | "skipped"
  | "error";

export interface AnalysisResult {
  summary: string;
  contextGathered: string[];
  confidence: number;
  iterations: ThinkingIteration[];
  finalThought?: string;
  keywords?: string[];
  relatedFiles?: string[];
}

export interface PlanExecution {
  planId: string;
  startedAt: Date;
  completedAt?: Date;
  currentStep: number;
  results: StepExecutionResult[];
}

export interface StepExecutionResult {
  stepId: string;
  status: StepStatus;
  output?: string;
  error?: string;
  startedAt: Date;
  completedAt?: Date;
}
