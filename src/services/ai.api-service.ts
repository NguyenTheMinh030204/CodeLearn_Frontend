import { env } from '@/config/env';
import { apiRequest, HttpError, tokenStorage } from '@/shared/api/http-client';
import type { AiConversation, AiMessage, AiMode } from '@/shared/types/ai-badge.types';
import type { SendAiMessagePayload } from '@/mocks/services/ai.mock-service';

export interface AiStreamCallbacks {
  onChunk: (delta: string) => void;
  signal?: AbortSignal;
}

export interface AiQuota {
  usedLastHour: number;
  limitPerHour: number;
  remainingLastHour: number;
}

interface BackendAiConversationDto {
  id: string;
  mode: AiMode;
  title: string;
  courseId: string | null;
  lessonId: string | null;
  problemId: string | null;
  languageId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface BackendAiMessageDto {
  id: string;
  conversationId: string;
  role: 'User' | 'Assistant' | 'System';
  mode?: AiMode | null;
  content: string;
  codeSnapshot: string | null;
  submissionId: string | null;
  createdAt: string;
}

interface BackendSendAiMessageResponse {
  conversation: BackendAiConversationDto;
  userMessage: BackendAiMessageDto;
  assistantMessage: BackendAiMessageDto;
  remainingHourlyQuota: number;
}

function mapConversation(dto: BackendAiConversationDto, userId: string): AiConversation {
  return {
    id: dto.id,
    userId,
    mode: dto.mode,
    title: dto.title,
    lessonId: dto.lessonId,
    problemId: dto.problemId,
    languageId: dto.languageId,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

function mapMessage(dto: BackendAiMessageDto): AiMessage {
  return {
    id: dto.id,
    conversationId: dto.conversationId,
    role: dto.role,
    content: dto.content,
    codeSnapshot: dto.codeSnapshot,
    submissionId: dto.submissionId,
    createdAt: dto.createdAt,
  };
}

export const aiApiService = {
  async getQuota(): Promise<AiQuota> {
    return apiRequest<AiQuota>('/v1/ai/quota', { auth: true });
  },

  async getConversations(userId: string): Promise<AiConversation[]> {
    const list = await apiRequest<BackendAiConversationDto[]>('/v1/ai/conversations', { auth: true });
    return list.map((item) => mapConversation(item, userId));
  },

  async getMessages(conversationId: string, _userId: string): Promise<AiMessage[]> {
    const list = await apiRequest<BackendAiMessageDto[]>(
      `/v1/ai/conversations/${conversationId}/messages`,
      { auth: true }
    );
    return list.map(mapMessage);
  },

  async sendMessage(
    payload: SendAiMessagePayload
  ): Promise<{
    conversation: AiConversation;
    userMessage: AiMessage;
    assistantMessage: AiMessage;
    remainingHourlyQuota?: number;
  }> {
    const res = await apiRequest<BackendSendAiMessageResponse>('/v1/ai/chat', {
      method: 'POST',
      auth: true,
      body: {
        conversationId: payload.conversationId ?? null,
        mode: payload.mode,
        content: payload.content,
        codeSnapshot: payload.codeSnapshot ?? null,
        courseId: payload.courseId ?? null,
        lessonId: payload.lessonId ?? null,
        problemId: payload.problemId ?? null,
        languageId: payload.languageId ?? null,
        submissionId: payload.submissionId ?? null,
      },
    });

    return {
      conversation: mapConversation(res.conversation, payload.userId),
      userMessage: mapMessage(res.userMessage),
      assistantMessage: mapMessage(res.assistantMessage),
      remainingHourlyQuota: res.remainingHourlyQuota,
    };
  },

  async sendMessageStream(
    payload: SendAiMessagePayload,
    callbacks: AiStreamCallbacks
  ): Promise<{
    conversation: AiConversation;
    userMessage: AiMessage;
    assistantMessage: AiMessage;
    remainingHourlyQuota?: number;
  } | null> {
    const token = tokenStorage.getAccessToken();
    const res = await fetch(`${env.apiBaseUrl}/v1/ai/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        conversationId: payload.conversationId ?? null,
        mode: payload.mode,
        content: payload.content,
        codeSnapshot: payload.codeSnapshot ?? null,
        courseId: payload.courseId ?? null,
        lessonId: payload.lessonId ?? null,
        problemId: payload.problemId ?? null,
        languageId: payload.languageId ?? null,
        submissionId: payload.submissionId ?? null,
      }),
      signal: callbacks.signal,
    });

    if (!res.ok) {
      let errPayload: { detail?: string; message?: string; title?: string; errorCode?: string } | null = null;
      try {
        errPayload = (await res.json()) as {
          detail?: string;
          message?: string;
          title?: string;
          errorCode?: string;
        };
      } catch {
        errPayload = null;
      }
      throw new HttpError(
        errPayload?.detail || errPayload?.message || errPayload?.title || `Yêu cầu thất bại (HTTP ${res.status}).`,
        res.status,
        errPayload?.errorCode
      );
    }

    if (!res.body) {
      throw new Error('Trình duyệt không hỗ trợ đọc luồng phản hồi.');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let completed: BackendSendAiMessageResponse | null = null;

    const processEventBlock = (block: string) => {
      const lines = block.split(/\r?\n/);
      let eventType = 'message';
      const dataLines: string[] = [];

      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventType = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      }

      if (dataLines.length === 0) return;
      const rawData = dataLines.join('\n');

      if (eventType === 'chunk') {
        const parsed = JSON.parse(rawData) as { delta?: string };
        if (parsed.delta) {
          callbacks.onChunk(parsed.delta);
        }
      } else if (eventType === 'done') {
        completed = JSON.parse(rawData) as BackendSendAiMessageResponse;
      } else if (eventType === 'error') {
        const parsed = JSON.parse(rawData) as { message?: string };
        throw new Error(parsed.message || 'Đã xảy ra lỗi khi nhận phản hồi AI.');
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() ?? '';
        for (const block of blocks) {
          if (block.trim()) {
            processEventBlock(block);
          }
        }
      }

      if (buffer.trim()) {
        processEventBlock(buffer);
      }
    } finally {
      reader.releaseLock();
    }

    if (!completed) return null;
    const doneRes = completed as BackendSendAiMessageResponse;

    return {
      conversation: mapConversation(doneRes.conversation, payload.userId),
      userMessage: mapMessage(doneRes.userMessage),
      assistantMessage: mapMessage(doneRes.assistantMessage),
      remainingHourlyQuota: doneRes.remainingHourlyQuota,
    };
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await apiRequest<void>(`/v1/ai/conversations/${conversationId}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
