"use client";

import { useState, useEffect } from "react";
import { Settings, X, Check, AlertCircle } from "lucide-react";

export function SettingsPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Load API key from localStorage
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("gemini_api_key");
      if (stored) {
        setApiKey(stored);
        setSaved(true);
      }
    }
  }, []);

  const handleSave = () => {
    if (!apiKey.trim()) {
      setError("API key cannot be empty");
      return;
    }

    if (!apiKey.startsWith("AI")) {
      setError("Invalid Gemini API key format (should start with 'AI')");
      return;
    }

    localStorage.setItem("gemini_api_key", apiKey);
    setSaved(true);
    setError("");
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClear = () => {
    localStorage.removeItem("gemini_api_key");
    setApiKey("");
    setSaved(false);
    setError("");
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 p-3 bg-primary text-primary-foreground rounded-full shadow-lg hover:opacity-90 transition-opacity"
        title="Settings"
      >
        <Settings className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-card bg-white border border-border rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Settings</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-muted rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Google Gemini API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setError("");
              }}
              placeholder="AIza..."
              className="w-full px-3 py-2 border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Get your API key from{" "}
              <a
                href="https://makersuite.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                Google AI Studio
              </a>
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {saved && !error && (
            <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-md">
              <Check className="w-4 h-4 text-green-600" />
              <p className="text-sm text-green-600">
                API key saved successfully!
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity"
            >
              Save API Key
            </button>
            <button
              onClick={handleClear}
              className="px-4 py-2 border border-border rounded-md hover:bg-muted transition-colors"
            >
              Clear
            </button>
          </div>

          <div className="pt-4 border-t border-border">
            <h3 className="text-sm font-medium mb-2">About</h3>
            <p className="text-xs text-muted-foreground">
              Traycer uses Google Gemini AI to provide intelligent code analysis
              and planning. Your API key is stored locally in your browser and
              never sent to our servers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
