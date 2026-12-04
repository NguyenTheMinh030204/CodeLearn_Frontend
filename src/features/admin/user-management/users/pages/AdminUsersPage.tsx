import { useEffect, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { adminService } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import type { User, UserRole } from '@/shared/types/user.types';
import { formatDate } from '@/shared/utils/format';

const PAGE_SIZE = 10;

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'locked' | ''>('');
  const [page, setPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [lockTarget, setLockTarget] = useState<User | null>(null);
  const [processing, setProcessing] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminService.getUsers();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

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

  const handleConfirmToggleLock = async () => {
    if (!lockTarget) return;
    setProcessing(true);
    try {
      const nextLock = !lockTarget.isLocked;
      await adminService.toggleUserLock(lockTarget.id, nextLock);
      showToast(
        nextLock ? `Đã khóa tài khoản ${lockTarget.email}.` : `Đã mở khóa tài khoản ${lockTarget.email}.`,
        'success'
      );
      setLockTarget(null);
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
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{row.email}</span>,
    },
    {
      key: 'role',
      header: 'Vai trò',
      render: (row) => (
        <Badge tone={row.role === 'Admin' ? 'info' : 'neutral'}>{row.role}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) =>
        row.isLocked ? (
          <Badge tone="error">Đang khóa</Badge>
        ) : row.isEmailVerified ? (
          <Badge tone="success">Hoạt động</Badge>
        ) : (
          <Badge tone="warning">Chưa xác thực</Badge>
        ),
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
              onClick={() => setLockTarget(row)}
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
        description="Xem danh sách tài khoản, lọc theo vai trò/trạng thái và khóa hoặc mở khóa tài khoản Client."
      />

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
            setRoleFilter(e.target.value as UserRole | '');
            setPage(1);
          }}
          placeholder="Tất cả vai trò"
          options={[
            { value: 'Client', label: 'Client' },
            { value: 'Admin', label: 'Admin' },
          ]}
          className="md:w-40"
          aria-label="Lọc theo vai trò"
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'active' | 'locked' | '');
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

      {error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : (
        <>
          <Table columns={columns} data={paged} rowKey={(r) => r.id} loading={loading} />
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
                <span>{selectedUser.email}</span>
              </div>
              <div>
                <span className="text-[12px] text-[#888888] block">Vai trò</span>
                <span>{selectedUser.role}</span>
              </div>
              <div>
                <span className="text-[12px] text-[#888888] block">Số điện thoại</span>
                <span>{selectedUser.phoneNumber ?? '—'}</span>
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

      <ConfirmDialog
        open={Boolean(lockTarget)}
        onClose={() => setLockTarget(null)}
        onConfirm={handleConfirmToggleLock}
        loading={processing}
        danger={!lockTarget?.isLocked}
        title={lockTarget?.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản Client'}
        description={
          lockTarget?.isLocked
            ? `Bạn có chắc muốn mở khóa cho tài khoản ${lockTarget?.email}?`
            : `Tài khoản ${lockTarget?.email} sẽ không thể đăng nhập sau khi bị khóa.`
        }
        confirmLabel={lockTarget?.isLocked ? 'Mở khóa' : 'Khóa tài khoản'}
      />
    </div>
  );
}
