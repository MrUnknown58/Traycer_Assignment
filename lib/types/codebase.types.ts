// lib/types/codebase.types.ts

export interface CodebaseAnalysis {
  projectPath: string;
  fileTree: FileNode[];
  dependencies: DependencyInfo[];
  statistics: CodebaseStatistics;
  languages: LanguageDistribution[];
}

export interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  size?: number;
  extension?: string;
  language?: string;
}

export interface DependencyInfo {
  name: string;
  version: string;
  type: "production" | "development";
  description?: string;
}

export interface CodebaseStatistics {
  totalFiles: number;
  totalLines: number;
  totalSize: number;
  filesByType: Record<string, number>;
}

export interface LanguageDistribution {
  language: string;
  percentage: number;
  files: number;
  lines: number;
}

export interface FileContent {
  path: string;
  content: string;
  language: string;
  imports?: string[];
  exports?: string[];
  functions?: FunctionInfo[];
  classes?: ClassInfo[];
  keywords?: string[];
}

export interface FunctionInfo {
  name: string;
  lineStart: number;
  lineEnd: number;
  parameters: string[];
  isAsync: boolean;
  isExported: boolean;
}

export interface ClassInfo {
  name: string;
  lineStart: number;
  lineEnd: number;
  methods: string[];
  isExported: boolean;
}
