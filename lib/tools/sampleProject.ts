// lib/tools/sampleProject.ts

import { CodebaseAnalysis, FileContent } from "../types";

export interface ProjectKnowledgeBase {
  id: string;
  name: string;
  description: string;
  techStack: string[];
  designPrinciples: string[];
  analysis: CodebaseAnalysis;
  files: FileContent[];
  keyFlows: Array<{ name: string; description: string; files: string[] }>;
  bestPractices: string[];
}

const sampleFiles: FileContent[] = [
  {
    path: "src/components/TaskFilter.tsx",
    content: `import React from 'react';
import type { TaskFilterOption } from '../types';

type TaskFilterProps = {
  value: TaskFilterOption;
  onChange: (value: TaskFilterOption) => void;
};

export const TaskFilter: React.FC<TaskFilterProps> = ({ value, onChange }) => {
  return (
    <div className="flex gap-2">
      {(['all', 'active', 'completed'] as TaskFilterOption[]).map((option) => (
        <button
          key={option}
          onClick={() => onChange(option)}
          className={\`px-3 py-1 rounded-md border \${value === option ? 'bg-blue-500 text-white' : 'bg-white text-gray-700'}\`}
        >
          {option.charAt(0).toUpperCase() + option.slice(1)}
        </button>
      ))}
    </div>
  );
};`,
    language: "TypeScript",
    imports: ["react"],
    exports: ["TaskFilter"],
    keywords: ["filter", "controls", "planning-ui"],
    functions: [
      {
        name: "TaskFilter",
        lineStart: 9,
        lineEnd: 24,
        parameters: ["value", "onChange"],
        isAsync: false,
        isExported: true,
      },
    ],
  },
  {
    path: "src/components/TaskList.tsx",
    content: `import React from 'react';
import type { Task } from '../types';

interface TaskListProps {
  tasks: Task[];
  onToggle: (id: string) => void;
}

export const TaskList: React.FC<TaskListProps> = ({ tasks, onToggle }) => {
  if (!tasks.length) {
    return <p className="text-sm text-gray-500">No tasks to show.</p>;
  }

  return (
    <ul className="space-y-2">
      {tasks.map((task) => (
        <li
          key={task.id}
          className={\`rounded-md border px-3 py-2 transition-colors \${task.completed ? 'bg-green-50 text-gray-600' : 'bg-white'}\`}
        >
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => onToggle(task.id)}
            />
            <span className={task.completed ? 'line-through' : ''}>{task.title}</span>
          </label>
        </li>
      ))}
    </ul>
  );
};`,
    language: "TypeScript",
    imports: ["react"],
    exports: ["TaskList"],
    keywords: ["tasks", "list", "state-display"],
    functions: [
      {
        name: "TaskList",
        lineStart: 9,
        lineEnd: 38,
        parameters: ["tasks", "onToggle"],
        isAsync: false,
        isExported: true,
      },
    ],
  },
  {
    path: "src/context/TaskContext.tsx",
    content: `import React, { createContext, useContext, useState } from 'react';
import type { Task, TaskFilterOption } from '../types';

interface TaskContextValue {
  tasks: Task[];
  filter: TaskFilterOption;
  setFilter: (filter: TaskFilterOption) => void;
  toggleTask: (id: string) => void;
}

const TaskContext = createContext<TaskContextValue | undefined>(undefined);

export const TaskProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [filter, setFilter] = useState<TaskFilterOption>('all');
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', title: 'Design planning interface', completed: false },
    { id: '2', title: 'Implement agent orchestrator', completed: false },
    { id: '3', title: 'Write documentation', completed: false },
  ]);

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  return (
    <TaskContext.Provider value={{ tasks, filter, setFilter, toggleTask }}>
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return context;
};`,
    language: "TypeScript",
    imports: ["react"],
    exports: ["TaskProvider", "useTasks"],
    keywords: ["state-management", "context", "tasks"],
    functions: [
      {
        name: "TaskProvider",
        lineStart: 14,
        lineEnd: 41,
        parameters: ["children"],
        isAsync: false,
        isExported: true,
      },
      {
        name: "useTasks",
        lineStart: 43,
        lineEnd: 50,
        parameters: [],
        isAsync: false,
        isExported: true,
      },
    ],
  },
];

