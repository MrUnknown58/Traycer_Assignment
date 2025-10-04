// app/page.tsx

"use client";

import { useState, useEffect } from "react";
import { PlanningPanel } from "@/components/PlanningPanel";
import { ChatInterface } from "@/components/ChatInterface";
import { SettingsPanel } from "@/components/SettingsPanel";
import { FileTree } from "@/components/FileTree";
import { CodePreview } from "@/components/CodePreview";
import { FileSystemToolbar } from "@/components/FileSystemToolbar";
import { usePlannerStore } from "@/lib/store/usePlannerStore";
import { fileSystem } from "@/lib/services/fileSystem";
import type { FileNode } from "@/lib/types";

export default function Home() {
  const { currentPlan, selectedStepId } = usePlannerStore();
  const [fileTree, setFileTree] = useState<FileNode | null>(null);
  const [selectedFile, setSelectedFile] = useState<FileNode | null>(null);
  const [fileContent, setFileContent] = useState<string>("");

  // Load file tree
  const loadFileTree = async () => {
    const tree = await fileSystem.getFileTree();
    setFileTree(tree);
  };

  useEffect(() => {
    loadFileTree();
  }, []);

  // Get code preview for selected step
  const selectedStep = currentPlan?.steps.find((s) => s.id === selectedStepId);
  const showCodePreview = selectedStep?.generatedCode || fileContent;
  const codeResults = selectedStep?.metadata?.codeResults;
  const originalFiles = (selectedStep?.metadata?.fileContents ??
    null) as Record<string, string> | null;
  const hasDiffData = Boolean(codeResults?.length && originalFiles);

  const totalSteps = currentPlan?.steps.length ?? 0;
  const completedSteps = currentPlan?.steps.filter(
    (step) => step.status === "completed"
  ).length;
  const planConfidence = Math.round(
    (currentPlan?.analysis?.confidence ?? 0.52) * 100
  );
  const activePlanTitle = currentPlan?.title ?? "Plan your next move";
  const activePlanDescription =
    currentPlan?.description ??
    "Describe what you want to build in the chat to generate a structured execution plan.";

  const handleFileSelect = async (file: FileNode) => {
    setSelectedFile(file);
    if (file.type === "file") {
      const content = await fileSystem.readFile(file.path);
      setFileContent(content.content);
    }
  };

  const handleApplySuccess = () => {
    // Refresh file tree after applying changes
    loadFileTree();
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="relative min-h-screen overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.18),_transparent_55%)]" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[640px] -translate-x-1/2 bg-[radial-gradient(circle_at_center,_rgba(124,58,237,0.12),_transparent_65%)]" />

        <div className="relative mx-auto flex min-h-screen max-w-[1600px] flex-col px-6 py-6 lg:px-10">
          <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-300/80">
                Traycer workspace
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-white/95 md:text-4xl">
                {activePlanTitle}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300/90">
                {activePlanDescription}
              </p>
            </div>
            <div className="grid w-full gap-3 sm:grid-cols-3 md:w-auto">
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-sm backdrop-blur">
                <span className="text-xs uppercase tracking-wide text-slate-300/80">
                  Progress
                </span>
                <p className="mt-1 text-lg font-semibold text-white">
                  {completedSteps}/{totalSteps}
                </p>
                <p className="text-xs text-slate-400">steps completed</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-sm backdrop-blur">
                <span className="text-xs uppercase tracking-wide text-slate-300/80">
                  Confidence
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <p className="text-lg font-semibold text-white">
                    {planConfidence}%
                  </p>
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-sky-400"
                      style={{ width: `${planConfidence}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-400">agent assessment</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-sm backdrop-blur">
                <span className="text-xs uppercase tracking-wide text-slate-300/80">
                  Context
                </span>
                <p className="mt-1 text-lg font-semibold text-white">
                  {selectedFile?.name || selectedStep?.title || "Idle"}
                </p>
                <p className="text-xs text-slate-400">active focus</p>
              </div>
            </div>
          </header>

          <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)_28rem]">
            {/* File explorer */}
            <div className="flex min-h-0 max-h-screen overflow-hidden flex-col rounded-3xl border border-white/10 bg-white/5 shadow-lg shadow-black/20 backdrop-blur">
              <FileSystemToolbar onAccessGranted={loadFileTree} />
              <div className="flex-1 overflow-auto">
                {fileTree ? (
                  <FileTree
                    root={fileTree}
                    onFileSelect={handleFileSelect}
                    selectedPath={selectedFile?.path}
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                    <span className="text-sm font-medium text-slate-200/90">
                      Project Explorer
                    </span>
                    <p className="text-xs text-slate-400">
                      Connect to a project folder to load the real file tree.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Planning + chat */}
            <div className="flex min-h-0 max-h-screen overflow-scroll scrollbar-hide flex-col gap-4">
              <div className="flex-1 min-h-0 max-h-screen overflow-scroll scrollbar-hide rounded-3xl border border-white/10 bg-white/5 shadow-lg shadow-black/20 backdrop-blur">
                <PlanningPanel />
              </div>
              <div className="flex-none rounded-3xl border border-white/10 bg-white/5 shadow-lg shadow-black/20 backdrop-blur">
                <ChatInterface />
              </div>
            </div>

            {/* Code preview */}
            <div className="flex min-h-0 max-h-screen overflow-scroll scrollbar-hide flex-col rounded-3xl border border-white/10 bg-white/5 shadow-lg shadow-black/20 backdrop-blur">
              {showCodePreview ? (
                <CodePreview
                  code={selectedStep?.generatedCode || fileContent}
                  language={
                    selectedFile?.path?.split(".").pop() || "typescript"
                  }
                  filePath={
                    selectedStep?.targetFiles[0] ||
                    selectedFile?.path ||
                    "preview"
                  }
                  showDiff={Boolean(selectedStep?.diffPreview) || hasDiffData}
                  diffSummary={selectedStep?.diffPreview}
                  codeResults={codeResults}
                  originalFiles={originalFiles}
                  onApplySuccess={handleApplySuccess}
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
                  <span className="text-sm font-medium text-slate-200">
                    Code Preview
                  </span>
                  <p className="text-xs text-slate-400">
                    Generate code for a step or open a file to inspect its
                    contents.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <SettingsPanel />
    </main>
  );
}
