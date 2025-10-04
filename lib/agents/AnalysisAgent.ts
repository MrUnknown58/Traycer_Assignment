// lib/agents/AnalysisAgent.ts

import { BaseAgent } from "./BaseAgent";
import type {
  AgentContext,
  AnalysisAgentResponse,
  StreamingResponse,
  ThinkingIteration,
} from "../types";
import { gatherAnalysis, extractKeywords } from "../tools/analyzers";
import { geminiService } from "../services/gemini";
import { prompts } from "../services/prompts";

export class AnalysisAgent extends BaseAgent<AnalysisAgentResponse["content"]> {
  protected agentType: AnalysisAgentResponse["agentType"] = "analysis";

  async execute(
    context: AgentContext,
    apiKey: string,
    onStream?: (response: StreamingResponse) => void
  ): Promise<AnalysisAgentResponse> {
    this.updateStatus("thinking");

    // Initialize Gemini if not already done
    if (!geminiService.isInitialized()) {
      geminiService.initialize({ apiKey, temperature: 0.7 });
    }

    const keywords = extractKeywords(
      `${context.userIntent} ${context.fileName ?? ""}`
    );

    await this.streamResponse(
      "thinking",
      `Starting intelligent analysis for "${context.userIntent}"...`,
      false,
      onStream,
      { phase: "start" }
    );

    // Gather local context
    const { relatedFiles, summary } = gatherAnalysis({
      projectId: context.projectPath,
      userIntent: context.userIntent,
      keywords,
      fileTree: context.fileTree,
      files: context.projectFiles,
      dependencies: context.dependencies,
    });

    // Generate prompt for Gemini
    const prompt = prompts.analysis({ context, keywords, relatedFiles });

    try {
      // Call Gemini API
      const aiResponse = await geminiService.generateJSON<{
        summary: string;
        contextGathered: string[];
        confidence: number;
        keywords: string[];
        relatedFiles: string[];
        finalThought: string;
        iterations: ThinkingIteration[];
      }>(prompt);

      // Stream iterations
      for (const iteration of aiResponse.iterations) {
        await this.streamResponse(
          "thinking",
          iteration.thought,
          iteration.iterationNumber === aiResponse.iterations.length,
          onStream,
          {
            iteration: iteration.iterationNumber,
            confidence: iteration.confidence,
            contextGathered: iteration.contextGathered,
          }
        );
      }

      const response: AnalysisAgentResponse = {
        agentType: "analysis",
        status: "completed",
        timestamp: new Date(),
        content: {
          summary: aiResponse.summary,
          iterations: aiResponse.iterations,
          finalThought: aiResponse.finalThought,
          contextGathered: aiResponse.contextGathered,
          confidence: aiResponse.confidence,
        },
        metadata: {
          keywords: aiResponse.keywords,
          relatedFiles: aiResponse.relatedFiles,
          summary,
        },
        confidence: aiResponse.confidence,
      };

      await this.streamResponse(
        "thinking",
        aiResponse.finalThought,
        true,
        onStream,
        {
          phase: "complete",
          confidence: response.content.confidence,
        }
      );

      this.updateStatus("completed");
      return response;
    } catch (error) {
      console.error("Gemini API error in AnalysisAgent:", error);
      // Fallback to basic analysis
      const fallbackIterations: ThinkingIteration[] = relatedFiles
        .slice(0, 3)
        .map((file, index) => ({
          iterationNumber: index + 1,
          thought: `Analyzed ${file.path}`,
          toolsUsed: ["file-scanner"],
          contextGathered: [file.path],
          confidence: 0.7,
          timestamp: new Date(),
        }));

      const response: AnalysisAgentResponse = {
        agentType: "analysis",
        status: "completed",
        timestamp: new Date(),
        content: {
          summary: `Analysis of: ${context.userIntent}`,
          iterations: fallbackIterations,
          finalThought: "Analysis complete (fallback mode)",
          contextGathered: relatedFiles.map((f) => f.path),
          confidence: 0.7,
        },
        metadata: {
          keywords,
          relatedFiles: relatedFiles.map((f) => f.path),
          summary,
        },
        confidence: 0.7,
      };

      this.updateStatus("completed");
      return response;
    }
  }
}
