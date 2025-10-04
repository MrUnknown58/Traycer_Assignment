// lib/store/usePlannerStore.ts

import { create } from "zustand";
import type { Plan, PlanStep, StreamingResponse } from "../types";

interface PlannerState {
  // Current plan
  currentPlan: Plan | null;

  // Streaming state
  isStreaming: boolean;
  streamingPhase: StreamingResponse["type"] | null;
  streamingMessages: StreamingResponse[];

  // UI state
  selectedStepId: string | null;
  expandedSteps: Set<string>;

  // Actions
  setCurrentPlan: (plan: Plan | null) => void;
  updatePlanStep: (stepId: string, updates: Partial<PlanStep>) => void;

  // Streaming actions
  startStreaming: () => void;
  addStreamingMessage: (message: StreamingResponse) => void;
  stopStreaming: () => void;
  clearStreamingMessages: () => void;

  // UI actions
  selectStep: (stepId: string | null) => void;
  toggleStepExpanded: (stepId: string) => void;
  expandAllSteps: () => void;
  collapseAllSteps: () => void;
}

export const usePlannerStore = create<PlannerState>((set, get) => ({
  // Initial state
  currentPlan: null,
  isStreaming: false,
  streamingPhase: null,
  streamingMessages: [],
  selectedStepId: null,
  expandedSteps: new Set(),

  // Plan actions
  setCurrentPlan: (plan) =>
    set({
      currentPlan: plan,
      selectedStepId: null,
      expandedSteps: new Set(),
    }),

  updatePlanStep: (stepId, updates) =>
    set((state) => {
      if (!state.currentPlan) return state;

      return {
        currentPlan: {
          ...state.currentPlan,
          steps: state.currentPlan.steps.map((step) =>
            step.id === stepId ? { ...step, ...updates } : step
          ),
          updatedAt: new Date(),
        },
      };
    }),

  // Streaming actions
  startStreaming: () =>
    set({
      isStreaming: true,
      streamingMessages: [],
    }),

  addStreamingMessage: (message) =>
    set((state) => ({
      streamingPhase: message.type,
      streamingMessages: [...state.streamingMessages, message],
    })),

  stopStreaming: () =>
    set({
      isStreaming: false,
      streamingPhase: null,
    }),

  clearStreamingMessages: () =>
    set({
      streamingMessages: [],
      streamingPhase: null,
    }),

  // UI actions
  selectStep: (stepId) =>
    set({
      selectedStepId: stepId,
    }),

  toggleStepExpanded: (stepId) =>
    set((state) => {
      const expanded = new Set(state.expandedSteps);
      if (expanded.has(stepId)) {
        expanded.delete(stepId);
        console.log(`Collapsed step: ${stepId}`, Array.from(expanded));
      } else {
        expanded.add(stepId);
        console.log(`Expanded step: ${stepId}`, Array.from(expanded));
      }
      return { expandedSteps: expanded };
    }),

  expandAllSteps: () =>
    set((state) => {
      if (!state.currentPlan) return state;
      return {
        expandedSteps: new Set(state.currentPlan.steps.map((step) => step.id)),
      };
    }),

  collapseAllSteps: () =>
    set({
      expandedSteps: new Set(),
    }),
}));
