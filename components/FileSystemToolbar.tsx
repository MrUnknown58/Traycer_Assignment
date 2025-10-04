// components/FileSystemToolbar.tsx

"use client";

import { useState } from "react";
import { FolderOpen, RefreshCw, AlertCircle } from "lucide-react";
import { fileSystem } from "@/lib/services/fileSystem";

interface FileSystemToolbarProps {
  onAccessGranted?: () => void;
}

export function FileSystemToolbar({ onAccessGranted }: FileSystemToolbarProps) {
  const [isRequesting, setIsRequesting] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenFolder = async () => {
    setIsRequesting(true);
    setError(null);

    try {
      const granted = await fileSystem.requestDirectoryAccess();

      if (granted) {
        setHasAccess(true);
        onAccessGranted?.();
      } else {
        setError("Access denied. Please try again and allow access.");
      }
    } catch (err) {
      setError("Failed to open folder. Please try again.");
      console.error("Folder access error:", err);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleRefresh = () => {
    if (onAccessGranted) {
      onAccessGranted();
    }
  };

  if (!fileSystem.isSupported()) {
    return (
      <div className="border-b border-amber-400/30 bg-amber-400/10 px-5 py-4 text-amber-100">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <div className="space-y-1 text-xs">
            <p className="font-semibold uppercase tracking-[0.25em] text-amber-200">
              Browser limitation
            </p>
            <p>
              Your browser does not support the File System Access API. Switch
              to Chrome, Edge, or Opera to connect a local project folder.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-white/10 px-5 py-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-300/80">
              Project access
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Connect your local workspace to read and update files securely.
            </p>
          </div>
          {hasAccess && (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.7)]" />
              Connected
            </span>
          )}
        </div>

        {!hasAccess ? (
          <button
            onClick={handleOpenFolder}
            disabled={isRequesting}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-all hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRequesting ? (
              <>
                <RefreshCw className="h-3 w-3 animate-spin" />
                Opening...
              </>
            ) : (
              <>
                <FolderOpen className="h-3 w-3" />
                Open Project Folder
              </>
            )}
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-400">
              Traycer mirrors changes locally and creates backups automatically.
            </p>
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-white/20"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
