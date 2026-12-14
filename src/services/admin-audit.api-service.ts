import { apiRequest } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/common.types';

export interface AuditLogItem {
  id: string;
  actorUserId: string | null;
  actorFullName: string | null;
  actorRole: string | null;
  action: string;
  entityName: string | null;
  entityId: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface AuditLogFilterParams {
  page?: number;
  pageSize?: number;
  search?: string;
  action?: string;
  actorRole?: string;
  entityName?: string;
  fromDate?: string;
  toDate?: string;
}

export const adminAuditApiService = {
  async getLogs(params: AuditLogFilterParams = {}): Promise<PaginatedResult<AuditLogItem>> {
    const searchParams = new URLSearchParams();
    searchParams.set('page', String(params.page ?? 1));
    searchParams.set('pageSize', String(params.pageSize ?? 20));
    if (params.search?.trim()) searchParams.set('search', params.search.trim());
    if (params.action?.trim()) searchParams.set('action', params.action.trim());
    if (params.actorRole?.trim()) searchParams.set('actorRole', params.actorRole.trim());
    if (params.entityName?.trim()) searchParams.set('entityName', params.entityName.trim());
    if (params.fromDate) searchParams.set('fromDate', params.fromDate);
    if (params.toDate) searchParams.set('toDate', params.toDate);

    return apiRequest<PaginatedResult<AuditLogItem>>(
      `/v1/admin/audit-logs?${searchParams.toString()}`
    );
  },
};
