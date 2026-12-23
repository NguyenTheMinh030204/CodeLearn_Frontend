import * as signalR from '@microsoft/signalr';
import { env } from '@/config/env';
import { apiRequest, tokenStorage } from '@/shared/api/http-client';

export interface CommunityChatStatus {
  hasJoined: boolean;
  joinedAt?: string | null;
  lastReadAt?: string | null;
  isMuted: boolean;
  mutedUntil?: string | null;
  unreadCount: number;
}

export interface CommunityChatReplyPreview {
  id: string;
  senderId: string;
  senderName: string;
  contentPreview: string;
  hasImage: boolean;
  isRecalled: boolean;
  isRemovedByAdmin: boolean;
}

export interface CommunityChatReactionGroup {
  emoji: string;
  count: number;
  reactedByMe: boolean;
  userIds: string[];
}

export interface CommunityChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string | null;
  senderRole: string;
  senderBadge?: string | null;
  senderNameColor?: string | null;
  content: string;
  imageUrl?: string | null;
  replyTo?: CommunityChatReplyPreview | null;
  reactions: CommunityChatReactionGroup[];
  createdAt: string;
  isRecalled: boolean;
  isRemovedByAdmin: boolean;
  removalReason?: string | null;
}

export interface AdminCommunityChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string | null;
  senderRole: string;
  content: string;
  imageUrl?: string | null;
  createdAt: string;
  isRecalled: boolean;
  isRemovedByAdmin: boolean;
  removalReason?: string | null;
  isSenderMuted: boolean;
  senderMutedUntil?: string | null;
}

export interface CommunityChatMemberItem {
  userId: string;
  fullName: string;
  avatarUrl?: string | null;
  role: string;
  chatBadge?: string | null;
  nameColor?: string | null;
  joinedAt: string;
  isMuted: boolean;
  mutedUntil?: string | null;
}

export interface PagedAdminChatMessagesResponse {
  items: AdminCommunityChatMessage[];
  totalCount: number;
  page: number;
  pageSize: number;
}

function getCommunityChatHubUrl(): string {
  const origin = env.apiBaseUrl.replace(/\/api\/?$/, '');
  return `${origin}/hubs/community-chat`;
}

export function createCommunityChatHubConnection(): signalR.HubConnection {
  return new signalR.HubConnectionBuilder()
    .withUrl(getCommunityChatHubUrl(), {
      accessTokenFactory: () => tokenStorage.getAccessToken() ?? '',
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();
}

export const communityChatApiService = {
  getStatus(): Promise<CommunityChatStatus> {
    return apiRequest<CommunityChatStatus>('/v1/community-chat/status', { auth: true });
  },

  join(): Promise<CommunityChatStatus> {
    return apiRequest<CommunityChatStatus>('/v1/community-chat/join', {
      method: 'POST',
      auth: true,
    });
  },

  markAsRead(): Promise<void> {
    return apiRequest<void>('/v1/community-chat/read', {
      method: 'POST',
      auth: true,
    });
  },

  getMessages(beforeId?: string, limit = 40): Promise<CommunityChatMessage[]> {
    const params = new URLSearchParams({ limit: String(limit) });
    if (beforeId) params.set('beforeId', beforeId);
    return apiRequest<CommunityChatMessage[]>(`/v1/community-chat/messages?${params.toString()}`, {
      auth: true,
    });
  },

  getMembers(): Promise<CommunityChatMemberItem[]> {
    return apiRequest<CommunityChatMemberItem[]>('/v1/community-chat/members', { auth: true });
  },

  uploadImage(file: File): Promise<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<{ imageUrl: string }>('/v1/community-chat/upload-image', {
      method: 'POST',
      auth: true,
      body: formData,
    });
  },

  sendMessage(payload: {
    content?: string;
    imageUrl?: string | null;
    replyToMessageId?: string | null;
  }): Promise<CommunityChatMessage> {
    return apiRequest<CommunityChatMessage>('/v1/community-chat/messages', {
      method: 'POST',
      auth: true,
      body: payload,
    });
  },

  recallMessage(messageId: string): Promise<CommunityChatMessage> {
    return apiRequest<CommunityChatMessage>(`/v1/community-chat/messages/${messageId}/recall`, {
      method: 'POST',
      auth: true,
    });
  },

  toggleReaction(messageId: string, emoji: string): Promise<CommunityChatMessage> {
    return apiRequest<CommunityChatMessage>(`/v1/community-chat/messages/${messageId}/reactions`, {
      method: 'POST',
      auth: true,
      body: { emoji },
    });
  },

  adminGetMessages(params?: {
    search?: string;
    includeModerated?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<PagedAdminChatMessagesResponse> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (typeof params?.includeModerated === 'boolean') {
      query.set('includeModerated', String(params.includeModerated));
    }
    query.set('page', String(params?.page ?? 1));
    query.set('pageSize', String(params?.pageSize ?? 20));
    return apiRequest<PagedAdminChatMessagesResponse>(
      `/v1/admin/community-chat/messages?${query.toString()}`,
      { auth: true }
    );
  },

  adminRemoveMessage(messageId: string, reason?: string): Promise<CommunityChatMessage> {
    return apiRequest<CommunityChatMessage>(
      `/v1/admin/community-chat/messages/${messageId}/remove`,
      {
        method: 'POST',
        auth: true,
        body: { reason: reason?.trim() || null },
      }
    );
  },

  adminSetMute(userId: string, muteMinutes: number): Promise<CommunityChatStatus> {
    return apiRequest<CommunityChatStatus>(
      `/v1/admin/community-chat/members/${userId}/mute`,
      {
        method: 'POST',
        auth: true,
        body: { muteMinutes },
      }
    );
  },

  adminGetMembers(search?: string): Promise<CommunityChatMemberItem[]> {
    const query = new URLSearchParams();
    if (search?.trim()) query.set('search', search.trim());
    const qs = query.toString();
    return apiRequest<CommunityChatMemberItem[]>(
      `/v1/admin/community-chat/members${qs ? `?${qs}` : ''}`,
      { auth: true }
    );
  },

  adminUpdateMemberAppearance(
    userId: string,
    payload: { chatBadge?: string | null; nameColor?: string | null }
  ): Promise<CommunityChatMemberItem> {
    return apiRequest<CommunityChatMemberItem>(
      `/v1/admin/community-chat/members/${userId}/appearance`,
      {
        method: 'PUT',
        auth: true,
        body: payload,
      }
    );
  },
};
