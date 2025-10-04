// components/PlanStepCard.tsx

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  Loader2,
} from "lucide-react";
import type { PlanStep } from "@/lib/types";
import { cn } from "@/lib/utils";
import { codeGenerator } from "@/lib/services/codeGenerator";
import { fileSystem } from "@/lib/services/fileSystem";
import { usePlannerStore } from "@/lib/store/usePlannerStore";
import type { CodeGenerationResult } from "@/lib/services/codeGenerator";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { diffLines, type Change } from "diff";

interface PlanStepCardProps {
  step: PlanStep;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: () => void;
  onToggleExpand: () => void;
  showDependencies?: boolean;
}

const statusIcons = {
  pending: Circle,
  "in-progress": Clock,
  completed: CheckCircle2,
  skipped: Circle,
  error: Circle,
};

const statusColors = {
  pending: "text-slate-400",
  "in-progress": "text-sky-300",
  completed: "text-emerald-300",
  skipped: "text-slate-500/80",
  error: "text-rose-400",
};

const typeColors = {
  create: "bg-emerald-400/15 text-emerald-200 border-emerald-400/30",
  modify: "bg-sky-400/15 text-sky-200 border-sky-400/30",
  delete: "bg-rose-400/15 text-rose-200 border-rose-400/30",
  refactor: "bg-violet-400/15 text-violet-200 border-violet-400/30",
  test: "bg-amber-300/15 text-amber-100 border-amber-300/30",
  documentation: "bg-slate-300/15 text-slate-100 border-slate-200/30",
};

