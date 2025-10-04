// lib/agents/ApproachAgent.ts

import { BaseAgent } from "./BaseAgent";
import type {
  AgentContext,
  ApproachAgentResponse,
  ApproachStrategy,
  StreamingResponse,
  ThinkingIteration,
} from "../types";
import { gatherAnalysis } from "../tools/analyzers";
import { geminiService } from "../services/gemini";
import { prompts } from "../services/prompts";

export class ApproachAgent extends BaseAgent<ApproachAgentResponse["content"]> {
  protected agentType: ApproachAgentResponse["agentType"] = "approach";

  async execute(
    context: AgentContext,
    apiKey: string,
    onStream?: (response: StreamingResponse) => void
  ): Promise<ApproachAgentResponse> {
    this.updateStatus("thinking");

    if (!geminiService.isInitialized()) {
      geminiService.initialize({ apiKey, temperature: 0.7 });
    }

    const { analysis, knowledgeBase, summary, relatedFiles } = gatherAnalysis({
      projectId: context.projectPath,
      userIntent: context.userIntent,
      keywords: [],
    });

    const prompt = prompts.approach({
      context,
      observations: summary.topInsights,
      patterns: summary.recommendedPatterns,
      insights: [analysis.summary, ...summary.topInsights],
    });

    try {
      const aiResponse = await geminiService.generateJSON<{
        approach: string;
        designPrinciples: string[];
        architecturalDecisions: Array<{
          decision: string;
          options: string[];
          recommendation: string;
        }>;
        recommendations: string[];
        estimatedComplexity: "low" | "medium" | "high";
        confidence: number;
        summary: string;
      }>(prompt);

      const iterations: ThinkingIteration[] = aiResponse.designPrinciples.map(
        (principle, index) => ({
          iterationNumber: index + 1,
          thought: `Design principle: ${principle}`,
          toolsUsed: ["strategy-planner", "principle-analyzer"],
          contextGathered: [principle],
          confidence: Math.min(0.7 + index * 0.07, aiResponse.confidence),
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

      const strategy: ApproachStrategy = {
        id: "approach-strategy",
        title: "Strategic Implementation Approach",
        description: aiResponse.approach,
        rationale: aiResponse.summary,
        relatedFiles: relatedFiles.map((file) => file.path),
      };

      const response: ApproachAgentResponse = {
        agentType: "approach",
        status: "completed",
        timestamp: new Date(),
        content: {
          strategy,
          supportingPatterns: aiResponse.recommendations,
          riskAssessment: summary.potentialRisks,
          iterations,
          finalThought: aiResponse.summary,
          confidence: aiResponse.confidence,
        },
        metadata: {
          knowledgeBase: knowledgeBase.name,
          keywords: analysis.keywords,
        },
        confidence: aiResponse.confidence,
      };

      await this.streamResponse(
        "thinking",
        response.content.finalThought,
        true,
        onStream,
        { phase: "complete", confidence: response.content.confidence }
      );

      this.updateStatus("completed");
      return response;
    } catch (error) {
      console.error("Gemini API error in ApproachAgent:", error);
      // Fallback
      const strategy: ApproachStrategy = {
        id: "approach-strategy",
        title: "Implementation Approach",
        description: `Approach for: ${context.userIntent}`,
        rationale: analysis.summary,
        relatedFiles: relatedFiles.map((file) => file.path),
      };

      const response: ApproachAgentResponse = {
        agentType: "approach",
        status: "completed",
        timestamp: new Date(),
        content: {
          strategy,
          supportingPatterns: summary.recommendedPatterns,
          riskAssessment: summary.potentialRisks,
          iterations: [],
          finalThought: "Approach complete (fallback mode)",
          confidence: 0.7,
        },
        metadata: {
          knowledgeBase: knowledgeBase.name,
          keywords: analysis.keywords,
        },
        confidence: 0.7,
      };

      this.updateStatus("completed");
      return response;
    }
  }
}