const sampleAnalysis: CodebaseAnalysis = {
  projectPath: "/sample-projects/traycer-simplified",
  fileTree: [
    {
      name: "src",
      path: "src",
      type: "directory",
      children: [
        {
          name: "components",
          path: "src/components",
          type: "directory",
          children: [
            {
              name: "TaskFilter.tsx",
              path: "src/components/TaskFilter.tsx",
              type: "file",
              extension: ".tsx",
            },
            {
              name: "TaskList.tsx",
              path: "src/components/TaskList.tsx",
              type: "file",
              extension: ".tsx",
            },
          ],
        },
        {
          name: "context",
          path: "src/context",
          type: "directory",
          children: [
            {
              name: "TaskContext.tsx",
              path: "src/context/TaskContext.tsx",
              type: "file",
              extension: ".tsx",
            },
          ],
        },
        {
          name: "types.ts",
          path: "src/types.ts",
          type: "file",
          extension: ".ts",
        },
        {
          name: "App.tsx",
          path: "src/App.tsx",
          type: "file",
          extension: ".tsx",
        },
      ],
    },
    {
      name: "package.json",
      path: "package.json",
      type: "file",
      extension: ".json",
    },
    {
      name: "tsconfig.json",
      path: "tsconfig.json",
      type: "file",
      extension: ".json",
    },
  ],
  dependencies: [
    { name: "react", version: "18.2.0", type: "production" },
    { name: "zustand", version: "4.4.0", type: "production" },
    { name: "react-router-dom", version: "6.21.0", type: "production" },
    { name: "typescript", version: "5.5.0", type: "development" },
    { name: "tailwindcss", version: "3.4.0", type: "development" },
  ],
  statistics: {
    totalFiles: 12,
    totalLines: 640,
    totalSize: 184_320,
    filesByType: {
      ".tsx": 6,
      ".ts": 3,
      ".json": 2,
      ".css": 1,
    },
  },
  languages: [
    { language: "TypeScript", percentage: 82, files: 9, lines: 520 },
    { language: "CSS", percentage: 10, files: 1, lines: 64 },
    { language: "JSON", percentage: 8, files: 2, lines: 56 },
  ],
};

export const sampleKnowledgeBase: ProjectKnowledgeBase = {
  id: "traycer-sample",
  name: "Traycer Simplified Reference",
  description:
    "A small React application demonstrating task planning concepts, used as a knowledge base for the Traycer Modern demo.",
  techStack: ["React", "TypeScript", "Tailwind CSS", "Zustand"],
  designPrinciples: [
    "Guide planning with transparent agent reasoning.",
    "Favor composable components for orchestrator UI.",
    "Provide real-time feedback with accessible interactions.",
  ],
  analysis: sampleAnalysis,
  files: sampleFiles,
  keyFlows: [
    {
      name: "Task Planning Flow",
      description:
        "Users filter tasks, view pending work, toggle completion, and see state updates via context.",
      files: [
        "src/context/TaskContext.tsx",
        "src/components/TaskFilter.tsx",
        "src/components/TaskList.tsx",
      ],
    },
    {
      name: "State Management",
      description:
        "Context provider holds tasks and filter state with convenience hooks for child components.",
      files: ["src/context/TaskContext.tsx"],
    },
  ],
  bestPractices: [
    "Use context providers to share state across planning steps.",
    "Expose composable hooks (e.g., useTasks) for consuming context.",
    "Keep UI components focused on presentation and delegate logic to context/controllers.",
    "Support optimistic UI updates for quick feedback when toggling plan status.",
  ],
};

export const projectKnowledgeBases: ProjectKnowledgeBase[] = [
  sampleKnowledgeBase,
];

export function getKnowledgeBase(id = "traycer-sample"): ProjectKnowledgeBase {
  return (
    projectKnowledgeBases.find((base) => base.id === id) ?? sampleKnowledgeBase
  );
}
