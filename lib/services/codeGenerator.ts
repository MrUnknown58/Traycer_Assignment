// lib/services/codeGenerator.ts

import { geminiService } from "./gemini";
import type { PlanStep } from "../types";

export interface CodeGenerationResult {
  filePath: string;
  code: string;
  language: string;
  description: string;
  dependencies?: string[];
}

export interface CodeGenerationRequest {
  step: PlanStep;
  context: {
    projectType?: string;
    framework?: string;
    existingFiles?: string[];
  };
}

class CodeGenerator {
  async generateCodeForStep(
    request: CodeGenerationRequest
  ): Promise<CodeGenerationResult[]> {
    const { step, context } = request;

    const prompt = this.buildCodeGenerationPrompt(step, context);

    try {
      const response = await geminiService.generateJSON<{
        files: Array<{
          filePath: string;
          code: string;
          language: string;
          description: string;
          dependencies?: string[];
        }>;
      }>(prompt);

      return response.files;
    } catch (error) {
      console.error("Code generation error:", error);
      // Fallback to basic code generation
      return this.generateBasicCode(step);
    }
  }

  private buildCodeGenerationPrompt(
    step: PlanStep,
    context: CodeGenerationRequest["context"]
  ): string {
    return `
You are an expert code generator. Generate production-ready code for the following implementation step.

**Step Details:**
- **Title**: ${step.title}
- **Description**: ${step.description}
- **Type**: ${step.type}
- **Target Files**: ${step.targetFiles.join(", ")}

**Project Context:**
- **Project Type**: ${context.projectType || "TypeScript/React"}
- **Framework**: ${context.framework || "Next.js"}
- **Existing Files**: ${context.existingFiles?.join(", ") || "None"}

**Technical Details:**
${step.metadata ? JSON.stringify(step.metadata, null, 2) : "None provided"}

**Requirements:**
1. Generate complete, production-ready code
2. Follow best practices for the technology stack
3. Include proper TypeScript types
4. Add JSDoc comments for complex functions
5. Implement error handling where appropriate
6. Make code modular and maintainable

**Output Format (JSON):**
{
  "files": [
    {
      "filePath": "path/to/file.tsx",
      "code": "// Complete file content here",
      "language": "typescript" | "tsx" | "javascript" | "json" | "css",
      "description": "Brief description of what this file does",
      "dependencies": ["package1", "package2"] // NPM packages needed
    }
  ]
}

Generate clean, well-structured code that can be directly saved to files.
`;
  }

  private generateBasicCode(step: PlanStep): CodeGenerationResult[] {
    // Fallback: Generate basic template based on step type
    const language = step.targetFiles[0]?.endsWith(".tsx")
      ? "tsx"
      : step.targetFiles[0]?.endsWith(".ts")
        ? "typescript"
        : "typescript";

    return step.targetFiles.map((filePath) => ({
      filePath,
      code: this.generateTemplateCode(step, filePath),
      language,
      description: `${step.type} implementation for ${step.title}`,
      dependencies: [],
    }));
  }

  private generateTemplateCode(step: PlanStep, filePath: string): string {
    const fileName = filePath.split("/").pop() || "Component";
    const componentName =
      fileName
        .replace(/\.(tsx?|jsx?)$/, "")
        .charAt(0)
        .toUpperCase() + fileName.replace(/\.(tsx?|jsx?)$/, "").slice(1);

    if (filePath.endsWith(".tsx")) {
      return `// ${filePath}
// ${step.description}

import React from 'react';

interface ${componentName}Props {
  // Define props here
}

export function ${componentName}(props: ${componentName}Props) {
  return (
    <div>
      {/* TODO: Implement ${step.title} */}
      <h2>${componentName}</h2>
    </div>
  );
}
`;
    }

    if (filePath.endsWith(".ts")) {
      return `// ${filePath}
// ${step.description}

/**
 * TODO: Implement ${step.title}
 */
export function ${componentName.toLowerCase()}() {
  // Implementation here
}
`;
    }

    return `// ${filePath}\n// ${step.description}\n\n// TODO: Implement ${step.title}\n`;
  }

  async generateDiff(originalCode: string, newCode: string): Promise<string> {
    const prompt = `
Generate a human-readable diff summary comparing these code versions:

**Original Code:**
\`\`\`
${originalCode.slice(0, 2000)}${originalCode.length > 2000 ? "... (truncated)" : ""}
\`\`\`

**New Code:**
\`\`\`
${newCode.slice(0, 2000)}${newCode.length > 2000 ? "... (truncated)" : ""}
\`\`\`

Provide a concise summary of:
1. What changed (additions, modifications, deletions)
2. Key functional changes
3. New dependencies or imports
4. Potential breaking changes

Keep it brief and actionable.
`;

    try {
      return await geminiService.generateText(prompt);
    } catch (error) {
      return "Unable to generate diff summary. Please review changes manually.";
    }
  }
}

// Export singleton instance
export const codeGenerator = new CodeGenerator();
