// lib/services/gemini.ts

import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";

export interface GeminiConfig {
  apiKey: string;
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface StreamingCallback {
  onChunk: (text: string) => void;
  onComplete: (fullText: string) => void;
  onError?: (error: Error) => void;
}

class GeminiService {
  private genAI: GoogleGenerativeAI | null = null;
  private model: GenerativeModel | null = null;
  private config: GeminiConfig = {
    apiKey: "",
    model: "gemini-flash-lite-latest",
    temperature: 0.7,
    maxOutputTokens: 8192,
  };

  initialize(config: Partial<GeminiConfig>) {
    this.config = { ...this.config, ...config };

    if (!this.config.apiKey) {
      throw new Error("Gemini API key is required");
    }

    this.genAI = new GoogleGenerativeAI(this.config.apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: this.config.model!,
    });
  }

  isInitialized(): boolean {
    return this.model !== null;
  }

  async generateText(prompt: string): Promise<string> {
    if (!this.model) {
      throw new Error("Gemini service not initialized");
    }

    try {
      const result = await this.model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: this.config.temperature,
          maxOutputTokens: this.config.maxOutputTokens,
        },
      });

      const response = result.response;
      return response.text();
    } catch (error) {
      console.error("Gemini generation error:", error);
      throw new Error(
        `Failed to generate content: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async generateTextStreaming(
    prompt: string,
    callback: StreamingCallback
  ): Promise<void> {
    if (!this.model) {
      throw new Error("Gemini service not initialized");
    }

    try {
      const result = await this.model.generateContentStream({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: this.config.temperature,
          maxOutputTokens: this.config.maxOutputTokens,
        },
      });

      let fullText = "";

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        fullText += chunkText;
        callback.onChunk(chunkText);
      }

      callback.onComplete(fullText);
    } catch (error) {
      console.error("Gemini streaming error:", error);
      const err =
        error instanceof Error ? error : new Error("Unknown streaming error");
      callback.onError?.(err);
      throw err;
    }
  }

  async generateJSON<T = unknown>(prompt: string): Promise<T> {
    const text = await this.generateText(prompt);

    // Extract JSON from markdown code blocks if present
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/);
    const jsonText = jsonMatch ? jsonMatch[1] : text;

    try {
      return JSON.parse(jsonText) as T;
    } catch (error) {
      console.error("Failed to parse JSON response:", jsonText);
      throw new Error("Invalid JSON response from Gemini");
    }
  }

  getConfig(): GeminiConfig {
    return { ...this.config };
  }
}

// Export singleton instance
export const geminiService = new GeminiService();

// Helper to get API key from environment
export function getGeminiApiKey(): string {
  if (typeof window !== "undefined") {
    // Client-side: try to get from localStorage or throw
    const key = localStorage.getItem("gemini_api_key");
    if (!key) {
      throw new Error("Gemini API key not found. Please set it in settings.");
    }
    return key;
  }

  // Server-side: get from environment variable
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY environment variable not set");
  }
  return key;
}
