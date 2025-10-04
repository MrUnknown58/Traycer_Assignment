// components/ChatInterface.tsx

"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles } from "lucide-react";
import { usePlannerStore } from "@/lib/store/usePlannerStore";
import { AgentOrchestrator } from "@/lib/agents/AgentOrchestrator";
import { fileSystem } from "@/lib/services/fileSystem";
import type {
  AgentContext,
  FileNode as ProjectFileNode,
  FileContent as ProjectFileContent,
  DependencyInfo,
  StreamingResponse,
} from "@/lib/types";

const PROJECT_CONTEXT_FILE_LIMIT = 20;

type FileSystemTreeNode = Awaited<ReturnType<typeof fileSystem.getFileTree>>;

interface ProjectContext {
  projectId: string;
  fileTree?: ProjectFileNode[];
  projectFiles?: ProjectFileContent[];
  dependencies?: DependencyInfo[];
}

function normalizeFileNode(node: FileSystemTreeNode): ProjectFileNode {
  const fileMeta = node as { extension?: string; size?: number };

  return {
    name: node.name,
    path: node.path,
    type: node.type,
    extension: fileMeta.extension,
    size: fileMeta.size,
    children: node.children?.map((child) =>
      normalizeFileNode(child as FileSystemTreeNode)
    ),
  };
}

function collectFilePaths(node: ProjectFileNode, acc: string[] = []): string[] {
  if (node.type === "file") {
    if (!node.path.includes("_placeholder")) {
      acc.push(node.path);
    }
    return acc;
  }

  node.children?.forEach((child) => collectFilePaths(child, acc));
  return acc;
}

async function gatherProjectContext(): Promise<ProjectContext> {
  if (typeof window === "undefined" || !fileSystem.isSupported()) {
    return { projectId: "traycer-sample" };
  }

  try {
    const tree = await fileSystem.getFileTree();
    if (!tree) {
      return { projectId: "traycer-sample" };
    }

    const normalizedRoot = normalizeFileNode(tree as FileSystemTreeNode);
    const isPlaceholder =
      normalizedRoot.children?.length === 1 &&
      normalizedRoot.children[0]?.path === "_placeholder";

    if (isPlaceholder) {
      return { projectId: "traycer-sample" };
    }

    const fileTree = normalizedRoot.children ?? [];
    const filePaths = collectFilePaths(normalizedRoot)
      .filter((path) => path !== "_placeholder")
      .slice(0, PROJECT_CONTEXT_FILE_LIMIT);

    const projectFiles: ProjectFileContent[] = [];

    for (const path of filePaths) {
      try {
        const content = await fileSystem.readFile(path);
        projectFiles.push({
          path,
          content: content.content,
          language: content.language,
        });
      } catch (error) {
        console.warn("Failed to read file for context", path, error);
      }
    }

    let dependencies: DependencyInfo[] | undefined;

    try {
      const pkg = await fileSystem.readFile("package.json");
      const parsed = JSON.parse(pkg.content) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };

      dependencies = [
        ...Object.entries(parsed.dependencies ?? {}).map(([name, version]) => ({
          name,
          version,
          type: "production" as const,
        })),
        ...Object.entries(parsed.devDependencies ?? {}).map(
          ([name, version]) => ({
            name,
            version,
            type: "development" as const,
          })
        ),
      ];
    } catch (error) {
      console.warn("Unable to parse package.json for dependencies", error);
    }

    return {
      projectId: normalizedRoot.name || "local-project",
      fileTree,
      projectFiles,
      dependencies,
    };
  } catch (error) {
    console.warn("Failed to gather project context", error);
    return { projectId: "traycer-sample" };
  }
}

export function ChatInterface() {
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { setCurrentPlan, startStreaming, addStreamingMessage, stopStreaming } =
    usePlannerStore();

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    // Get API key from localStorage
    const apiKey = localStorage.getItem("gemini_api_key");
    if (!apiKey) {
      alert("Please set your Gemini API key in settings (click the gear icon)");
      return;
    }

    const userIntent = input.trim();
    setInput("");
    setIsProcessing(true);

    try {
      startStreaming();

      const orchestrator = new AgentOrchestrator({
        apiKey,
        enableStreaming: true,
      });

      const { projectId, fileTree, projectFiles, dependencies } =
        await gatherProjectContext();

      const primaryFile = projectFiles?.[0];

      const context: AgentContext = {
        code: primaryFile?.content ?? "",
        fileName: primaryFile?.path ?? "index.ts",
        projectPath: projectId,
        userIntent,
        fileTree,
        projectFiles,
        dependencies,
      };

      const result = await orchestrator.orchestrate(
        context,
        (message: StreamingResponse) => {
          addStreamingMessage(message);
        }
      );

      setCurrentPlan(result.plan);
    } catch (error) {
      console.error("Orchestration failed:", error);
      // TODO: Show error toast
    } finally {
      setIsProcessing(false);
      stopStreaming();
    }
  };

  return (
    <div className="px-6 py-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-300/80">
            Agent prompt
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Ask for new features, refinements, or fixes — the orchestration
            engine will plan and code the changes.
          </p>
        </div>
        {isProcessing && (
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-sky-100">
            <Sparkles className="h-3.5 w-3.5 animate-spin" />
            Orchestrating
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="relative">
        <div className="flex items-end gap-3">
          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Describe what you want to build..."
              className="w-full max-h-40 resize-none rounded-2xl border border-white/10 bg-slate-950/50 px-5 py-4 pr-14 text-sm text-slate-100 shadow-inner shadow-black/20 transition-all placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40 overflow-clip"
              rows={1}
              disabled={isProcessing}
            />
            <Sparkles className="pointer-events-none absolute right-4 top-4 h-5 w-5 text-sky-300/70" />
          </div>

          <button
            type="submit"
            disabled={!input.trim() || isProcessing}
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-sky-400 text-white shadow-lg shadow-sky-500/30 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Press{" "}
          <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px]">
            Enter
          </kbd>
          to send,{" "}
          <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px]">
            Shift+Enter
          </kbd>
          for a new line
        </p>
      </form>
    </div>
  );
}
