// lib/agents/BaseAgent.ts

import { AgentType, AgentStatus, AgentResponse, StreamingResponse } from '../types';

export abstract class BaseAgent<T = any> {
  protected abstract agentType: AgentType;
  protected status: AgentStatus = 'idle';

  abstract execute(
    context: Record<string, any>,
    apiKey: string,
    onStream?: (response: StreamingResponse) => void
  ): Promise<AgentResponse<T>>;

  protected async streamResponse(
    type: StreamingResponse['type'],
    content: string,
    isComplete: boolean,
    onStream?: (response: StreamingResponse) => void,
    metadata?: Record<string, any>
  ): Promise<void> {
    if (onStream) {
      onStream({
        type,
        content,
        isComplete,
        metadata,
      });
    }
  }

  protected createResponse<T>(
    content: T,
    status: AgentStatus = 'completed',
    metadata?: Record<string, any>
  ): AgentResponse<T> {
    return {
      agentType: this.agentType,
      status,
      content,
      metadata,
      timestamp: new Date(),
    };
  }

  protected updateStatus(status: AgentStatus): void {
    this.status = status;
  }

  getStatus(): AgentStatus {
    return this.status;
  }
}
