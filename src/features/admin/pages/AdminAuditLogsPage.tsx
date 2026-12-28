import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, Database, Download, ShieldCheck, User, X } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { exportToCsv } from '@/shared/utils/csv';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { adminAuditApiService, type AuditLogItem } from '@/services/admin-audit.api-service';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Input } from '@/shared/components/ui/Input';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { formatDateTime } from '@/shared/utils/format';

const PAGE_SIZE = 20;

const ROLE_OPTIONS = [
  { value: 'Admin', label: 'Quản trị viên' },
  { value: 'Client', label: 'Học viên' },
  { value: 'Guest', label: 'Khách' },
];

const ACTION_OPTIONS = [
  { value: 'AUTH_LOGIN_CREATE', label: 'Đăng nhập' },
  { value: 'AUTH_REGISTER_CREATE', label: 'Đăng ký tài khoản' },
  { value: 'AUTH_VERIFY_EMAIL_CREATE', label: 'Xác thực email' },
  { value: 'AUTH_RESEND_OTP_CREATE', label: 'Gửi lại mã OTP' },
  { value: 'AUTH_FORGOT_PASSWORD_CREATE', label: 'Yêu cầu đặt lại mật khẩu' },
  { value: 'AUTH_VERIFY_RESET_OTP_CREATE', label: 'Xác thực OTP đặt lại mật khẩu' },
  { value: 'AUTH_RESET_PASSWORD_CREATE', label: 'Đặt lại mật khẩu' },
  { value: 'AUTH_REFRESH_CREATE', label: 'Làm mới phiên đăng nhập' },
  { value: 'AUTH_LOGOUT_CREATE', label: 'Đăng xuất' },
  { value: 'PROFILE_UPDATE', label: 'Cập nhật hồ sơ' },
  { value: 'PROFILE_CHANGE_PASSWORD_CREATE', label: 'Đổi mật khẩu' },
  { value: 'PROFILE_AVATAR_CREATE', label: 'Cập nhật ảnh đại diện' },
  { value: 'ADMIN_USERS_LOCK_PATCH', label: 'Khóa / mở khóa tài khoản' },
  { value: 'USER_UPDATE', label: 'Cập nhật người dùng' },
  { value: 'CATEGORY_CREATE', label: 'Tạo danh mục' },
  { value: 'CATEGORY_UPDATE', label: 'Cập nhật danh mục' },
  { value: 'CATEGORY_DELETE', label: 'Xóa danh mục' },
  { value: 'COURSE_CREATE', label: 'Tạo khóa học' },
  { value: 'COURSE_UPDATE', label: 'Cập nhật khóa học' },
  { value: 'COURSE_DELETE', label: 'Xóa khóa học' },
  { value: 'CHAPTER_CREATE', label: 'Tạo chương học' },
  { value: 'CHAPTER_UPDATE', label: 'Cập nhật chương học' },
  { value: 'CHAPTER_DELETE', label: 'Xóa chương học' },
  { value: 'LESSON_CREATE', label: 'Tạo bài học' },
  { value: 'LESSON_UPDATE', label: 'Cập nhật bài học' },
  { value: 'LESSON_DELETE', label: 'Xóa bài học' },
  { value: 'LEARNINGRESOURCE_CREATE', label: 'Thêm tài nguyên học tập' },
  { value: 'LEARNINGRESOURCE_UPDATE', label: 'Cập nhật tài nguyên học tập' },
  { value: 'LEARNINGRESOURCE_DELETE', label: 'Xóa tài nguyên học tập' },
  { value: 'ENROLLMENT_CREATE', label: 'Đăng ký khóa học' },
  { value: 'LESSONPROGRESS_CREATE', label: 'Bắt đầu bài học' },
  { value: 'LESSONPROGRESS_UPDATE', label: 'Cập nhật tiến độ bài học' },
  { value: 'BADGE_CREATE', label: 'Tạo huy hiệu' },
  { value: 'BADGE_UPDATE', label: 'Cập nhật huy hiệu' },
  { value: 'BADGE_DELETE', label: 'Xóa huy hiệu' },
  { value: 'USERBADGE_CREATE', label: 'Nhận huy hiệu' },
  { value: 'PROBLEM_CREATE', label: 'Tạo bài tập lập trình' },
  { value: 'PROBLEM_UPDATE', label: 'Cập nhật bài tập lập trình' },
  { value: 'PROBLEM_DELETE', label: 'Xóa bài tập lập trình' },
  { value: 'TESTCASE_CREATE', label: 'Thêm bộ kiểm thử' },
  { value: 'TESTCASE_UPDATE', label: 'Cập nhật bộ kiểm thử' },
  { value: 'TESTCASE_DELETE', label: 'Xóa bộ kiểm thử' },
  { value: 'SUBMISSION_CREATE', label: 'Nộp bài lập trình' },
  { value: 'RATE_LIMIT_EXCEEDED', label: 'Vượt giới hạn tần suất' },
];

