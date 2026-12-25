import { apiRequest } from '@/shared/api/http-client';
import type { AiConversation, AiMessage, AiMode } from '@/shared/types/ai-badge.types';
import type { SendAiMessagePayload } from '@/mocks/services/ai.mock-service';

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

  async deleteConversation(conversationId: string): Promise<void> {
    await apiRequest<void>(`/v1/ai/conversations/${conversationId}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
