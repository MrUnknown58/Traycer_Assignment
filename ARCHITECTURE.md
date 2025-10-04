# ARCHITECTURE.md (archived)

This document was archived and its full contents have been moved to
`internal_docs/ARCHIVE.md` to keep the repository root focused and
lightweight. If you need to review the full architecture notes, please
open `internal_docs/ARCHIVE.md` in your local workspace.

## Data Flow

### 1. Plan Generation Flow

```
User Input (Chat)
    ↓
Analysis Agent
    ↓ (analyzes requirements, gathers context)
Observation Agent
    ↓ (identifies key insights, patterns)
Approach Agent
    ↓ (determines strategy, selects patterns)
Planning Agent
    ↓ (generates step-by-step plan)
PlanningPanel (displays plan)
    ↓
usePlannerStore (stores plan)
```

### 2. Code Generation Flow

```
User clicks "Generate Code" on step
    ↓
PlanStepCard.handleGenerateCode()
    ↓
CodeGenerator.generateCodeForStep()
    ↓
    - buildCodeGenerationPrompt()
    - includes: step details, context, previous steps
    ↓
Gemini API (generates structured JSON)
    ↓
CodeGenerationResult[]
    - filePath, code, language, description
    ↓
usePlannerStore.updatePlanStep()
    ↓
CodePreview component displays generated code
```

### 3. File System Flow (Future)

```
User selects file in FileTree
    ↓
FileSystemService.readFile()
    ↓
    [Currently mocked - returns placeholder]
    [Future: File System Access API or Backend]
    ↓
File content returned
    ↓
CodePreview displays file content
```

## Component Hierarchy

```
app/page.tsx (Main Layout)
├── FileTree (Left Sidebar)
│   └── FileTreeNode (Recursive)
│       ├── Folder Icons
│       ├── File Icons (color-coded)
│       └── Selection Highlighting
│
├── PlanningPanel (Center - Top)
│   ├── Plan Header
│   │   ├── Title & Description
│   │   ├── Streaming Indicator
│   │   └── Analysis Toggle
│   ├── Analysis Details (Collapsible)
│   │   ├── Final Thought
│   │   ├── Confidence Score
│   │   └── Tags
│   ├── Steps Toolbar
│   │   ├── Step Count
│   │   └── Expand/Collapse All
│   └── Steps List
│       └── PlanStepCard (for each step)
│           ├── Step Header
│           │   ├── Expand/Collapse Button
│           │   ├── Status Icon
│           │   ├── Step Number & Type
│           │   ├── Title
│           │   └── Generate Code Button
│           └── Expanded Content
│               ├── Description
│               ├── Target Files
│               ├── Dependencies
│               └── Code Preview (if generated)
│
├── ChatInterface (Center - Bottom)
│   ├── Message List
│   ├── Message Input
│   └── Send Button
│
├── CodePreview (Right Sidebar)
│   ├── Header
│   │   ├── File Path
│   │   ├── Language Badge
│   │   ├── Copy Button
│   │   └── Download Button
│   ├── Diff Summary (if applicable)
│   │   ├── Files Changed
│   │   ├── Insertions
│   │   └── Deletions
│   ├── Code Display
│   │   └── Scrollable Pre/Code Block
│   └── Footer
│       ├── Line Count
│       └── Character Count
│
└── SettingsPanel (Modal)
    ├── API Key Configuration
    ├── Model Selection
    ├── Temperature Control
    └── Token Limit
```

## Type System

### Core Types

```typescript
// Agent Types
interface AgentResponse<T> {
  agentType: AgentType;
  status: AgentStatus;
  content: T;
  metadata?: Record<string, any>;
  timestamp: Date;
  confidence?: number;
}

// Planning Types
interface Plan {
  id: string;
  title: string;
  description: string;
  steps: PlanStep[];
  analysis: AnalysisContent;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

interface PlanStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  type: StepType;
  targetFiles: string[];
  dependencies: string[];
  status: StepStatus;
  estimatedTime?: string;
  generatedCode?: string;
  diffPreview?: string;
  metadata?: Record<string, any>;
}

// Code Generation Types
interface CodeGenerationRequest {
  step: PlanStep;
  context: {
    projectType?: string;
    framework?: string;
    existingFiles?: string[];
  };
}

interface CodeGenerationResult {
  filePath: string;
  code: string;
  language: string;
  description: string;
  dependencies?: string[];
}

// File System Types
interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  size?: number;
  extension?: string;
  modified?: Date;
}
```