export function PlanStepCard({
  step,
  isSelected,
  isExpanded,
  onSelect,
  onToggleExpand,
  showDependencies,
}: PlanStepCardProps) {
  const { updatePlanStep, currentPlan } = usePlannerStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<"preview" | "diff">("preview");

  const StatusIcon = statusIcons[step.status];
  const statusColor = statusColors[step.status];
  const typeColor = typeColors[step.type];

  const codeResults = useMemo<CodeGenerationResult[]>(() => {
    const results = step.metadata?.codeResults as
      | CodeGenerationResult[]
      | undefined;
    if (Array.isArray(results) && results.length > 0) {
      return results;
    }

    if (step.generatedCode) {
      return [
        {
          filePath: step.targetFiles[0] || "generated-output.ts",
          code: step.generatedCode,
          language:
            step.targetFiles[0]?.split(".").pop()?.toLowerCase() ||
            "typescript",
          description: "Generated code",
          dependencies: [],
        },
      ];
    }

    return [];
  }, [step.generatedCode, step.metadata?.codeResults, step.targetFiles]);

  const originalFiles = useMemo(() => {
    const originals = step.metadata?.fileContents as
      | Record<string, string>
      | undefined;
    return originals ?? {};
  }, [step.metadata?.fileContents]);

  type DiffRow = {
    type: "added" | "removed" | "unchanged";
    content: string;
    oldNumber: number | "";
    newNumber: number | "";
  };

  type DiffResult = {
    filePath: string;
    rows: DiffRow[];
    hasChanges: boolean;
  };

  const diffData = useMemo<DiffResult[] | null>(() => {
    if (!codeResults.length || !originalFiles) {
      return null;
    }

    return codeResults.map((result) => {
      const originalCode = originalFiles[result.filePath] ?? "";
      const diff = diffLines(originalCode, result.code);
      let oldLine = 1;
      let newLine = 1;

      const rows = diff.flatMap<DiffRow>((part: Change) => {
        const segments = part.value.split("\n");
        if (segments[segments.length - 1] === "") {
          segments.pop();
        }

        return segments.map((line) => {
          if (part.added) {
            const row: DiffRow = {
              type: "added",
              content: line,
              oldNumber: "" as const,
              newNumber: newLine,
            };
            newLine += 1;
            return row;
          }

          if (part.removed) {
            const row: DiffRow = {
              type: "removed",
              content: line,
              oldNumber: oldLine,
              newNumber: "" as const,
            };
            oldLine += 1;
            return row;
          }

          const row: DiffRow = {
            type: "unchanged",
            content: line,
            oldNumber: oldLine,
            newNumber: newLine,
          };
          oldLine += 1;
          newLine += 1;
          return row;
        });
      });

      return {
        filePath: result.filePath,
        rows,
        hasChanges: rows.some((row) => row.type !== "unchanged"),
      };
    });
  }, [codeResults, originalFiles]);

  const canShowDiff = useMemo(() => {
    return Boolean(diffData && diffData.some((item) => item.hasChanges));
  }, [diffData]);

  useEffect(() => {
    if (!canShowDiff) {
      setViewMode("preview");
      return;
    }

    if (diffData && diffData.some((item) => item.hasChanges)) {
      setViewMode("diff");
    }
  }, [canShowDiff, diffData]);

  const handleGenerateCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    console.log(`Generating code for step: ${step.id} - ${step.title}`);
    setIsGenerating(true);

    try {
      // Read actual file contents for target files if they exist
      const fileContents: Record<string, string> = {};
      for (const targetFile of step.targetFiles) {
        try {
          const exists = await fileSystem.fileExists(targetFile);
          if (exists) {
            const content = await fileSystem.readFile(targetFile);
            fileContents[targetFile] = content.content;
          }
        } catch (error) {
          console.log(
            `File ${targetFile} not found or not accessible, will create new`
          );
        }
      }

      // Get existing files from previous steps
      const existingFiles =
        currentPlan?.steps
          .filter((s) => s.stepNumber < step.stepNumber)
          .flatMap((s) => s.targetFiles) || [];

      // Build enhanced prompt with actual file contents
      const enhancedPrompt = `
${step.description}

**Current File Contents:**
${
  Object.entries(fileContents)
    .map(([path, content]) => `\n--- ${path} ---\n${content}\n`)
    .join("\n") || "No existing files found. Creating new files."
}

**Context:**
- Previous steps created: ${existingFiles.join(", ") || "none"}
- Step type: ${step.type}
- Target files: ${step.targetFiles.join(", ")}
`;

      // Prepare code generation request with file contents
      const results = await codeGenerator.generateCodeForStep({
        step: {
          ...step,
          description: enhancedPrompt,
        },
        context: {
          projectType: "react-nextjs",
          framework: "Next.js 15 + TypeScript",
          existingFiles,
        },
      });

      // Combine all generated code into a single preview
      const combinedCode = results
        .map((r) => `// ${r.filePath}\n${r.code}`)
        .join("\n\n");

      let diffSummary: string | undefined;
      if (results.length > 0) {
        const summaryParts: string[] = [];

        for (const result of results) {
          const original = fileContents[result.filePath];
          if (typeof original === "string" && original.length > 0) {
            try {
              const summary = await codeGenerator.generateDiff(
                original,
                result.code
              );
              summaryParts.push(`${result.filePath}:\n${summary}`);
            } catch (diffError) {
              console.error(
                "Diff generation failed for",
                result.filePath,
                diffError
              );
            }
          } else {
            summaryParts.push(`${result.filePath}: New file will be created.`);
          }
        }

        if (summaryParts.length > 0) {
          diffSummary = summaryParts.join("\n\n");
        }
      }

      // Update ONLY this specific step with generated code
      updatePlanStep(step.id, {
        generatedCode: combinedCode,
        status: "completed" as const,
        diffPreview: diffSummary,
        metadata: {
          ...step.metadata,
          codeResults: results,
          fileContents, // Store original file contents for diffing
        },
      });
    } catch (error) {
      console.error("Failed to generate code:", error);
      updatePlanStep(step.id, {
        status: "error" as const,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur transition-all duration-300",
        isSelected
          ? "ring-2 ring-sky-400/60 shadow-lg shadow-sky-500/20"
          : "hover:border-white/30 hover:shadow-lg hover:shadow-black/20"
      )}
    >
      {/* Header */}
      <div
        className="flex items-start gap-3 p-4 cursor-pointer transition-colors"
        onClick={onSelect}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>

          <StatusIcon
            className={cn("h-5 w-5 flex-shrink-0 drop-shadow", statusColor)}
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-slate-300/90">
                Step {step.stepNumber}
              </span>
              <span
                className={cn(
                  "px-2.5 py-0.5 text-[11px] font-semibold rounded-full border",
                  typeColor
                )}
              >
                {step.type}
              </span>
            </div>
            <h3 className="text-base font-semibold text-white leading-tight">
              {step.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {step.estimatedTime && (
              <span className="text-xs text-slate-400">
                {step.estimatedTime}
              </span>
            )}

            {!step.generatedCode && (
              <button
                onClick={handleGenerateCode}
                disabled={isGenerating}
                className={cn(
                  "px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all",
                  "bg-white/10 text-white hover:bg-white/20",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "flex items-center gap-1.5"
                )}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Executing...
                  </>
                ) : (
                  <>
                    <Code2 className="h-3 w-3" />
                    Execute
                  </>
                )}
              </button>
            )}

            {step.generatedCode && (
              <span className="px-2.5 py-1 text-xs rounded-full border border-emerald-400/20 bg-emerald-500/10 text-emerald-200">
                Code Generated
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="space-y-4 border-t border-white/10 bg-white/5 px-5 pb-5 pt-4 max-h-[24rem] overflow-y-auto scrollbar-hide">
          <p className="text-sm text-slate-200/85">{step.description}</p>

          {step.targetFiles.length > 0 && (
            <div>
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300/80">
                Target Files
              </h4>
              <div className="space-y-1.5">
                {step.targetFiles.map((file) => (
                  <div
                    key={file}
                    className="text-xs font-mono bg-slate-900/60 px-3 py-1.5 rounded-lg border border-white/10 text-slate-100"
                  >
                    {file}
                  </div>
                ))}
              </div>
            </div>
          )}

          {showDependencies && step.dependencies.length > 0 && (
            <div>
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300/80">
                Dependencies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {step.dependencies.map((depId) => (
                  <span
                    key={depId}
                    className="rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[11px] text-slate-200"
                  >
                    {depId}
                  </span>
                ))}
              </div>
            </div>
          )}

          {step.generatedCode && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300/80">
                  Code Preview
                </h4>
                {canShowDiff && (
                  <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/10 p-0.5 text-[11px]">
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        setViewMode("preview");
                      }}
                      className={cn(
                        "rounded-full px-2 py-0.5 transition-colors",
                        viewMode === "preview"
                          ? "bg-white/20 text-white"
                          : "text-slate-300 hover:text-white"
                      )}
                    >
                      Preview
                    </button>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        setViewMode("diff");
                      }}
                      className={cn(
                        "rounded-full px-2 py-0.5 transition-colors",
                        viewMode === "diff"
                          ? "bg-white/20 text-white"
                          : "text-slate-300 hover:text-white"
                      )}
                    >
                      Diff
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-white/5 bg-slate-950/70">
                {viewMode === "diff" && diffData ? (
                  <div className="max-h-64 overflow-auto text-xs font-mono scrollbar-hide">
                    {diffData.map((diff) => (
                      <div
                        key={diff.filePath}
                        className="border-b border-white/5 last:border-b-0"
                      >
                        <div className="flex items-center justify-between border-b border-white/5 bg-white/5 px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-slate-300">
                          <span className="truncate pr-2">{diff.filePath}</span>
                          {!diff.hasChanges && (
                            <span className="text-[10px] text-slate-400">
                              No changes
                            </span>
                          )}
                        </div>
                        <table className="w-full border-collapse bg-slate-950">
                          <tbody>
                            {diff.rows.map((row, index) => (
                              <tr
                                key={`${diff.filePath}-${index}`}
                                className={
                                  row.type === "added"
                                    ? "bg-emerald-500/20 border-l-2 border-emerald-400/40"
                                    : row.type === "removed"
                                      ? "bg-rose-500/20 border-l-2 border-rose-400/40"
                                      : "bg-slate-950 border-l border-white/5"
                                }
                              >
                                <td className="w-10 select-none border-r border-white/5 bg-slate-900/90 px-2 text-right text-[10px] text-slate-500">
                                  {row.oldNumber || ""}
                                </td>
                                <td className="w-10 select-none border-r border-white/5 bg-slate-900/90 px-2 text-right text-[10px] text-slate-500">
                                  {row.newNumber || ""}
                                </td>
                                <td className="px-3 py-[3px]">
                                  <pre className="whitespace-pre-wrap text-[12px] leading-relaxed">
                                    <code
                                      className={
                                        row.type === "added"
                                          ? "text-emerald-200 font-medium"
                                          : row.type === "removed"
                                            ? "text-rose-200 font-medium"
                                            : "text-slate-300"
                                      }
                                    >
                                      {row.type === "added"
                                        ? `+ ${row.content}`
                                        : row.type === "removed"
                                          ? `- ${row.content}`
                                          : `  ${row.content}`}
                                    </code>
                                  </pre>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-auto scrollbar-hide">
                    {codeResults.map((result) => (
                      <div
                        key={result.filePath}
                        className="border-b border-white/5 last:border-b-0"
                      >
                        <div className="flex items-center justify-between border-b border-white/5 bg-white/5 px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-slate-300">
                          <span className="truncate pr-2">
                            {result.filePath}
                          </span>
                          {result.description && (
                            <span className="text-[10px] normal-case text-slate-400">
                              {result.description}
                            </span>
                          )}
                        </div>
                        <SyntaxHighlighter
                          language={(
                            result.language || "typescript"
                          ).toLowerCase()}
                          style={oneDark}
                          customStyle={{
                            margin: 0,
                            borderRadius: 0,
                            fontSize: "0.75rem",
                            background: "transparent",
                            padding: "0.75rem",
                          }}
                          codeTagProps={{
                            style: { whiteSpace: "pre" },
                          }}
                        >
                          {result.code}
                        </SyntaxHighlighter>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
