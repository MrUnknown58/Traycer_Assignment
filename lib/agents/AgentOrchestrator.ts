// lib/agents/AgentOrchestrator.ts

import { AnalysisAgent } from "./AnalysisAgent";
import { ObservationAgent } from "./ObservationAgent";
import { ApproachAgent } from "./ApproachAgent";
import { PlanningAgent } from "./PlanningAgent";
import type {
  AgentContext,
  AnalysisAgentResponse,
  ObservationAgentResponse,
  ApproachAgentResponse,
  PlanningAgentResponse,
  StreamingResponse,
  Plan,
} from "../types";
import { generateId } from "../utils";

export interface OrchestratorConfig {
  apiKey: string;
  enableStreaming?: boolean;
  skipObservation?: boolean;
  skipApproach?: boolean;
}

export interface OrchestratorResult {
  plan: Plan;
  analysis: AnalysisAgentResponse;
  observation?: ObservationAgentResponse;
  approach?: ApproachAgentResponse;
  planning: PlanningAgentResponse;
}

export class AgentOrchestrator {
  private analysisAgent: AnalysisAgent;
  private observationAgent: ObservationAgent;
  private approachAgent: ApproachAgent;
  private planningAgent: PlanningAgent;

  constructor(private config: OrchestratorConfig) {
    this.analysisAgent = new AnalysisAgent();
    this.observationAgent = new ObservationAgent();
    this.approachAgent = new ApproachAgent();
    this.planningAgent = new PlanningAgent();
  }

  async orchestrate(
    context: AgentContext,
    onStream?: (response: StreamingResponse) => void
  ): Promise<OrchestratorResult> {
    // Phase 1: Analysis
    await this.streamPhaseStart("thinking", onStream);
    const analysis = await this.analysisAgent.execute(
      context,
      this.config.apiKey,
      onStream
    );

    // Phase 2: Observation (optional)
    let observation: ObservationAgentResponse | undefined;
    if (!this.config.skipObservation) {
      await this.streamPhaseStart("observation", onStream);
      observation = await this.observationAgent.execute(
        context,
        this.config.apiKey,
        onStream
      );
    }

    // Phase 3: Approach (optional)
    let approach: ApproachAgentResponse | undefined;
    if (!this.config.skipApproach) {
      await this.streamPhaseStart("approach", onStream);
      approach = await this.approachAgent.execute(
        context,
        this.config.apiKey,
        onStream
      );
    }

    // Phase 4: Planning
    await this.streamPhaseStart("plan", onStream);
    const planning = await this.planningAgent.execute(
      context,
      this.config.apiKey,
      onStream
    );

    // Assemble final plan
    const plan: Plan = {
      id: generateId(),
      title: this.generatePlanTitle(context.userIntent),
      description: analysis.content.summary,
      userIntent: context.userIntent,
      status: "ready",
      steps: planning.content.steps,
      analysis: {
        summary: analysis.content.summary,
        contextGathered: analysis.content.contextGathered,
        confidence: analysis.content.confidence,
        iterations: analysis.content.iterations,
        finalThought: analysis.content.finalThought,
        keywords: analysis.metadata?.keywords,
        relatedFiles: analysis.metadata?.relatedFiles,
      },
      observations: observation?.content.observations.map((obs) => obs.insight),
      approach: approach?.content.strategy.description,
      createdAt: new Date(),
      updatedAt: new Date(),
      tags: this.generateTags(context, analysis),
    };

    await this.streamComplete(plan, onStream);

    return {
      plan,
      analysis,
      observation,
      approach,
      planning,
    };
  }

  private async streamPhaseStart(
    phase: StreamingResponse["type"],
    onStream?: (response: StreamingResponse) => void
  ): Promise<void> {
    if (!this.config.enableStreaming || !onStream) return;

    const phaseLabels: Record<StreamingResponse["type"], string> = {
      thinking: "analysis",
      observation: "observation",
      approach: "approach",
      plan: "planning",
      code: "code generation",
    };

    onStream({
      type: phase,
      content: `Starting ${phaseLabels[phase]} phase...`,
      isComplete: false,
      progress: 0,
      metadata: { phase: "start" },
    });
  }

  private async streamComplete(
    plan: Plan,
    onStream?: (response: StreamingResponse) => void
  ): Promise<void> {
    if (!this.config.enableStreaming || !onStream) return;

    onStream({
      type: "plan",
      content: "Planning complete. Ready for execution.",
      isComplete: true,
      progress: 100,
      metadata: {
        phase: "complete",
        planId: plan.id,
        steps: plan.steps.length,
      },
    });
  }

  private generatePlanTitle(userIntent: string): string {
    const words = userIntent.split(" ").slice(0, 6);
    const title = words.join(" ");
    return title.length > 50 ? `${title.slice(0, 47)}...` : title;
  }

  private generateTags(
    context: AgentContext,
    analysis: AnalysisAgentResponse
  ): string[] {
    const tags: string[] = [];

    // Add language/framework tags
    if (context.fileName) {
      const ext = context.fileName.split(".").pop();
      if (ext) tags.push(ext);
    }

    // Add keyword-based tags
    const keywords = analysis.metadata?.keywords as string[] | undefined;
    if (keywords) {
      tags.push(...keywords.slice(0, 3));
    }

    // Add complexity tag
    tags.push(analysis.content.confidence > 0.8 ? "confident" : "exploratory");

    return Array.from(new Set(tags)).slice(0, 5);
  }
}