const ACTION_LABELS: Record<string, string> = Object.fromEntries(
  ACTION_OPTIONS.map((opt) => [opt.value, opt.label])
);

const IGNORED_ACTION_PREFIXES = new Set([
  'ADMIN',
  'CLIENT',
  'LEARNING',
  'IDENTITY',
  'JUDGE',
  'AI',
  'ANALYTICS',
  'API',
  'V1',
]);

const SINGULAR_TOKEN_MAP: Record<string, string> = {
  USERS: 'USER',
  CATEGORIES: 'CATEGORY',
  COURSES: 'COURSE',
  CHAPTERS: 'CHAPTER',
  LESSONS: 'LESSON',
  RESOURCES: 'LEARNINGRESOURCE',
  LEARNING_RESOURCES: 'LEARNINGRESOURCE',
  BADGES: 'BADGE',
  PROBLEMS: 'PROBLEM',
  SUBMISSIONS: 'SUBMISSION',
  TESTCASES: 'TESTCASE',
  TEST_CASES: 'TESTCASE',
};

const ACTION_VERBS: Record<string, string> = {
  CREATE: 'Tạo mới',
  UPDATE: 'Cập nhật',
  PATCH: 'Cập nhật',
  DELETE: 'Xóa',
  GET: 'Truy cập',
};

const ACTION_TOKENS: Record<string, string> = {
  AUTH: 'xác thực',
  PROFILE: 'hồ sơ',
  USER: 'người dùng',
  CATEGORY: 'danh mục',
  COURSE: 'khóa học',
  CHAPTER: 'chương học',
  LESSON: 'bài học',
  LEARNINGRESOURCE: 'tài nguyên học tập',
  BADGE: 'huy hiệu',
  USERBADGE: 'huy hiệu người dùng',
  PROBLEM: 'bài tập',
  TESTCASE: 'bộ kiểm thử',
  SUBMISSION: 'bài nộp',
  ENROLL: 'đăng ký khóa học',
  ENROLLMENT: 'đăng ký khóa học',
  LESSONPROGRESS: 'tiến độ bài học',
  COMPLETE: 'hoàn thành',
  LOCK: 'khóa tài khoản',
  AVATAR: 'ảnh đại diện',
  UPLOAD: 'tải lên',
  PROGRESS: 'tiến độ',
};

const ENTITY_LABELS: Record<string, string> = {
  User: 'Người dùng',
  Users: 'Người dùng',
  Course: 'Khóa học',
  Courses: 'Khóa học',
  Chapter: 'Chương học',
  Chapters: 'Chương học',
  Lesson: 'Bài học',
  Lessons: 'Bài học',
  Category: 'Danh mục',
  Categories: 'Danh mục',
  Badge: 'Huy hiệu',
  Badges: 'Huy hiệu',
  Problem: 'Bài tập',
  Problems: 'Bài tập',
  Submission: 'Bài nộp',
  Submissions: 'Bài nộp',
  Login: 'Phiên đăng nhập',
  Register: 'Đăng ký',
  Profile: 'Hồ sơ',
};

function normalizeActionKey(base: string): string {
  const parts = base
    .split('_')
    .filter((p) => p && !IGNORED_ACTION_PREFIXES.has(p))
    .map((p) => SINGULAR_TOKEN_MAP[p] ?? p);
  return parts.join('_');
}

function getActionLabel(action: string): string {
  const raw = action.trim().toUpperCase();
  const isError = raw.endsWith('_ERROR');
  const rawBase = isError ? raw.slice(0, -6) : raw;

  if (ACTION_LABELS[rawBase]) {
    return isError ? `${ACTION_LABELS[rawBase]} (Lỗi)` : ACTION_LABELS[rawBase];
  }

  const normalizedBase = normalizeActionKey(rawBase);
  if (ACTION_LABELS[normalizedBase]) {
    return isError ? `${ACTION_LABELS[normalizedBase]} (Lỗi)` : ACTION_LABELS[normalizedBase];
  }

  const parts = normalizedBase.split('_').filter(Boolean);
  if (parts.length === 0) return 'Thao tác hệ thống';

  const last = parts[parts.length - 1];
  const verb = ACTION_VERBS[last] ?? 'Thao tác';
  const subjectParts = (ACTION_VERBS[last] ? parts.slice(0, -1) : parts)
    .map((p) => ACTION_TOKENS[p] ?? '')
    .filter(Boolean);

  const uniqueSubjects = Array.from(new Set(subjectParts));
  const label = uniqueSubjects.length > 0 ? `${verb} ${uniqueSubjects.join(' - ')}` : `${verb} dữ liệu`;
  return isError ? `${label} (Lỗi)` : label;
}

