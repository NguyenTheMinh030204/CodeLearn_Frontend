import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { ContestParticipantsModal } from '@/features/admin/components/ContestParticipantsModal';
import { adminService } from '@/services';
import {
  contestApiService,
  type ContestStatus,
  type ContestSummary,
} from '@/services/contest.api-service';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { TableSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { DateTimePicker } from '@/shared/components/ui/DateTimePicker';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import { formatDateTime } from '@/shared/utils/format';

type AdminProblemOption = Awaited<ReturnType<typeof adminService.getProblems>>[number];

const STATUS_BADGE: Record<ContestStatus, { label: string; tone: 'success' | 'info' | 'neutral' }> = {
  Running: { label: 'Đang diễn ra', tone: 'success' },
  Upcoming: { label: 'Sắp diễn ra', tone: 'info' },
  Ended: { label: 'Đã kết thúc', tone: 'neutral' },
};

function toLocalDateTimeInputValue(isoString?: string): string {
  const d = isoString ? new Date(isoString) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function indexToLabel(idx: number): string {
  return idx < 26 ? String.fromCharCode(65 + idx) : `P${idx + 1}`;
}

export function AdminContestsPage() {
  const { showToast } = useToast();

  const [contests, setContests] = useState<ContestSummary[]>([]);
  const [allProblems, setAllProblems] = useState<AdminProblemOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContestSummary | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startAtLocal, setStartAtLocal] = useState('');
  const [endAtLocal, setEndAtLocal] = useState('');
  const [penaltyMinutes, setPenaltyMinutes] = useState(20);
  const [isPublished, setIsPublished] = useState(true);
  const [requireProctoring, setRequireProctoring] = useState(false);
  const [maxViolations, setMaxViolations] = useState(3);
  const [selectedProblems, setSelectedProblems] = useState<Array<{ problemId: string; points: number }>>([]);
  const [problemToAdd, setProblemToAdd] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ContestSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [participantsContest, setParticipantsContest] = useState<ContestSummary | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, probs] = await Promise.all([
        contestApiService.getAdminContests(),
        adminService.getProblems(),
      ]);
      setContests(list);
      setAllProblems(probs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách kỳ thi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const problemMap = useMemo(() => {
    const map = new Map<string, AdminProblemOption>();
    for (const p of allProblems) map.set(p.id, p);
    return map;
  }, [allProblems]);

  const availableProblemOptions = useMemo(() => {
    const chosen = new Set(selectedProblems.map((p) => p.problemId));
    const remaining = allProblems.filter(
      (p) => !chosen.has(p.id) && p.scope === 'Contest'
    );
    return [
      {
        value: '',
        label:
          remaining.length > 0
            ? '-- Chọn bài tập phạm vi Kỳ thi --'
            : 'Chưa có bài tập Kỳ thi khả dụng (bấm Tạo mới / Nhân bản)',
      },
      ...remaining.map((p) => ({
        value: p.id,
        label: `[${p.code}] ${p.title} (${p.difficulty})`,
      })),
    ];
  }, [allProblems, selectedProblems]);

  const filteredContests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contests;
    return contests.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.description ?? '').toLowerCase().includes(q)
    );
  }, [contests, search]);

  const openCreateModal = () => {
    const now = new Date();
    const start = new Date(now.getTime() + 10 * 60 * 1000);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    setEditing(null);
    setTitle('');
    setDescription('');
    setStartAtLocal(toLocalDateTimeInputValue(start.toISOString()));
    setEndAtLocal(toLocalDateTimeInputValue(end.toISOString()));
    setPenaltyMinutes(20);
    setIsPublished(true);
    setRequireProctoring(false);
    setMaxViolations(3);
    setSelectedProblems([]);
    setProblemToAdd('');
    setModalOpen(true);
  };

  const openEditModal = (item: ContestSummary) => {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setStartAtLocal(toLocalDateTimeInputValue(item.startAt));
    setEndAtLocal(toLocalDateTimeInputValue(item.endAt));
    setPenaltyMinutes(item.penaltyMinutes);
    setIsPublished(item.isPublished);
    setRequireProctoring(Boolean(item.requireProctoring));
    setMaxViolations(item.maxViolations ?? 3);
    setSelectedProblems(item.problems.map((p) => ({ problemId: p.problemId, points: p.points })));
    setProblemToAdd('');
    setModalOpen(true);
  };

  const handleAddProblem = () => {
    if (!problemToAdd) return;
    if (selectedProblems.some((p) => p.problemId === problemToAdd)) return;
    setSelectedProblems((prev) => [...prev, { problemId: problemToAdd, points: 100 }]);
    setProblemToAdd('');
  };

  const handleMoveProblem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= selectedProblems.length) return;
    setSelectedProblems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRemoveProblem = (problemId: string) => {
    setSelectedProblems((prev) => prev.filter((p) => p.problemId !== problemId));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!title.trim()) {
      showToast('Vui lòng nhập tên kỳ thi.', 'error');
      return;
    }

    const startDate = new Date(startAtLocal);
    const endDate = new Date(endAtLocal);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      showToast('Thời gian kết thúc phải sau thời gian bắt đầu.', 'error');
      return;
    }

    if (selectedProblems.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 bài tập cho kỳ thi.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        startAt: startDate.toISOString(),
        endAt: endDate.toISOString(),
        penaltyMinutes: Number(penaltyMinutes) || 20,
        isPublished,
        requireProctoring,
        maxViolations: Math.min(20, Math.max(1, Number(maxViolations) || 3)),
        problems: selectedProblems,
      };

      if (editing) {
        await contestApiService.updateContest(editing.id, payload);
        showToast('Đã cập nhật kỳ thi.', 'success');
      } else {
        await contestApiService.createContest(payload);
        showToast('Đã tạo kỳ thi mới.', 'success');
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu kỳ thi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await contestApiService.deleteContest(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Đã xóa kỳ thi.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa kỳ thi.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase">
            Quản lý kỳ thi lập trình
          </h1>
          <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
            Tạo và điều phối các kỳ thi lập trình theo lịch chuẩn ICPC (xếp hạng theo số bài AC và tổng Penalty).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminRefreshButton onRefresh={loadData} loading={loading} />
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Tạo kỳ thi
          </Button>
        </div>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Tìm theo mã kỳ thi, tên hoặc mô tả..."
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredContests.length === 0 ? (
        <EmptyState
          title="Chưa có kỳ thi lập trình nào"
          description="Nhấn 'Tạo kỳ thi' để lên lịch kỳ thi đầu tiên cho học viên."
          action={
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
              Tạo kỳ thi
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredContests.map((c) => {
            const st = STATUS_BADGE[c.status];
            return (
              <div
                key={c.id}
                className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-[5px] border border-[#E2E8F0] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                        {c.code}
                      </span>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <Badge tone={c.isPublished ? 'brand' : 'neutral'}>
                        {c.isPublished ? 'Công khai' : 'Bản nháp'}
                      </Badge>
                      {c.requireProctoring && (
                        <Badge tone="warning">Giám sát ({c.maxViolations ?? 3} lần)</Badge>
                      )}
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {c.participantCount} thí sinh
                      </span>
                      <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        Phạt sai: +{c.penaltyMinutes} phút
                      </span>
                    </div>

                    <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {c.title}
                    </h2>

                    <p className="inline-flex items-center gap-1.5 text-[12.5px] text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                      <CalendarClock className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                      {formatDateTime(c.startAt)} → {formatDateTime(c.endAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Users className="h-3.5 w-3.5 text-[#6D28D9]" />}
                      onClick={() => setParticipantsContest(c)}
                    >
                      Thí sinh ({c.participantCount})
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => openEditModal(c)}
                    >
                      Sửa
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={c.participantCount > 0}
                      title={
                        c.participantCount > 0
                          ? 'Không thể xóa kỳ thi đã có thí sinh tham gia'
                          : 'Xóa kỳ thi'
                      }
                      leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                      onClick={() => setDeleteTarget(c)}
                    >
                      Xóa
                    </Button>
                  </div>
                </div>

                {c.problems.length > 0 && (
                  <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#362666] flex flex-wrap gap-2">
                    {c.problems.map((p) => (
                      <span
                        key={p.problemId}
                        className="inline-flex items-center gap-2 rounded-[7px] border border-[#E5E7EB] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-2.5 py-1 text-[12.5px]"
                      >
                        <span className="font-mono font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                          {p.label}
                        </span>
                        <span className="text-[#0F172A] dark:text-[#F8FAFC] font-medium">
                          {p.problemTitle}
                        </span>
                        <span className="text-[11px] text-[#64748B]">{p.difficulty}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tạo / Sửa Kỳ thi */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Chỉnh sửa kỳ thi (${editing.code})` : 'Tạo kỳ thi lập trình mới'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-[12.5px] text-[#475569] flex items-center justify-between">
            <span>Mã kỳ thi:</span>
            <span className="font-mono font-semibold text-[#6D28D9]">
              {editing ? editing.code : 'Tự động sinh khi tạo (VD: CT-001)'}
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contest-title" className="block text-[13px] font-medium text-[#334155]">
              Tên kỳ thi <span className="text-[#DC2626]">*</span>
            </label>
            <Input
              id="contest-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: CodeLearn Weekly Contest #01"
              maxLength={200}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contest-desc" className="block text-[13px] font-medium text-[#334155]">
              Mô tả & Thể lệ
            </label>
            <Textarea
              id="contest-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú thể lệ, phạm vi kiến thức..."
              rows={2}
              maxLength={2000}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="contest-start" className="block text-[13px] font-medium text-[#334155]">
                Bắt đầu <span className="text-[#DC2626]">*</span>
              </label>
              <DateTimePicker
                id="contest-start"
                value={startAtLocal}
                onChange={setStartAtLocal}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contest-end" className="block text-[13px] font-medium text-[#334155]">
                Kết thúc <span className="text-[#DC2626]">*</span>
              </label>
              <DateTimePicker
                id="contest-end"
                value={endAtLocal}
                onChange={setEndAtLocal}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contest-penalty" className="block text-[13px] font-medium text-[#334155]">
                Phạt nộp sai (phút)
              </label>
              <Input
                id="contest-penalty"
                type="number"
                min={0}
                max={120}
                value={penaltyMinutes}
                onChange={(e) => setPenaltyMinutes(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] px-3.5 py-2.5">
            <div>
              <p className="text-[13px] font-medium text-[#0F172A]">Công khai kỳ thi</p>
              <p className="text-[12px] text-[#64748B]">Cho phép học viên thấy và đăng ký tham gia.</p>
            </div>
            <Switch checked={isPublished} onChange={setIsPublished} />
          </div>

          <div className="rounded-[8px] border border-[#E5E7EB] px-3.5 py-2.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-[#0F172A]">Bật giám sát phòng thi</p>
                <p className="text-[12px] text-[#64748B]">
                  Yêu cầu toàn màn hình, phát hiện chuyển tab và tự khóa khi vượt ngưỡng vi phạm.
                </p>
              </div>
              <Switch checked={requireProctoring} onChange={setRequireProctoring} />
            </div>
            {requireProctoring && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9]">
                <label htmlFor="contest-max-violations" className="text-[12.5px] font-medium text-[#334155]">
                  Số lần vi phạm tối đa trước khi khóa
                </label>
                <Input
                  id="contest-max-violations"
                  type="number"
                  min={1}
                  max={20}
                  value={maxViolations}
                  onChange={(e) => setMaxViolations(Number(e.target.value))}
                  className="w-24"
                />
              </div>
            )}
          </div>

          {/* Problem Selection & Ordering */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="contest-problem-picker" className="text-[13px] font-semibold text-[#0F172A]">
                Danh sách bài thi ({selectedProblems.length} bài) <span className="text-[#DC2626]">*</span>
              </label>
              <span className="text-[12px] text-[#64748B]">Tự đánh nhãn A, B, C theo thứ tự</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 min-w-0">
                <Select
                  id="contest-problem-picker"
                  value={problemToAdd}
                  onChange={(e) => setProblemToAdd(e.target.value)}
                  options={availableProblemOptions}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={!problemToAdd}
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={handleAddProblem}
                className="shrink-0"
              >
                Thêm bài
              </Button>
            </div>
            <p className="text-[12px] text-[#64748B]">
              Chỉ hiển thị bài tập phạm vi Kỳ thi. Tạo mới hoặc nhân bản tại trang Quản lý bài tập.
            </p>

            {selectedProblems.length === 0 ? (
              <div className="rounded-[8px] border border-dashed border-[#CBD5E1] px-4 py-5 text-center text-[13px] text-[#64748B]">
                Chưa chọn bài tập nào cho kỳ thi.
              </div>
            ) : (
              <ul className="divide-y divide-[#F1F5F9] rounded-[10px] border border-[#E5E7EB] bg-white max-h-56 overflow-y-auto">
                {selectedProblems.map((item, idx) => {
                  const prob = problemMap.get(item.problemId);
                  const fallback = editing?.problems.find((p) => p.problemId === item.problemId);
                  const pTitle = prob?.title ?? fallback?.problemTitle ?? item.problemId;
                  const pCode = prob?.code ?? fallback?.problemCode ?? '';
                  const pDiff = prob?.difficulty ?? fallback?.difficulty ?? '';

                  return (
                    <li
                      key={item.problemId}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#FAF8FF]"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#6D28D9] text-white font-mono text-[11.5px] font-bold shrink-0">
                          {indexToLabel(idx)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-[#0F172A] truncate">{pTitle}</p>
                          <p className="text-[11.5px] text-[#64748B]">
                            {pCode}
                            {pDiff ? ` • ${pDiff}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveProblem(idx, -1)}
                          disabled={idx === 0}
                          title="Di chuyển lên"
                          className="h-7 w-7 rounded-[6px] border border-[#E2E8F0] bg-white flex items-center justify-center text-[#475569] hover:text-[#6D28D9] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveProblem(idx, 1)}
                          disabled={idx === selectedProblems.length - 1}
                          title="Di chuyển xuống"
                          className="h-7 w-7 rounded-[6px] border border-[#E2E8F0] bg-white flex items-center justify-center text-[#475569] hover:text-[#6D28D9] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveProblem(item.problemId)}
                          title="Xóa khỏi kỳ thi"
                          className="h-7 w-7 rounded-[6px] border border-[#E2E8F0] bg-white flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer ml-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1F5F9]">
            <Button type="button" variant="outline" disabled={saving} onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving} disabled={!title.trim() || selectedProblems.length === 0}>
              {editing ? 'Lưu thay đổi' : 'Tạo kỳ thi'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Xóa kỳ thi lập trình"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa kỳ thi "${deleteTarget.title}" (${deleteTarget.code})?`
            : ''
        }
        confirmLabel="Xóa kỳ thi"
        danger
      />

      <ContestParticipantsModal
        open={Boolean(participantsContest)}
        contest={participantsContest}
        onClose={() => setParticipantsContest(null)}
        onParticipantsChanged={loadData}
      />
    </div>
  );
}
