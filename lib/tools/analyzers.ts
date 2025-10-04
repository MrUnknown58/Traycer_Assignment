// lib/tools/analyzers.ts

import { generateId } from "../utils";
import type {
  AnalysisResult,
  FileContent,
  PlanStep,
  StepDependency,
  FileNode,
  DependencyInfo,
} from "../types";
import { getKnowledgeBase, type ProjectKnowledgeBase } from "./sampleProject";

export interface AnalysisOptions {
  projectId?: string;
  userIntent: string;
  keywords?: string[];
  fileTree?: FileNode[];
  files?: FileContent[];
  dependencies?: DependencyInfo[];
}

export interface AnalysisArtifacts {
  knowledgeBase: ProjectKnowledgeBase;
  relatedFiles: FileContent[];
  analysis: AnalysisResult;
  summary: SummaryResult;
}

export interface SummaryResult {
  summary: string;
  topInsights: string[];
  relatedFiles: string[];
  recommendedPatterns: string[];
  potentialRisks: string[];
}

export function gatherAnalysis(options: AnalysisOptions): AnalysisArtifacts {
  const {
    projectId,
    userIntent,
    keywords,
    fileTree,
    files: projectFiles,
    dependencies,
  } = options;

  const knowledgeBase = buildKnowledgeBase({
    projectId,
    userIntent,
    fileTree,
    files: projectFiles,
    dependencies,
  });

  const resolvedKeywords = keywords?.length
    ? keywords
    : extractKeywords(userIntent);

  const relatedFiles = findRelatedFiles(knowledgeBase.files, resolvedKeywords);
  const summary = buildSummary(knowledgeBase, resolvedKeywords, relatedFiles);

  const analysis: AnalysisResult = {
    summary: summary.summary,
    contextGathered: summary.relatedFiles,
    confidence: Math.min(0.6 + relatedFiles.length * 0.1, 0.95),
    iterations: [],
    keywords: resolvedKeywords,
    relatedFiles: summary.relatedFiles,
    finalThought: summary.topInsights[0] ?? "Prepared planning insights.",
  };

  return {
    knowledgeBase,
    relatedFiles,
    analysis,
    summary,
  };
}

interface BuildKnowledgeBaseOptions {
  projectId?: string;
  userIntent: string;
  fileTree?: FileNode[];
  files?: FileContent[];
  dependencies?: DependencyInfo[];
}

function buildKnowledgeBase(
  options: BuildKnowledgeBaseOptions
): ProjectKnowledgeBase {
  const { projectId, userIntent, fileTree, files, dependencies } = options;

  if (!files || files.length === 0) {
    return getKnowledgeBase(projectId);
  }

  const id = projectId ?? "local-project";
  const totalLines = files.reduce(
    (acc, file) => acc + file.content.split("\n").length,
    0
  );
  const totalSize = files.reduce((acc, file) => acc + file.content.length, 0);

  const filesByType = files.reduce<Record<string, number>>((acc, file) => {
    const ext = `.${file.path.split(".").pop() ?? "unknown"}`.toLowerCase();
    acc[ext] = (acc[ext] ?? 0) + 1;
    return acc;
  }, {});

  const languagesAggregate = files.reduce<
    Record<string, { files: number; lines: number }>
  >((acc, file) => {
    const language = file.language || "unknown";
    if (!acc[language]) {
      acc[language] = { files: 0, lines: 0 };
    }
    acc[language].files += 1;
    acc[language].lines += file.content.split("\n").length;
    return acc;
  }, {});

  const languages = Object.entries(languagesAggregate).map(
    ([language, stats]) => ({
      language,
      files: stats.files,
      lines: stats.lines,
      percentage:
        totalLines === 0 ? 0 : Math.round((stats.lines / totalLines) * 100),
    })
  );

  const stack = dependencies?.map((dep) => dep.name) ?? ["TypeScript", "React"];

  const displayName = id
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

  return {
    id,
    name: displayName,
    description: `Automatically generated knowledge base for the connected project to align planning with "${userIntent}".`,
    techStack: stack,
    designPrinciples: [
      "Respect existing folder structure and module boundaries.",
      "Prioritize incremental changes grounded in real project context.",
      "Surface potential risks before modifying shared utilities.",
    ],
    analysis: {
      projectPath: id,
      fileTree: fileTree ?? [],
      dependencies: dependencies ?? [],
      statistics: {
        totalFiles: files.length,
        totalLines,
        totalSize,
        filesByType,
      },
      languages,
    },
    files,
    keyFlows: [
      {
        name: "Primary project files",
        description:
          "Representative files captured from the connected project to give the planner real context.",
        files: files.slice(0, 6).map((file) => file.path),
      },
    ],
    bestPractices: [
      "Mirror established code style and lint rules in generated changes.",
      "Avoid destructive operations without explicit approval.",
      "Document significant structural updates for the team.",
    ],
  };
}