function getEntityLabel(entityName: string | null): string {
  if (!entityName) return 'Hệ thống';
  return ENTITY_LABELS[entityName] ?? entityName;
}

function getActionTone(action: string): 'neutral' | 'success' | 'warning' | 'error' | 'info' {
  if (action.includes('DELETE') || action.includes('LOCK') || action.includes('ERROR')) {
    return 'error';
  }
  if (action.includes('RATE_LIMIT')) {
    return 'warning';
  }
  if (action.includes('CREATE') || action.includes('REGISTER')) {
    return 'success';
  }
  if (action.includes('UPDATE') || action.includes('PATCH')) {
    return 'info';
  }
  return 'neutral';
}

function getRoleBadge(role: string | null, hasUser: boolean): { label: string; tone: 'purple' | 'info' | 'neutral' } {
  if (!hasUser && !role) return { label: 'Khách', tone: 'neutral' };
  if (role?.toLowerCase() === 'admin') return { label: 'Quản trị viên', tone: 'purple' };
  if (role?.toLowerCase() === 'client') return { label: 'Học viên', tone: 'info' };
  return { label: role || 'Không rõ', tone: 'neutral' };
}

export function AdminAuditLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get('page'));
    return Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  });
  const [search, setSearch] = useState(() => searchParams.get('q') ?? '');
  const [actionFilter, setActionFilter] = useState(() => searchParams.get('action') ?? '');
  const [actionSearch, setActionSearch] = useState('');
  const [actionDropdownOpen, setActionDropdownOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState(() => searchParams.get('role') ?? '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const actionBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('q', search.trim());
    if (actionFilter) next.set('action', actionFilter);
    if (roleFilter) next.set('role', roleFilter);
    if (page > 1) next.set('page', String(page));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [search, actionFilter, roleFilter, page, searchParams, setSearchParams]);

  const filteredActionOptions = useMemo(() => {
    const keyword = actionSearch.trim().toLowerCase();
    if (!keyword) return ACTION_OPTIONS;
    return ACTION_OPTIONS.filter(
      (opt) =>
        opt.label.toLowerCase().includes(keyword) ||
        opt.value.toLowerCase().includes(keyword)
    );
  }, [actionSearch]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionBoxRef.current && !actionBoxRef.current.contains(event.target as Node)) {
        setActionDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminAuditApiService.getLogs({
        page,
        pageSize: PAGE_SIZE,
        search,
        action: actionFilter || undefined,
        actorRole: roleFilter || undefined,
      });
      setLogs(res.items);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải nhật ký kiểm toán từ máy chủ.');
    } finally {
      setLoading(false);
    }
  }, [page, search, actionFilter, roleFilter]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const columns: ColumnDef<AuditLogItem>[] = [
    {
      key: 'createdAt',
      header: 'Thời gian',
      width: '170px',
      render: (row) => (
        <span className="font-mono text-[12px] text-[#5A5A5C] whitespace-nowrap">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Tài khoản thực hiện',
      width: '200px',
      render: (row) => (
        <div className="flex items-center gap-1.5 font-medium text-[#0A0A0A] whitespace-nowrap">
          <User className="h-3.5 w-3.5 text-[#888888] shrink-0" />
          <span>{row.actorFullName || (row.actorUserId ? 'Không rõ' : 'Khách')}</span>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò',
      width: '140px',
      render: (row) => {
        const { label, tone } = getRoleBadge(row.actorRole, Boolean(row.actorUserId));
        return <Badge tone={tone}>{label}</Badge>;
      },
    },
    {
      key: 'action',
      header: 'Thao tác',
      width: '210px',
      render: (row) => (
        <Badge tone={getActionTone(row.action)}>{getActionLabel(row.action)}</Badge>
      ),
    },
    {
      key: 'entity',
      header: 'Đối tượng',
      width: '200px',
      render: (row) => (
        <div className="flex items-center gap-1.5 text-[13px] text-[#334155] whitespace-nowrap">
          <Database className="h-3.5 w-3.5 text-[#888888] shrink-0" />
          <span>
            {getEntityLabel(row.entityName)}
            {row.entityId ? ` #${row.entityId.slice(0, 8)}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'oldValue',
      header: 'Giá trị trước',
      width: '280px',
      render: (row) => (
        <span className="block min-w-[240px] max-w-[420px] break-words font-mono text-[12px] text-[#5A5A5C]">
          {row.oldValue || '—'}
        </span>
      ),
    },
    {
      key: 'newValue',
      header: 'Giá trị mới / Diễn giải',
      width: '320px',
      render: (row) => (
        <span className="block min-w-[260px] max-w-[460px] break-words text-[13px] font-medium text-[#0A0A0A]">
          {row.newValue || '—'}
        </span>
      ),
    },
  ];

  if (loading && logs.length === 0) return <PageSkeleton />;
  if (error && logs.length === 0) return <ErrorState message={error} onRetry={loadLogs} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nhật ký Kiểm toán Hệ thống"
        description="Ghi vết bất biến toàn bộ hành vi tác động dữ liệu học tập, tài khoản và phân quyền."
        actions={
          <div className="flex items-center gap-2">
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-[6px] border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-[12px] font-semibold text-[#15803D]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Chuẩn kiểm toán toàn vẹn dữ liệu</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() =>
                exportToCsv(
                  `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Thời gian', 'Người thực hiện', 'Vai trò', 'Hành động', 'Đối tượng', 'Giá trị trước', 'Giá trị mới'],
                  logs.map((row) => [
                    formatDateTime(row.createdAt),
                    row.actorFullName || 'Hệ thống',
                    row.actorRole || '',
                    getActionLabel(row.action),
                    getEntityLabel(row.entityName),
                    row.oldValue || '',
                    row.newValue || '',
                  ])
                )
              }
            >
              Xuất CSV
            </Button>
            <AdminRefreshButton onRefresh={loadLogs} loading={loading} />
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white p-4 rounded-[8px] border border-[#E5E5E5]">
        <div className="md:col-span-2">
          <SearchInput
            value={search}
            onChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            placeholder="Tìm theo người thực hiện, đối tượng hoặc diễn giải..."
          />
        </div>

        <Select
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value);
          }}
          options={ROLE_OPTIONS}
          placeholder="Tất cả vai trò"
          aria-label="Lọc vai trò"
        />

        <div ref={actionBoxRef} className="relative">
          <Input
            value={actionSearch}
            onFocus={() => setActionDropdownOpen(true)}
            onChange={(e) => {
              const next = e.target.value;
              setActionSearch(next);
              setActionDropdownOpen(true);
              if (!next.trim()) {
                setPage(1);
                setActionFilter('');
              }
            }}
            placeholder="Nhập để tìm thao tác..."
            aria-label="Lọc thao tác"
            rightAddon={
              actionSearch || actionFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setActionSearch('');
                    setActionFilter('');
                    setPage(1);
                    setActionDropdownOpen(false);
                  }}
                  aria-label="Xóa lọc thao tác"
                  className="text-[#888888] hover:text-[#0A0A0A] p-0.5 rounded"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <ChevronDown className="h-4 w-4 text-[#5A5A5C]" />
              )
            }
          />

          {actionDropdownOpen && (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-60 overflow-y-auto rounded-[6px] border border-[#E5E1EF] bg-white shadow-lg py-1">
              <button
                type="button"
                onClick={() => {
                  setActionFilter('');
                  setActionSearch('');
                  setPage(1);
                  setActionDropdownOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-[13px] text-[#5A5A5C] hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
              >
                Tất cả thao tác
              </button>
              {filteredActionOptions.length === 0 ? (
                <p className="px-3 py-2 text-[12px] text-[#888888]">
                  Không tìm thấy thao tác phù hợp.
                </p>
              ) : (
                filteredActionOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setActionFilter(opt.value);
                      setActionSearch(opt.label);
                      setPage(1);
                      setActionDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-[13px] hover:bg-[#F5F3FF] hover:text-[#6D28D9] ${
                      actionFilter === opt.value
                        ? 'bg-[#F5F3FF] font-semibold text-[#6D28D9]'
                        : 'text-[#0F172A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <Table
        columns={columns}
        data={logs}
        rowKey={(row) => row.id}
        loading={loading}
        className="[&_table]:min-w-[1400px]"
        emptyTitle="Chưa có nhật ký nào"
        emptyDescription="Không tìm thấy bản ghi kiểm toán phù hợp."
      />

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={total}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
