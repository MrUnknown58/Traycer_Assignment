// lib/services/prompts.ts

import type { AgentContext, FileContent } from "../types";

export interface AnalysisPromptData {
  context: AgentContext;
  keywords: string[];
  relatedFiles: FileContent[];
}

export interface ObservationPromptData {
  context: AgentContext;
  analysisSummary: string;
  contextGathered: string[];
  keywords: string[];
}

export interface ApproachPromptData {
  context: AgentContext;
  observations: string[];
  patterns: string[];
  insights: string[];
}

export interface PlanningPromptData {
  context: AgentContext;
  approach: string;
  designPrinciples: string[];
  recommendations: string[];
}

export const prompts = {
  analysis: (data: AnalysisPromptData): string => `
You are an intelligent code analysis agent. Your role is to deeply understand the user's intent and gather relevant context from the codebase.

**User Intent:** ${data.context.userIntent}
**Project Path:** ${data.context.projectPath || "Not specified"}
**File Context:** ${data.context.fileName || "General project"}

**Keywords Extracted:** ${data.keywords.join(", ")}

**Related Files Found (${data.relatedFiles.length}):**
${data.relatedFiles
  .map(
    (file) => `
- **${file.path}**
  Exports: ${file.exports?.join(", ") || "None"}
  Imports: ${file.imports?.join(", ") || "None"}
  ${file.content.slice(0, 300)}...
`
  )
  .join("\n")}

**Your Task:**
1. Analyze the user's intent and determine what they want to accomplish
2. Identify which files and components are relevant to this task
3. Gather context about the current implementation
4. Assess the complexity and scope of the request
5. Output your analysis in JSON format

**Output Format (JSON):**
{
  "summary": "Brief summary of what the user wants and the current state",
  "contextGathered": ["file1.tsx", "file2.ts", ...],
  "confidence": 0.85,
  "keywords": ["keyword1", "keyword2", ...],
  "relatedFiles": ["path/to/file1.tsx", ...],
  "finalThought": "Key insight about the request and codebase",
  "iterations": [
    {
      "iterationNumber": 1,
      "thought": "What I learned from this file",
      "toolsUsed": ["file-scanner", "import-analyzer"],
      "contextGathered": ["file1.tsx"],
      "confidence": 0.7
    }
  ]
}

Provide thoughtful, detailed analysis that will help downstream agents plan effectively.
`,

  observation: (data: ObservationPromptData): string => `
You are an observation agent. Your role is to synthesize insights from the analysis and identify patterns, relationships, and important considerations.

**User Intent:** ${data.context.userIntent}
**Analysis Summary:** ${data.analysisSummary}
**Context Gathered:** ${data.contextGathered.join(", ")}
**Keywords:** ${data.keywords.join(", ")}

**Your Task:**
1. Synthesize the analysis results into key observations
2. Identify patterns in the codebase that are relevant to the request
3. Note relationships between components and files
4. Highlight potential challenges or considerations
5. Assess the overall complexity and confidence

**Output Format (JSON):**
{
  "observations": [
    "Key observation about the codebase or request",
    "Another important insight",
    "Technical consideration or pattern noticed"
  ],
  "patterns": [
    "Pattern or architecture style observed",
    "Design pattern or code organization noticed"
  ],
  "relationships": [
    {
      "from": "ComponentA",
      "to": "ComponentB",
      "type": "imports | uses | extends",
      "description": "How they relate"
    }
  ],
  "considerations": [
    "Important factor to consider",
    "Potential challenge or dependency"
  ],
  "confidence": 0.85,
  "summary": "High-level summary of observations"
}

Focus on providing insights that will guide the strategic approach and planning phases.
`,

  approach: (data: ApproachPromptData): string => `
You are a strategic planning agent. Your role is to determine the best approach for implementing the user's request based on the observations gathered.

**User Intent:** ${data.context.userIntent}

**Observations:**
${data.observations.map((obs, i) => `${i + 1}. ${obs}`).join("\n")}

**Patterns Identified:**
${data.patterns.map((p, i) => `${i + 1}. ${p}`).join("\n")}

**Key Insights:**
${data.insights.map((ins, i) => `${i + 1}. ${ins}`).join("\n")}

**Your Task:**
1. Propose a strategic approach for implementing the request
2. Define design principles to follow
3. Identify architectural decisions that need to be made
4. Recommend specific patterns or techniques to use
5. Provide a high-level implementation strategy

**Output Format (JSON):**
{
  "approach": "Detailed description of the recommended approach",
  "designPrinciples": [
    "Principle 1: Description",
    "Principle 2: Description"
  ],
  "architecturalDecisions": [
    {
      "decision": "What to decide on",
      "options": ["Option A", "Option B"],
      "recommendation": "Recommended option with rationale"
    }
  ],
  "recommendations": [
    "Specific recommendation for implementation",
    "Technical pattern or practice to follow"
  ],
  "estimatedComplexity": "low | medium | high",
  "confidence": 0.85,
  "summary": "Concise summary of the strategic approach"
}

Think strategically about the best way to accomplish the user's goals while maintaining code quality.
`,

  planning: (data: PlanningPromptData): string => `
You are a detailed planning agent. Your role is to create a comprehensive, actionable plan with specific steps for implementing the user's request.

**User Intent:** ${data.context.userIntent}
**Strategic Approach:** ${data.approach}

**Design Principles to Follow:**
${data.designPrinciples.map((p, i) => `${i + 1}. ${p}`).join("\n")}

**Recommendations:**
${data.recommendations.map((r, i) => `${i + 1}. ${r}`).join("\n")}

**Your Task:**
1. Break down the implementation into specific, actionable steps
2. Identify which files need to be created, modified, or refactored
3. Determine dependencies between steps
4. Estimate time for each step
5. Provide technical details for each step

**Output Format (JSON):**
{
  "title": "Concise plan title",
  "description": "Overview of what this plan will accomplish",
  "tags": ["tag1", "tag2", "tag3"],
  "confidence": 0.85,
  "steps": [
    {
      "stepNumber": 1,
      "title": "Step title",
      "description": "Detailed description of what to do",
      "type": "create | modify | refactor | test | documentation",
      "targetFiles": ["path/to/file1.tsx", "path/to/file2.ts"],
      "dependencies": [],
      "status": "pending",
      "estimatedTime": "15-20 min",
      "technicalDetails": {
        "approach": "How to implement this step",
        "keyConsiderations": ["Important factor 1", "Important factor 2"],
        "potentialChallenges": ["Challenge 1", "Challenge 2"]
      }
    }
  ],
  "totalEstimatedTime": "2-3 hours",
  "complexity": "low | medium | high"
}

Create a detailed, step-by-step plan that a developer can follow to implement the request successfully.
`,
};