export function extractKeywords(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 3)
    )
  ).slice(0, 6);
}

function findRelatedFiles(
  files: FileContent[],
  keywords: string[]
): FileContent[] {
  if (!files?.length) {
    return [];
  }

  if (!keywords?.length) {
    return files.slice(0, 6);
  }

  const scored = files.map((file) => {
    const path = file.path.toLowerCase();
    const metadata = (file.keywords ?? []).join(" ").toLowerCase();
    const content = file.content.toLowerCase();

    const score = keywords.reduce((acc, keyword) => {
      const needle = keyword.toLowerCase();
      let value = 0;
      if (path.includes(needle)) value += 4;
      if (metadata.includes(needle)) value += 3;
      if (content.includes(needle)) value += 1;
      return acc + value;
    }, 0);

    return { file, score };
  });

  const ranked = scored
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || a.file.path.localeCompare(b.file.path)
    );

  const candidates = ranked.map((entry) => entry.file);
  if (candidates.length > 0) {
    return candidates.slice(0, 6);
  }

  return files.slice(0, 6);
}

function buildSummary(
  knowledgeBase: ProjectKnowledgeBase,
  keywords: string[],
  relatedFiles: FileContent[]
): SummaryResult {
  const relatedPaths = relatedFiles.map((file) => file.path);
  const keyFlows = knowledgeBase.keyFlows.slice(0, 2).map((flow) => flow.name);
  const bestPractices = knowledgeBase.bestPractices.slice(0, 3);

  const summaryText = [
    `Knowledge base: ${knowledgeBase.name} (${knowledgeBase.techStack
      .slice(0, 4)
      .join(", ")})`,
    keywords.length
      ? `Focus areas: ${keywords.slice(0, 5).join(", ")}`
      : "Focus areas derived from recent project intent.",
    relatedPaths.length
      ? `Primary files: ${relatedPaths.slice(0, 5).join(", ")}`
      : "Primary files: representative sample pending agent selection.",
  ].join(". ");

  const topInsights: string[] = [];
  if (keyFlows.length) {
    topInsights.push(`Key flows involved: ${keyFlows.join(", ")}`);
  }
  if (relatedPaths.length) {
    topInsights.push(`Update files: ${relatedPaths.join(", ")}`);
  }
  topInsights.push(
    `Design guardrails: ${knowledgeBase.designPrinciples.slice(0, 2).join(", ")}`
  );

  const potentialRisks = [
    "Ensure updates stay aligned with existing design principles.",
    "Validate component integrations with current data flow.",
  ];
  if (!relatedPaths.length) {
    potentialRisks.push(
      "Agent has limited direct file context; verify selections."
    );
  }

  return {
    summary: summaryText,
    topInsights,
    relatedFiles: relatedPaths,
    recommendedPatterns: bestPractices,
    potentialRisks,
  };
}

export function generatePlanSteps(
  userIntent: string,
  relatedFiles: FileContent[],
  knowledgeBase: ProjectKnowledgeBase
): { steps: PlanStep[]; dependencies: StepDependency[] } {
  const normalizedIntent = userIntent.trim() || "Implement requested changes";
  const files = relatedFiles.slice(0, 4);

  const steps: PlanStep[] = [];

  const addStep = (
    title: string,
    description: string,
    type: PlanStep["type"],
    targetFiles: string[]
  ) => {
    steps.push({
      id: generateId(),
      stepNumber: steps.length + 1,
      title,
      description,
      type,
      targetFiles,
      dependencies: [],
      status: "pending",
      estimatedTime: "15 min",
      metadata: {
        generatedBy: "fallback-plan",
      },
    });
  };

  addStep(
    "Assess current implementation",
    `Review existing patterns and data flows relevant to "${normalizedIntent}" to confirm scope and guardrails from ${knowledgeBase.name}.`,
    "refactor",
    files.map((file) => file.path)
  );

  if (files.length) {
    for (const file of files) {
      const filename = file.path.split(/[/\\]/).pop() ?? file.path;
      addStep(
        `Update ${filename}`,
        `Apply changes to ${file.path} to support ${normalizedIntent} while respecting design principles.`,
        "modify",
        [file.path]
      );
    }
  } else {
    addStep(
      "Identify affected files",
      "Determine which modules must change to satisfy the request and capture their current responsibilities.",
      "create",
      []
    );
  }

  addStep(
    "Validation and QA",
    "Run available checks, add targeted tests, and verify UI states impacted by the changes.",
    "test",
    []
  );

  const dependencies: StepDependency[] = [];
  for (let i = 1; i < steps.length; i++) {
    const from = steps[i - 1];
    const to = steps[i];
    dependencies.push({
      fromStepId: from.id,
      toStepId: to.id,
      type: "requires",
    });
    to.dependencies = [...(to.dependencies ?? []), from.id];
  }

  return { steps, dependencies };
}
