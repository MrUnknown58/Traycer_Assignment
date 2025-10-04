// lib/types/ui.types.ts

export interface Message {
  id: string;
  type: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  agentType?: string;
  isStreaming?: boolean;
  progress?: number;
  blocks?: ContentBlock[];
}

export interface ContentBlock {
  id: string;
  type: 'thinking' | 'observation' | 'approach' | 'plan' | 'code';
  title: string;
  content: string;
  isCollapsible: boolean;
  isExpanded: boolean;
  items?: string[];
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

export interface ModalState {
  isOpen: boolean;
  title: string;
  content: React.ReactNode;
  onClose: () => void;
  onConfirm?: () => void;
}
