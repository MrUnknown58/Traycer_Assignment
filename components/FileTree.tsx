"use client";

import { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
} from "lucide-react";
import type { FileNode } from "@/lib/types";

export interface FileTreeProps {
  root: FileNode;
  onFileSelect?: (file: FileNode) => void;
  selectedPath?: string;
}

export function FileTree({ root, onFileSelect, selectedPath }: FileTreeProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 bg-white/5 px-5 py-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-300/80">
          File Explorer
        </h3>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <FileTreeNode
          node={root}
          level={0}
          onFileSelect={onFileSelect}
          selectedPath={selectedPath}
        />
      </div>
    </div>
  );
}

interface FileTreeNodeProps {
  node: FileNode;
  level: number;
  onFileSelect?: (file: FileNode) => void;
  selectedPath?: string;
}

function FileTreeNode({
  node,
  level,
  onFileSelect,
  selectedPath,
}: FileTreeNodeProps) {
  const [isExpanded, setIsExpanded] = useState(level < 2); // Auto-expand first 2 levels
  const isSelected = selectedPath === node.path;
  const isDirectory = node.type === "directory";
  const hasChildren = node.children && node.children.length > 0;

  const handleClick = () => {
    if (isDirectory) {
      setIsExpanded(!isExpanded);
    } else {
      onFileSelect?.(node);
    }
  };

  const getFileIcon = () => {
    if (isDirectory) {
      return isExpanded ? (
        <FolderOpen className="w-4 h-4 text-yellow-500" />
      ) : (
        <Folder className="w-4 h-4 text-yellow-500" />
      );
    }

    // File icons based on extension
    const ext = node.name.split(".").pop()?.toLowerCase();
    const colorMap: Record<string, string> = {
      tsx: "text-blue-500",
      ts: "text-blue-600",
      jsx: "text-cyan-500",
      js: "text-yellow-600",
      json: "text-green-600",
      css: "text-pink-500",
      md: "text-gray-500",
    };

    return (
      <File className={`w-4 h-4 ${colorMap[ext || ""] || "text-gray-400"}`} />
    );
  };

  return (
    <div>
      <button
        onClick={handleClick}
        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
          isSelected
            ? "bg-sky-500/15 text-sky-100"
            : "text-slate-200 hover:bg-white/5"
        }`}
        style={{ paddingLeft: `${level * 14 + 8}px` }}
      >
        {isDirectory && hasChildren && (
          <span className="flex-shrink-0">
            {isExpanded ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )}
          </span>
        )}
        {!isDirectory && <span className="w-3" />}
        {getFileIcon()}
        <span className="truncate text-sm">{node.name}</span>
        {node.size !== undefined && !isDirectory && (
          <span className="ml-auto text-xs text-slate-400">
            {formatFileSize(node.size)}
          </span>
        )}
      </button>

      {isDirectory && isExpanded && hasChildren && (
        <div>
          {node.children!.map((child) => (
            <FileTreeNode
              key={child.path}
              node={child}
              level={level + 1}
              onFileSelect={onFileSelect}
              selectedPath={selectedPath}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}
