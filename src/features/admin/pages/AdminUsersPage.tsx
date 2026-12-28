import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { Download, Lock, Unlock, UserCheck, Users, X } from 'lucide-react';
import { exportToCsv } from '@/shared/utils/csv';
import { adminService } from '@/services';
import { adminUsersApiService, type UserPresenceItem } from '@/services/admin.api-service';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { User, UserRole } from '@/shared/types/user.types';
import {
  formatDate,
  formatRelativeTime,
  formatUserRole,
  maskEmail,
  maskPhoneNumber,
} from '@/shared/utils/format';

const PAGE_SIZE = 10;

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(() => searchParams.get('q') ?? '');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>(
    () => (searchParams.get('role') as UserRole | '') ?? ''
  );
  const [statusFilter, setStatusFilter] = useState<'active' | 'locked' | ''>(
    () => (searchParams.get('status') as 'active' | 'locked' | '') ?? ''
  );
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get('page'));
    return Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  });

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('q', search.trim());
    if (roleFilter) next.set('role', roleFilter);
    if (statusFilter) next.set('status', statusFilter);
    if (page > 1) next.set('page', String(page));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [search, roleFilter, statusFilter, page, searchParams, setSearchParams]);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [lockTarget, setLockTarget] = useState<User | null>(null);
  const [lockReason, setLockReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [presenceMap, setPresenceMap] = useState<Record<string, UserPresenceItem>>({});
  const [onlineCount, setOnlineCount] = useState(0);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const loadPresence = useCallback(async (userList: User[]) => {
    if (userList.length === 0) return;
    try {
      const res = await adminUsersApiService.getUserPresence(userList.map((u) => u.id));
      setPresenceMap(res.users);
      setOnlineCount(res.onlineCount);
    } catch {
      // Bỏ qua lỗi phụ khi tải trạng thái online.
    }
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminService.getUsers();
      setUsers(list);
      void loadPresence(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  useEffect(() => {
    if (users.length === 0) return;
    const timer = window.setInterval(() => {
      void loadPresence(users);
    }, 20000);
    return () => window.clearInterval(timer);
  }, [users, loadPresence]);

  useEffect(() => {
    const handlePresence = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          userId: string;
          isOnline: boolean;
          lastActiveAt?: string;
          onlineCount: number;
        }>
      ).detail;
      if (!detail?.userId) return;
      setOnlineCount(detail.onlineCount);
      setPresenceMap((prev) => ({
        ...prev,
        [detail.userId]: {
          isOnline: detail.isOnline,
          lastActiveAt: detail.lastActiveAt ?? prev[detail.userId]?.lastActiveAt,
        },
      }));
    };

    const handleUserLock = (e: Event) => {
      const detail = (
        e as CustomEvent<{ userId: string; isLocked: boolean; lockedReason?: string | null }>
      ).detail;
      if (!detail?.userId) return;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === detail.userId
            ? { ...u, isLocked: detail.isLocked, lockedReason: detail.lockedReason ?? null }
            : u
        )
      );
    };

    window.addEventListener('codelearn:presence-changed', handlePresence);
    window.addEventListener('codelearn:user-lock-changed', handleUserLock);
    return () => {
      window.removeEventListener('codelearn:presence-changed', handlePresence);
      window.removeEventListener('codelearn:user-lock-changed', handleUserLock);
    };
  }, []);

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => !u.isLocked).length;
  const lockedUsers = users.filter((u) => u.isLocked).length;

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchRole = !roleFilter || u.role === roleFilter;
    const matchStatus =
      !statusFilter || (statusFilter === 'locked' ? u.isLocked : !u.isLocked);
    return matchSearch && matchRole && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openLockModal = (target: User) => {
    setLockReason('');
    setLockTarget(target);
  };

  const closeLockModal = () => {
    if (processing) return;
    setLockTarget(null);
    setLockReason('');
  };

  const handleConfirmToggleLock = async () => {
    if (!lockTarget) return;
    setProcessing(true);
    try {
      const nextLock = !lockTarget.isLocked;
      await adminService.toggleUserLock(
        lockTarget.id,
        nextLock,
        nextLock ? lockReason.trim() || undefined : undefined
      );
      showToast(
        nextLock
          ? `Đã khóa tài khoản ${maskEmail(lockTarget.email)}.`
          : `Đã mở khóa tài khoản ${maskEmail(lockTarget.email)}.`,
'success'
      );
      setLockTarget(null);
      setLockReason('');
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác thất bại.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const columns: ColumnDef<User>[] = [
    {
      key: 'fullName',
      header: 'Họ và tên',
      render: (row) => <span className="font-medium text-[#0A0A0A]">{row.fullName}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{maskEmail(row.email)}</span>,
    },
    {
      key: 'role',
      header: 'Vai trò',
      render: (row) => (
        <Badge tone={row.role === 'Admin' ? 'info' : 'neutral'}>{formatUserRole(row.role)}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) =>
        row.isLocked ? (
          <Badge tone="error">Đang khóa</Badge>
        ) : (
          <Badge tone="success">Hoạt động</Badge>
        ),
    },
    {
      key: 'presence',
      header: 'Online',
      render: (row) => {
        const presence = presenceMap[row.id];
        if (presence?.isOnline) {
          return (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#16A34A]">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
              Đang hoạt động
            </span>
          );
        }
        const lastTime = presence?.lastActiveAt ?? row.updatedAt;
        return (
          <span className="text-[12.5px] text-[#64748B]">
            Hoạt động {formatRelativeTime(lastTime)}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setSelectedUser(row)}>
            Chi tiết
          </Button>
          {row.role !== 'Admin' && (
            <Button
              variant={row.isLocked ? 'secondary' : 'danger'}
              size="sm"
              leftIcon={row.isLocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              onClick={() => openLockModal(row)}
            >
              {row.isLocked ? 'Mở khóa' : 'Khóa'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý người dùng"
        description="Xem danh sách tài khoản, lọc theo vai trò/trạng thái và khóa hoặc mở khóa tài khoản học viên."
        actions={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-[12.5px] font-semibold text-[#15803D]">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
              {onlineCount} đang hoạt động
            </span>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => {
                const targetRows =
                  selectedKeys.size > 0
                    ? filtered.filter((u) => selectedKeys.has(u.id))
                    : filtered;
                exportToCsv(
                  `nguoi-dung-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Họ và tên', 'Email', 'Vai trò', 'Trạng thái', 'Lý do khóa', 'Ngày tạo'],
                  targetRows.map((u) => [
                    u.fullName,
                    u.email,
                    formatUserRole(u.role),
                    u.isLocked ? 'Đang khóa' : 'Hoạt động',
                    u.lockedReason ?? '',
                    formatDate(u.createdAt),
                  ])
                );
                showToast(`Đã xuất ${targetRows.length} tài khoản ra CSV.`, 'success');
              }}
            >
              Xuất CSV
            </Button>
            <AdminRefreshButton onRefresh={loadUsers} loading={loading} />
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card
          padding="md"
          hoverable
          onClick={() => {
            setStatusFilter('');
            setPage(1);
          }}
          className={`cursor-pointer flex items-center justify-between gap-3 ${
            statusFilter === '' ? '!bg-[#EDE9FE] dark:!bg-[#3B2673] border-[#6D28D9] dark:border-[#A78BFA] ring-2 ring-[#6D28D9]/35 dark:ring-[#A78BFA]/35 shadow-sm' : ''
          }`}
        >
          <div>
            <p className="text-[12.5px] font-medium text-[#625B75]">Tổng số tài khoản</p>
            <p className="text-[24px] font-bold text-[#171329] mt-0.5">{totalUsers}</p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setStatusFilter('active');
            setPage(1);
          }}
          className={`cursor-pointer flex items-center justify-between gap-3 ${
            statusFilter === 'active' ? '!bg-[#DCFCE7] dark:!bg-[#14532D]/70 border-[#16A34A] dark:border-[#4ADE80] ring-2 ring-[#16A34A]/35 dark:ring-[#4ADE80]/30 shadow-sm' : ''
          }`}
        >
          <div>
            <p className="text-[12.5px] font-medium text-[#625B75]">Tài khoản hoạt động</p>
            <p className="text-[24px] font-bold text-[#16A34A] mt-0.5">{activeUsers}</p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <UserCheck className="h-5 w-5" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setStatusFilter('locked');
            setPage(1);
          }}
          className={`cursor-pointer flex items-center justify-between gap-3 ${
            statusFilter === 'locked' ? '!bg-[#FEE2E2] dark:!bg-[#7F1D1D]/65 border-[#DC2626] dark:border-[#F87171] ring-2 ring-[#DC2626]/35 dark:ring-[#F87171]/30 shadow-sm' : ''
          }`}
        >
          <div>
            <p className="text-[12.5px] font-medium text-[#625B75]">Tài khoản bị khóa</p>
            <p className="text-[24px] font-bold text-[#DC2626] mt-0.5">{lockedUsers}</p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
            <Lock className="h-5 w-5" />
          </span>
        </Card>
      </div>

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Tìm theo họ tên hoặc email..."
          className="flex-1"
        />
        <Select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as UserRole |'');
            setPage(1);
          }}
          placeholder="Tất cả vai trò"
          options={[
            { value: 'Client', label: 'Học viên' },
            { value: 'Admin', label: 'Quản trị viên' },
          ]}
          className="md:w-40"
          aria-label="Lọc theo vai trò"
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as'active' |'locked' |'');
            setPage(1);
          }}
          placeholder="Tất cả trạng thái"
          options={[
            { value: 'active', label: 'Đang hoạt động' },
            { value: 'locked', label: 'Đang bị khóa' },
          ]}
          className="md:w-44"
          aria-label="Lọc theo trạng thái"
        />
      </FilterBar>

      {selectedKeys.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-[8px] border border-[var(--color-brand)]/30 bg-[var(--color-brand-soft)] text-[13px]">
          <span className="font-medium text-[var(--color-ink)]">
            Đã chọn <strong>{selectedKeys.size}</strong> người dùng
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={() => {
                const targetRows = filtered.filter((u) => selectedKeys.has(u.id));
                exportToCsv(
                  `nguoi-dung-da-chon-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Họ và tên', 'Email', 'Vai trò', 'Trạng thái', 'Lý do khóa', 'Ngày tạo'],
                  targetRows.map((u) => [
                    u.fullName,
                    u.email,
                    formatUserRole(u.role),
                    u.isLocked ? 'Đang khóa' : 'Hoạt động',
                    u.lockedReason ?? '',
                    formatDate(u.createdAt),
                  ])
                );
                showToast(`Đã xuất ${targetRows.length} tài khoản đã chọn.`, 'success');
              }}
            >
              Xuất CSV đã chọn
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<X className="h-3.5 w-3.5" />}
              onClick={() => setSelectedKeys(new Set())}
            >
              Bỏ chọn
            </Button>
          </div>
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : (
        <>
          <Table
            columns={columns}
            data={paged}
            rowKey={(r) => r.id}
            loading={loading}
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="Chi tiết tài khoản"
        size="md"
      >
        {selectedUser && (
          <div className="space-y-3 text-[14px]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[12px] text-[#888888] block">Họ và tên</span>
                <strong>{selectedUser.fullName}</strong>
              </div>
              <div>
                <span className="text-[12px] text-[#888888] block">Email</span>
                <span>{maskEmail(selectedUser.email)}</span>
              </div>
              <div>
                <span className="text-[12px] text-[#888888] block">Vai trò</span>
                <span>{formatUserRole(selectedUser.role)}</span>
              </div>
              <div>
                <span className="text-[12px] text-[#888888] block">Số điện thoại</span>
                <span>{maskPhoneNumber(selectedUser.phoneNumber)}</span>
              </div>
            </div>
            <div>
              <span className="text-[12px] text-[#888888] block">Giới thiệu</span>
              <p className="text-[#3A3A3C] mt-0.5">{selectedUser.bio ?? '—'}</p>
            </div>
            {selectedUser.isLocked && (
              <div className="p-3 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#D45656]">
                Lý do khóa: {selectedUser.lockedReason ?? 'Không có ghi chú'}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(lockTarget)}
        onClose={closeLockModal}
        title={lockTarget?.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản học viên'}
        size="sm"
      >
        {lockTarget && (
          <div className="space-y-4">
            <p className="text-[14px] text-[#3A3A3C] dark:text-[#D8D2E8]">
              {lockTarget.isLocked
                ? `Bạn có chắc muốn mở khóa cho tài khoản ${maskEmail(lockTarget.email)}? `
                : `Tài khoản ${maskEmail(lockTarget.email)} sẽ bị đăng xuất và không thể đăng nhập sau khi bị khóa.`}
            </p>

            {lockTarget.isLocked ? (
              lockTarget.lockedReason && (
                <div className="p-3 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#DC2626]">
                  Lý do khóa trước đó: {lockTarget.lockedReason}
                </div>
              )
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-lock-reason"
                  className="block text-[13px] font-medium text-[#17243A] dark:text-[#F8FAFC]"
                >
                  Lý do khóa tài khoản
                </label>
                <Textarea
                  id="admin-lock-reason"
                  rows={3}
                  maxLength={500}
                  value={lockReason}
                  onChange={(e) => setLockReason(e.target.value)}
                  placeholder="Nhập lý do khóa (nếu để trống sẽ dùng lý do mặc định)..."
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EDEDED]">
              <Button variant="outline" size="sm" onClick={closeLockModal} disabled={processing}>
                Hủy
              </Button>
              <Button
                variant={lockTarget.isLocked ? 'primary' : 'danger'}
                size="sm"
                loading={processing}
                onClick={handleConfirmToggleLock}
              >
                {lockTarget.isLocked ? 'Mở khóa' : 'Khóa tài khoản'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
