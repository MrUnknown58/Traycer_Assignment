// lib/agents/PlanningAgent.ts

import { BaseAgent } from "./BaseAgent";
import type {
  AgentContext,
  PlanningAgentResponse,
  StreamingResponse,
  ThinkingIteration,
  PlanStep,
  StepDependency,
} from "../types";
import { gatherAnalysis, generatePlanSteps } from "../tools/analyzers";
import { geminiService } from "../services/gemini";
import { prompts } from "../services/prompts";

export class PlanningAgent extends BaseAgent<PlanningAgentResponse["content"]> {
  protected agentType: PlanningAgentResponse["agentType"] = "planning";

  async execute(
    context: AgentContext,
    apiKey: string,
    onStream?: (response: StreamingResponse) => void
  ): Promise<PlanningAgentResponse> {
    this.updateStatus("thinking");

    if (!geminiService.isInitialized()) {
      geminiService.initialize({ apiKey, temperature: 0.7 });
    }

    const { analysis, knowledgeBase, relatedFiles, summary } = gatherAnalysis({
      projectId: context.projectPath,
      userIntent: context.userIntent,
      keywords: analysisKeywordsFromContext(context),
      fileTree: context.fileTree,
      files: context.projectFiles,
      dependencies: context.dependencies,
    });

    const prompt = prompts.planning({
      context,
      approach: analysis.summary,
      designPrinciples: knowledgeBase.designPrinciples,
      recommendations: summary.recommendedPatterns,
    });

    try {
      const aiResponse = await geminiService.generateJSON<{
        title: string;
        description: string;
        tags: string[];
        confidence: number;
        steps: Omit<PlanStep, "id">[];
        totalEstimatedTime: string;
        complexity: "low" | "medium" | "high";
      }>(prompt);

      // Generate unique IDs for each step and normalize data the UI depends on
      const stepsWithIds: PlanStep[] = aiResponse.steps.map((step, index) => ({
        ...step,
        id: createStepId(index),
        stepNumber: step.stepNumber ?? index + 1,
        status: step.status ?? "pending",
        type: step.type ?? "modify",
        targetFiles: Array.isArray(step.targetFiles) ? step.targetFiles : [],
        dependencies: Array.isArray(step.dependencies) ? step.dependencies : [],
      }));

      // Generate dependencies based on step order
      const dependencies: StepDependency[] = [];
      for (let i = 1; i < stepsWithIds.length; i++) {
        dependencies.push({
          fromStepId: stepsWithIds[i - 1].id,
          toStepId: stepsWithIds[i].id,
          type: "requires",
        });
      }

      const iterations: ThinkingIteration[] = stepsWithIds
        .slice(0, 3)
        .map((step, index) => ({
          iterationNumber: index + 1,
          thought: `Planned step: ${step.title}`,
          toolsUsed: ["plan-generator", "dependency-mapper"],
          contextGathered: step.targetFiles,
          confidence: Math.min(0.68 + index * 0.08, aiResponse.confidence),
          timestamp: new Date(),
        }));

      for (const iteration of iterations) {
        await this.streamResponse(
          "thinking",
          iteration.thought,
          iteration.iterationNumber === iterations.length,
          onStream,
          {
            iteration: iteration.iterationNumber,
            confidence: iteration.confidence,
          }
        );
      }

      const response: PlanningAgentResponse = {
        agentType: "planning",
        status: "completed",
        timestamp: new Date(),
        content: {
          steps: stepsWithIds,
          dependencies,
          estimatedComplexity: aiResponse.complexity,
          iterations,
          finalThought: `Plan ready with ${stepsWithIds.length} steps. ${aiResponse.description}`,
          confidence: aiResponse.confidence,
        },
        metadata: {
          relatedFiles: relatedFiles.map((file) => file.path),
          knowledgeBase: knowledgeBase.name,
          summary,
          planTitle: aiResponse.title,
          planTags: aiResponse.tags,
        },
        confidence: aiResponse.confidence,
      };

      await this.streamResponse(
        "thinking",
        response.content.finalThought,
        true,
        onStream,
        {
          phase: "complete",
          confidence: response.content.confidence,
          steps: stepsWithIds.length,
        }
      );

      this.updateStatus("completed");
      return response;
    } catch (error) {
      console.error("Gemini API error in PlanningAgent:", error);
      // Fallback to basic plan generation
      const { steps, dependencies } = generatePlanSteps(
        context.userIntent,
        relatedFiles,
        knowledgeBase
      );

      const response: PlanningAgentResponse = {
        agentType: "planning",
        status: "completed",
        timestamp: new Date(),
        content: {
          steps,
          dependencies,
          estimatedComplexity:
            steps.length > 5 ? "high" : steps.length > 3 ? "medium" : "low",
          iterations: [],
          finalThought: "Plan ready (fallback mode)",
          confidence: 0.7,
        },
        metadata: {
          relatedFiles: relatedFiles.map((file) => file.path),
          knowledgeBase: knowledgeBase.name,
          summary,
        },
        confidence: 0.7,
      };

      this.updateStatus("completed");
      return response;
    }
  }
}

function createStepId(index?: number): string {
  try {
    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {
      return `step-${crypto.randomUUID()}`;
    }
  } catch {
    // Ignore and fall back to timestamp-based IDs
  }

  const random = Math.random().toString(16).slice(2, 10);
  const timestamp = Date.now();
  const ordinal = typeof index === "number" ? `-${index}` : "";
  return `step-${timestamp}-${random}${ordinal}`;
}

function analysisKeywordsFromContext(context: AgentContext): string[] {
  const base = `${context.userIntent} ${context.fileName ?? ""}`.trim();
  if (!base) return [];
  return base
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 3)
    .slice(0, 6);
}