## State Management (Zustand)

### PlannerStore State

```typescript
interface PlannerState {
  // Plan State
  currentPlan: Plan | null;

  // Streaming State
  isStreaming: boolean;
  streamingPhase: StreamingResponse["type"] | null;
  streamingMessages: StreamingResponse[];

  // UI State
  selectedStepId: string | null;
  expandedSteps: Set<string>;

  // Actions
  setCurrentPlan: (plan: Plan | null) => void;
  updatePlanStep: (stepId: string, updates: Partial<PlanStep>) => void;
  startStreaming: () => void;
  addStreamingMessage: (message: StreamingResponse) => void;
  stopStreaming: () => void;
  selectStep: (stepId: string | null) => void;
  toggleStepExpanded: (stepId: string) => void;
  expandAllSteps: () => void;
  collapseAllSteps: () => void;
}
```

### Why Zustand?

- **Simple API**: Less boilerplate than Redux
- **No Provider needed**: Direct hook access
- **TypeScript-friendly**: Full type inference
- **Small bundle**: ~1KB gzipped
- **DevTools support**: Redux DevTools integration
- **Middleware support**: Persist, immer, etc.

## Service Architecture

### GeminiService

**Purpose**: Wrapper around Google Gemini AI API

**Methods**:

- `initialize()`: Setup API key and model
- `generateText(prompt)`: Simple text generation
- `generateTextStreaming(prompt, onChunk)`: Streaming responses
- `generateJSON<T>(prompt)`: Structured JSON output

**Configuration**:

- Model: `gemini-flash-lite-latest`
- Temperature: 0.7
- MaxTokens: 8192
- GenerationConfig: JSON response format

### CodeGenerator

**Purpose**: Generate code from plan steps using AI

**Methods**:

- `generateCodeForStep(request)`: Main entry point
- `buildCodeGenerationPrompt(step, context)`: Create detailed prompt
- `generateBasicCode(step)`: Fallback template generation
- `generateTemplateCode(step, filePath)`: File-specific templates
- `generateDiff(original, modified)`: Compare code versions

**Prompt Strategy**:

1. Include step details (title, description, type)
2. Add project context (framework, existing files)
3. Reference previous steps for continuity
4. Specify output format (JSON with files array)
5. Include code style guidelines

### FileSystemService

**Purpose**: Handle file operations (currently mocked)

**Methods**:

- `readFile(path)`: Read file content
- `writeFile(path, content)`: Write/update file
- `readDirectory(path)`: List directory contents
- `fileExists(path)`: Check file existence
- `createDirectory(path)`: Create directory
- `deleteFile(path)`: Delete file
- `getFileTree()`: Get entire project tree
- `searchFiles(query)`: Search file contents

**Future Implementation**:

- Option A: File System Access API (browser, limited support)
- Option B: Backend API (more flexible, requires server)
- Option C: VS Code Extension API (if running in VS Code)

## AI Agent System

### Four-Phase Pipeline

#### 1. Analysis Agent

**Input**: User request, optional context
**Output**:

```typescript
{
  summary: string;
  iterations: ThinkingIteration[];
  finalThought: string;
  contextGathered: string[];
  confidence: number;
}
```

**Purpose**: Understand what user wants to build

#### 2. Observation Agent

**Input**: Analysis result, code context
**Output**:

```typescript
{
  observations: ObservationInsight[];
  iterations: ThinkingIteration[];
  finalThought: string;
  contextGathered: string[];
  confidence: number;
}
```

**Purpose**: Identify patterns, constraints, requirements

#### 3. Approach Agent

**Input**: Observations, available patterns
**Output**:

```typescript
{
  strategy: ApproachStrategy;
  supportingPatterns: string[];
  riskAssessment: string[];
  iterations: ThinkingIteration[];
  finalThought: string;
  confidence: number;
}
```

**Purpose**: Select best implementation approach

#### 4. Planning Agent

**Input**: Strategy, observations, analysis
**Output**:

```typescript
{
  steps: PlanStep[];
  dependencies: StepDependency[];
  estimatedComplexity: "low" | "medium" | "high";
  iterations: ThinkingIteration[];
  finalThought: string;
  confidence: number;
}
```

**Purpose**: Generate detailed step-by-step plan

### Agent Communication

Agents communicate through **typed responses**:

- Each agent returns a structured `AgentResponse<T>`
- Output of one agent becomes input to next
- Confidence scores propagate through pipeline
- Thinking iterations captured for transparency

### Streaming Updates

Real-time updates via:

```typescript
interface StreamingResponse {
  type: "thinking" | "observation" | "approach" | "plan" | "code";
  content: string;
  isComplete: boolean;
  progress?: number;
  metadata?: Record<string, any>;
}
```

## Styling System

### Tailwind CSS v4 Configuration

**Key Changes from v3**:

- PostCSS plugin uses object syntax
- `darkMode: "class"` (not `["class"]`)
- HSL color system for better dark mode
- Custom CSS variables for theming

**Color System**:

```css
--background: hsl(0 0% 100%);
--foreground: hsl(222.2 84% 4.9%);
--primary: hsl(221.2 83.2% 53.3%);
--muted: hsl(210 40% 96.1%);
--border: hsl(214.3 31.8% 91.4%);
```

**Dark Mode**:

```css
.dark {
  --background: hsl(222.2 84% 4.9%);
  --foreground: hsl(210 40% 98%);
  /* ... */
}
```

### Custom Animations

```css
@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slide-in {
  from {
    transform: translateY(10px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes accordion-down {
  from {
    height: 0;
  }
  to {
    height: var(--radix-accordion-content-height);
  }
}
```

## Performance Considerations

### Code Splitting

- Next.js automatic code splitting per page
- Dynamic imports for heavy components
- Lazy loading for file tree (virtualization candidate)

### Memoization

- Use `React.memo()` for step cards
- `useMemo()` for expensive computations
- `useCallback()` for event handlers

### Streaming

- Real-time agent updates reduce perceived latency
- Chunked responses for better UX
- Progress indicators during generation

### Bundle Size

- Gemini AI: client-side SDK (~100KB)
- Tailwind: purged to only used classes
- Zustand: minimal overhead (~1KB)
- lucide-react: tree-shakeable icons

## Security Considerations

### API Key Management

- **Current**: Client-side API key (development only)
- **Production**:
  - Store in environment variables
  - Use backend proxy for API calls
  - Rate limiting per user
  - Key rotation policy

### Code Generation Safety

- Sanitize generated code before display
- Validate JSON responses from AI
- Prevent XSS in code preview
- Sandbox execution (future)

### File System Access

- Require explicit user permission
- Validate file paths (prevent traversal)
- Limit file size for operations
- Whitelist allowed file extensions

## Testing Strategy

### Unit Tests

- Services: CodeGenerator, FileSystem
- Utilities: formatFileSize, getLanguageFromPath
- Hooks: usePlannerStore actions

### Integration Tests

- Agent pipeline end-to-end
- Code generation with mocked Gemini
- File tree rendering and interaction

### E2E Tests

- Full plan generation workflow
- Code generation and preview
- File selection and preview

## Future Enhancements

### Performance

- Virtual scrolling for large file trees
- Debounced search in file system
- Cached AI responses for similar requests
- Background code generation

### Features

- Real-time collaboration (WebSocket)
- Version control integration (Git)
- Code review workflow
- Plugin system for custom agents

### Infrastructure

- Backend API for file operations
- Database for plan persistence
- User authentication
- Analytics and monitoring

---

**Version**: 0.1.0-alpha
**Last Updated**: [Current Session]
**Status**: Active Development
