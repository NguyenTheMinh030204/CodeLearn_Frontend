import * as signalR from '@microsoft/signalr';
import { env } from '@/config/env';
import { apiRequest, tokenStorage } from '@/shared/api/http-client';
import type { ProblemDifficulty } from '@/shared/types/judge.types';

export type ContestStatus = 'Upcoming' | 'Running' | 'Ended';

export interface ContestProblemItem {
  problemId: string;
  label: string;
  orderIndex: number;
  points: number;
  problemCode: string;
  problemTitle: string;
  difficulty: ProblemDifficulty;
  myStatus: 'Untouched' | 'Attempted' | 'Accepted';
  myWrongAttempts: number;
  myAcMinutes: number | null;
}

export interface ContestSummary {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  startAt: string;
  endAt: string;
  penaltyMinutes: number;
  isPublished: boolean;
  status: ContestStatus;
  problemCount: number;
  participantCount: number;
  isRegistered: boolean;
  createdAt: string;
  updatedAt: string;
  problems: ContestProblemItem[];
}

export interface ContestStandingProblemCell {
  problemId: string;
  label: string;
  isAccepted: boolean;
  acMinutes: number | null;
  wrongAttempts: number;
  penalty: number;
}

export interface ContestStandingRow {
  rank: number;
  userId: string;
  fullName: string;
  solvedCount: number;
  totalPenalty: number;
  isCurrentUser: boolean;
  problemCells: ContestStandingProblemCell[];
}

export interface ContestStandings {
  contestId: string;
  contestCode: string;
  contestTitle: string;
  status: ContestStatus;
  penaltyMinutes: number;
  startAt: string;
  endAt: string;
  problems: ContestProblemItem[];
  rows: ContestStandingRow[];
}

export interface UpsertContestPayload {
  title: string;
  description?: string | null;
  startAt: string;
  endAt: string;
  penaltyMinutes: number;
  isPublished: boolean;
  problems: Array<{ problemId: string; points: number }>;
}

export interface AdminContestParticipant {
  userId: string;
  fullName: string;
  email: string;
  registeredAt: string;
  solvedCount: number;
  totalProblems: number;
  totalPoints: number;
  totalPenalty: number;
  submissionCount: number;
  lastSubmittedAt: string | null;
}

function getJudgeHubUrl(): string {
  const origin = env.apiBaseUrl.replace(/\/api\/?$/, '');
  return `${origin}/hubs/judge`;
}

export function createContestStandingsHubConnection(): signalR.HubConnection {
  return new signalR.HubConnectionBuilder()
    .withUrl(getJudgeHubUrl(), {
      accessTokenFactory: () => tokenStorage.getAccessToken() ?? '',
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();
}

export const contestApiService = {
  async getContests(): Promise<ContestSummary[]> {
    return apiRequest<ContestSummary[]>('/v1/contests');
  },

  async getContestDetail(contestId: string): Promise<ContestSummary> {
    return apiRequest<ContestSummary>(`/v1/contests/${encodeURIComponent(contestId)}`);
  },

  async register(contestId: string): Promise<void> {
    await apiRequest<void>(`/v1/contests/${encodeURIComponent(contestId)}/register`, {
      method: 'POST',
    });
  },

  async getStandings(contestId: string): Promise<ContestStandings> {
    return apiRequest<ContestStandings>(`/v1/contests/${encodeURIComponent(contestId)}/standings`);
  },

  async getAdminContests(): Promise<ContestSummary[]> {
    return apiRequest<ContestSummary[]>('/v1/admin/contests');
  },

  async createContest(payload: UpsertContestPayload): Promise<ContestSummary> {
    return apiRequest<ContestSummary>('/v1/admin/contests', {
      method: 'POST',
      body: payload,
    });
  },

  async updateContest(id: string, payload: UpsertContestPayload): Promise<ContestSummary> {
    return apiRequest<ContestSummary>(`/v1/admin/contests/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteContest(id: string): Promise<void> {
    await apiRequest<void>(`/v1/admin/contests/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async getAdminParticipants(contestId: string, search?: string): Promise<AdminContestParticipant[]> {
    const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return apiRequest<AdminContestParticipant[]>(
      `/v1/admin/contests/${encodeURIComponent(contestId)}/participants${qs}`
    );
  },

  async removeAdminParticipant(contestId: string, userId: string): Promise<void> {
    await apiRequest<void>(
      `/v1/admin/contests/${encodeURIComponent(contestId)}/participants/${encodeURIComponent(userId)}`,
      { method: 'DELETE' }
    );
  },
};
