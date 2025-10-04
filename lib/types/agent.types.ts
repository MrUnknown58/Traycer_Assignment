// lib/types/agent.types.ts

import type { FileNode, FileContent, DependencyInfo } from "./codebase.types";

export type AgentType =
  | "analysis"
  | "observation"
  | "approach"
  | "planning"
  | "review";

export type AgentStatus =
  | "idle"
  | "thinking"
  | "analyzing"
  | "completed"
  | "error";

export interface AgentContext {
  code: string;
  fileName: string;
  projectPath?: string;
  userIntent: string;
  fileTree?: FileNode[];
  dependencies?: DependencyInfo[];
  projectFiles?: FileContent[];
}

export interface AgentResponse<T = any> {
  agentType: AgentType;
  status: AgentStatus;
  content: T;
  metadata?: Record<string, any>;
  timestamp: Date;
  confidence?: number;
}

export interface ThinkingIteration {
  iterationNumber: number;
  thought: string;
  toolsUsed: string[];
  contextGathered: string[];
  confidence: number;
  timestamp: Date;
}

export interface AnalysisAgentResponse extends AgentResponse {
  agentType: "analysis";
  content: {
    summary: string;
    iterations: ThinkingIteration[];
    finalThought: string;
    contextGathered: string[];
    confidence: number;
  };
}

export interface ObservationInsight {
  id: string;
  insight: string;
  sourceFile?: string;
  impact?: "low" | "medium" | "high";
}

export interface ObservationAgentResponse extends AgentResponse {
  agentType: "observation";
  content: {
    observations: ObservationInsight[];
    iterations: ThinkingIteration[];
    finalThought: string;
    contextGathered: string[];
    confidence: number;
  };
}

export interface ApproachStrategy {
  id: string;
  title: string;
  description: string;
  rationale: string;
  relatedFiles: string[];
}

export interface ApproachAgentResponse extends AgentResponse {
  agentType: "approach";
  content: {
    strategy: ApproachStrategy;
    supportingPatterns: string[];
    riskAssessment: string[];
    iterations: ThinkingIteration[];
    finalThought: string;
    confidence: number;
  };
}

export interface PlanningAgentResponse extends AgentResponse {
  agentType: "planning";
  content: {
    steps: PlanStep[];
    dependencies: StepDependency[];
    estimatedComplexity: "low" | "medium" | "high";
    iterations: ThinkingIteration[];
    finalThought: string;
    confidence: number;
  };
}

export interface PlanStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  type: "create" | "modify" | "delete" | "refactor" | "test" | "documentation";
  targetFiles: string[];
  dependencies: string[];
  status: "pending" | "in-progress" | "completed" | "skipped" | "error";
  estimatedTime?: string;
  actualTime?: string;
  generatedCode?: string;
  diffPreview?: string;
  metadata?: Record<string, any>;
}

export interface StepDependency {
  fromStepId: string;
  toStepId: string;
  type: "blocks" | "requires" | "optional";
}

export interface StreamingResponse {
  type: "thinking" | "observation" | "approach" | "plan" | "code";
  content: string;
  isComplete: boolean;
  progress?: number;
  metadata?: Record<string, any>;
}
