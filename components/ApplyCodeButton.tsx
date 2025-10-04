// components/ApplyCodeButton.tsx

"use client";

import { useState } from "react";
import { Save, Check, AlertTriangle, Loader2 } from "lucide-react";
import { fileSystem } from "@/lib/services/fileSystem";
import type { CodeGenerationResult } from "@/lib/services/codeGenerator";

interface ApplyCodeButtonProps {
  codeResults: CodeGenerationResult[];
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function ApplyCodeButton({
  codeResults,
  onSuccess,
  onError,
}: ApplyCodeButtonProps) {
  const [isApplying, setIsApplying] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [applied, setApplied] = useState(false);

  const handleApply = async () => {
    setIsApplying(true);
    setShowConfirm(false);

    try {
      // Write each file
      for (const result of codeResults) {
        await fileSystem.writeFile(result.filePath, result.code, {
          backup: true, // Create backup before writing
          createDirectories: true,
        });
      }

      setApplied(true);
      onSuccess?.();

      // Reset after 3 seconds
      setTimeout(() => setApplied(false), 3000);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to apply changes";
      onError?.(message);
      console.error("Error applying code:", error);
    } finally {
      setIsApplying(false);
    }
  };

  if (applied) {
    return (
      <div className="px-3 py-2 bg-green-500/10 text-green-700 rounded-md flex items-center justify-center gap-2 text-sm font-medium">
        <Check className="h-4 w-4" />
        Changes Applied
      </div>
    );
  }

  if (showConfirm) {
    return (
      <div className="space-y-2">
        <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
          <div className="flex items-start gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-medium text-yellow-700 mb-1">
                Apply {codeResults.length} file
                {codeResults.length !== 1 ? "s" : ""}?
              </p>
              <p className="text-xs text-yellow-600">
                This will write code to your project files. Backups will be
                created automatically.
              </p>
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleApply}
              disabled={isApplying}
              className="flex-1 px-3 py-1.5 text-xs font-medium rounded bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isApplying ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin inline mr-1" />
                  Applying...
                </>
              ) : (
                "Confirm"
              )}
            </button>
            <button
              onClick={() => setShowConfirm(false)}
              className="px-3 py-1.5 text-xs font-medium rounded bg-muted text-foreground hover:bg-muted/80"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors flex items-center gap-2 text-sm font-medium"
    >
      <Save className="h-4 w-4" />
      Apply Changes
    </button>
  );
}
