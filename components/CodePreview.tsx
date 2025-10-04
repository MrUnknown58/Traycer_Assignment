"use client";

import { useEffect, useMemo, useState } from "react";
import { Code, Copy, Check, Download } from "lucide-react";
import { ApplyCodeButton } from "./ApplyCodeButton";
import type { CodeGenerationResult } from "@/lib/services/codeGenerator";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { diffLines, type Change } from "diff";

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

export interface CodePreviewProps {
  code: string;
  language: string;
  filePath: string;
  showDiff?: boolean;
  diffSummary?: string;
  codeResults?: CodeGenerationResult[];
  originalFiles?: Record<string, string> | null;
  onApplySuccess?: () => void;
}

export function CodePreview({
  code,
  language,
  filePath,
  showDiff = false,
  diffSummary,
  codeResults,
  originalFiles,
  onApplySuccess,
}: CodePreviewProps) {
  const [copied, setCopied] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"preview" | "diff">("preview");

  const availableResults = useMemo(() => {
    if (codeResults && codeResults.length > 0) {
      return codeResults;
    }

    return [
      {
        filePath,
        code,
        language,
        description: "",
      },
    ];
  }, [codeResults, code, filePath, language]);

  const diffData = useMemo<DiffResult[] | null>(() => {
    if (!codeResults || codeResults.length === 0 || !originalFiles) {
      return null;
    }

    return codeResults.map((result) => {
      const originalCode = originalFiles?.[result.filePath] ?? "";
      const diff = diffLines(originalCode, result.code);
      let oldLine = 1;
      let newLine = 1;

      const rows = diff.flatMap<DiffRow>((part: Change) => {
        const lines = part.value.split("\n");
        if (lines[lines.length - 1] === "") {
          lines.pop();
        }

        return lines.map((line: string) => {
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
        hasChanges: rows.some((row: DiffRow) => row.type !== "unchanged"),
      };
    });
  }, [codeResults, originalFiles]);

  const canShowDiff = useMemo(() => {
    const hasComputedDiff = Boolean(
      diffData && diffData.some((d) => d?.hasChanges)
    );
    return hasComputedDiff || (showDiff && Boolean(diffSummary));
  }, [diffData, showDiff, diffSummary]);

  useEffect(() => {
    if (!canShowDiff) {
      setActiveView("preview");
      return;
    }

    if (diffData && diffData.some((d) => d?.hasChanges)) {
      setActiveView("diff");
    } else {
      setActiveView("preview");
    }
  }, [canShowDiff, diffData, filePath]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filePath.split("/").pop() || "code.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-5 py-4">
        <div className="flex items-center gap-2">
          <Code className="h-4 w-4 text-sky-300/80" />
          <span className="text-sm font-semibold text-white/90">
            {filePath}
          </span>
          <span className="rounded-full border border-white/10 bg-white/10 px-2 py-0.5 text-[11px] uppercase tracking-[0.2em] text-slate-300/80">
            {language}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {canShowDiff && (
            <div className="mr-2 flex items-center gap-1 rounded-full border border-white/10 bg-white/10 p-0.5 text-xs">
              <button
                onClick={() => setActiveView("preview")}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  activeView === "preview"
                    ? "bg-white/20 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Preview
              </button>
              <button
                onClick={() => setActiveView("diff")}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  activeView === "diff"
                    ? "bg-white/20 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Diff
              </button>
            </div>
          )}
          <button
            onClick={handleCopy}
            className="rounded-full border border-white/10 bg-white/10 p-1.5 text-slate-300 transition-colors hover:bg-white/20"
            title="Copy code"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-300" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={handleDownload}
            className="rounded-full border border-white/10 bg-white/10 p-1.5 text-slate-300 transition-colors hover:bg-white/20"
            title="Download file"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showDiff && diffSummary && (
        <div className="border-b border-white/10 bg-sky-500/10 px-5 py-4">
          <h4 className="mb-1 text-xs font-semibold uppercase tracking-[0.25em] text-sky-100">
            Changes
          </h4>
          <p className="text-xs text-slate-100/85">{diffSummary}</p>
        </div>
      )}

      {codeResults && codeResults.length > 0 && (
        <div className="border-b border-white/10 bg-white/5 px-5 py-4">
          <ApplyCodeButton
            codeResults={codeResults}
            onSuccess={() => {
              setApplyError(null);
              onApplySuccess?.();
            }}
            onError={setApplyError}
          />
          {applyError && (
            <div className="mt-3 rounded border border-rose-400/30 bg-rose-500/10 p-2 text-xs text-rose-100">
              {applyError}
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-auto bg-slate-950/60 scrollbar-hide">
        {activeView === "diff" && diffData ? (
          <div className="space-y-4 px-5 py-5">
            {diffData.map((diff) => (
              <div
                key={diff.filePath}
                className="overflow-hidden rounded-2xl border border-white/5 bg-slate-950/70"
              >
                <div className="flex items-center justify-between border-b border-white/5 bg-white/5 px-4 py-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-200">
                    {diff.filePath}
                  </span>
                  {!diff.hasChanges && (
                    <span className="text-[10px] uppercase tracking-[0.3em] text-slate-400">
                      No changes detected
                    </span>
                  )}
                </div>
                <div className="max-h-[480px] overflow-auto text-xs font-mono scrollbar-hide">
                  <table className="w-full border-collapse bg-slate-950">
                    <tbody>
                      {diff.rows.map((row, index) => (
                        <tr
                          key={`${diff.filePath}-${index}`}
                          className={
                            (row.type === "added"
                              ? "bg-emerald-500/20 border-l-2 border-emerald-400/40"
                              : row.type === "removed"
                                ? "bg-rose-500/20 border-l-2 border-rose-400/40"
                                : "bg-slate-950 border-l border-white/5") + " "
                          }
                        >
                          <td className="w-12 select-none border-r border-white/5 bg-slate-900/90 px-2 text-right text-[11px] text-slate-500">
                            {row.oldNumber || ""}
                          </td>
                          <td className="w-12 select-none border-r border-white/5 bg-slate-900/90 px-2 text-right text-[11px] text-slate-500">
                            {row.newNumber || ""}
                          </td>
                          <td className="px-3 py-[3px]">
                            <pre
                              className={
                                `whitespace-pre-wrap text-[12px] leading-relaxed rounded-md px-2 py-1 ` +
                                (row.type === "added"
                                  ? "bg-emerald-500/10 text-emerald-100"
                                  : row.type === "removed"
                                    ? "bg-rose-500/10 text-rose-100"
                                    : "bg-transparent text-slate-300")
                              }
                            >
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
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4 px-5 py-5">
            {availableResults.map((result) => (
              <div
                key={result.filePath}
                className="overflow-hidden rounded-2xl border border-white/5 bg-slate-950/70"
              >
                <div className="flex items-center justify-between border-b border-white/5 bg-white/5 px-4 py-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-200">
                    {result.filePath}
                  </span>
                  {result.description && (
                    <span className="text-[11px] text-slate-300">
                      {result.description}
                    </span>
                  )}
                </div>
                <SyntaxHighlighter
                  language={(
                    result.language ||
                    language ||
                    "typescript"
                  ).toLowerCase()}
                  style={oneDark}
                  customStyle={{
                    margin: 0,
                    borderRadius: 0,
                    fontSize: "0.8rem",
                    background: "transparent",
                    padding: "1rem",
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

      <div className="border-t border-white/10 bg-white/5 px-5 py-3 text-xs text-slate-300">
        {code.split("\n").length} lines | {code.length} characters
      </div>
    </div>
  );
}
