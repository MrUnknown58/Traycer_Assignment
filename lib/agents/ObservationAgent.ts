// lib/agents/ObservationAgent.ts

import { BaseAgent } from "./BaseAgent";
import type {
  AgentContext,
  ObservationAgentResponse,
  StreamingResponse,
  ThinkingIteration,
  ObservationInsight,
} from "../types";
import { buildSummary, gatherAnalysis } from "../tools/analyzers";
import { geminiService } from "../services/gemini";
import { prompts } from "../services/prompts";

export class ObservationAgent extends BaseAgent<
  ObservationAgentResponse["content"]
> {
  protected agentType: ObservationAgentResponse["agentType"] = "observation";

  async execute(
    context: AgentContext,
    apiKey: string,
    onStream?: (response: StreamingResponse) => void
  ): Promise<ObservationAgentResponse> {
    this.updateStatus("thinking");

    if (!geminiService.isInitialized()) {
      geminiService.initialize({ apiKey, temperature: 0.7 });
    }

    const baseAnalysis = gatherAnalysis({
      projectId: context.projectPath,
      userIntent: context.userIntent,
      keywords: [],
    });

    const keywords = baseAnalysis.analysis.keywords ?? [];
    const prompt = prompts.observation({
      context,
      analysisSummary: baseAnalysis.analysis.summary,
      contextGathered: baseAnalysis.analysis.contextGathered,
      keywords,
    });

    try {
      const aiResponse = await geminiService.generateJSON<{
        observations: string[];
        patterns: string[];
        relationships: Array<{
          from: string;
          to: string;
          type: string;
          description: string;
        }>;
        considerations: string[];
        confidence: number;
        summary: string;
      }>(prompt);

      const synthesizedInsights: ObservationInsight[] =
        aiResponse.observations.map((obs, index) => ({
          id: `insight-${index + 1}`,
          insight: obs,
          sourceFile: baseAnalysis.relatedFiles[index]?.path,
          impact: (index === 0 ? "high" : index === 1 ? "medium" : "low") as
            | "high"
            | "medium"
            | "low",
        }));

      const iterations: ThinkingIteration[] = aiResponse.patterns.map(
        (pattern, index) => ({
          iterationNumber: index + 1,
          thought: pattern,
          toolsUsed: ["pattern-analyzer", "relationship-mapper"],
          contextGathered: [pattern],
          confidence: Math.min(0.65 + index * 0.08, aiResponse.confidence),
          timestamp: new Date(),
        })
      );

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

      const response: ObservationAgentResponse = {
        agentType: "observation",
        status: "completed",
        timestamp: new Date(),
        content: {
          observations: synthesizedInsights,
          iterations,
          finalThought: aiResponse.summary,
          contextGathered: baseAnalysis.analysis.contextGathered,
          confidence: aiResponse.confidence,
        },
        metadata: {
          relatedFiles: baseAnalysis.relatedFiles,
          summary: baseAnalysis.summary,
        },
        confidence: aiResponse.confidence,
      };

      await this.streamResponse(
        "thinking",
        aiResponse.summary,
        true,
        onStream,
        {
          phase: "complete",
          insights: synthesizedInsights.length,
        }
      );

      this.updateStatus("completed");
      return response;
    } catch (error) {
      console.error("Gemini API error in ObservationAgent:", error);
      // Fallback
      const fallbackInsights: ObservationInsight[] = [
        {
          id: "insight-1",
          insight: `Observed codebase for ${context.userIntent}`,
          sourceFile: baseAnalysis.relatedFiles[0]?.path,
          impact: "medium",
        },
      ];

      const response: ObservationAgentResponse = {
        agentType: "observation",
        status: "completed",
        timestamp: new Date(),
        content: {
          observations: fallbackInsights,
          iterations: [],
          finalThought: "Observation complete (fallback mode)",
          contextGathered: baseAnalysis.analysis.contextGathered,
          confidence: 0.7,
        },
        metadata: {
          relatedFiles: baseAnalysis.relatedFiles,
          summary: baseAnalysis.summary,
        },
        confidence: 0.7,
      };

      this.updateStatus("completed");
      return response;
    }
  }
}
