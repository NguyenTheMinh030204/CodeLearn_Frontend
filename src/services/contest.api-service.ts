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
  requireProctoring?: boolean;
  maxViolations?: number;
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
  requireProctoring?: boolean;
  maxViolations?: number;
}

export type ContestViolationType = 'ExitFullscreen' | 'TabSwitch' | 'WindowBlur';

export interface ContestProctoringStatus {
  requireProctoring: boolean;
  maxViolations: number;
  violationCount: number;
  isLocked: boolean;
  lockReason?: string | null;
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

export interface AdminContestViolationLog {
  id: string;
  violationType: ContestViolationType | string;
  details?: string | null;
  createdAt: string;
}

export interface AdminContestProctoringParticipant {
  userId: string;
  fullName: string;
  email: string;
  violationCount: number;
  isLocked: boolean;
  lockedAt?: string | null;
  lockReason?: string | null;
  lastViolationType?: string | null;
  lastViolationAt?: string | null;
}

export interface AdminContestProctoring {
  contestId: string;
  requireProctoring: boolean;
  maxViolations: number;
  totalParticipants: number;
  totalViolations: number;
  warnedParticipants: number;
  lockedParticipants: number;
  participants: AdminContestProctoringParticipant[];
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

  async getProctoringStatus(contestId: string): Promise<ContestProctoringStatus> {
    return apiRequest<ContestProctoringStatus>(
      `/v1/contests/${encodeURIComponent(contestId)}/proctoring-status`
    );
  },

  async reportViolation(
    contestId: string,
    violationType: ContestViolationType,
    details?: string
  ): Promise<ContestProctoringStatus> {
    return apiRequest<ContestProctoringStatus>(
      `/v1/contests/${encodeURIComponent(contestId)}/violations`,
      {
        method: 'POST',
        body: { violationType, details: details ?? null },
      }
    );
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

  async getAdminProctoring(contestId: string): Promise<AdminContestProctoring> {
    return apiRequest<AdminContestProctoring>(
      `/v1/admin/contests/${encodeURIComponent(contestId)}/proctoring`
    );
  },

  async getAdminParticipantViolations(
    contestId: string,
    userId: string
  ): Promise<AdminContestViolationLog[]> {
    return apiRequest<AdminContestViolationLog[]>(
      `/v1/admin/contests/${encodeURIComponent(contestId)}/participants/${encodeURIComponent(userId)}/violations`
    );
  },

  async unlockParticipant(
    contestId: string,
    userId: string,
    resetViolationCount = true
  ): Promise<void> {
    await apiRequest<void>(
      `/v1/admin/contests/${encodeURIComponent(contestId)}/participants/${encodeURIComponent(userId)}/unlock`,
      { method: 'POST', body: { resetViolationCount } }
    );
  },

  async lockParticipant(contestId: string, userId: string, reason?: string): Promise<void> {
    await apiRequest<void>(
      `/v1/admin/contests/${encodeURIComponent(contestId)}/participants/${encodeURIComponent(userId)}/lock`,
      { method: 'POST', body: { reason: reason ?? null } }
    );
  },
};
