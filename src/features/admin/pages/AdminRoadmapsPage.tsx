import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { adminService } from '@/services';
import { roadmapApiService, type RoadmapItem } from '@/services/roadmap.api-service';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { TableSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import { getCourseLevelMeta } from '@/shared/types/learning.types';
import { formatCourseDuration } from '@/shared/utils/format';

type AdminCourseOption = Awaited<ReturnType<typeof adminService.getCourses>>[number];

const MIN_COURSES = 3;

export function AdminRoadmapsPage() {
  const { showToast } = useToast();

  const [roadmaps, setRoadmaps] = useState<RoadmapItem[]>([]);
  const [allCourses, setAllCourses] = useState<AdminCourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoadmapItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [courseToAdd, setCourseToAdd] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<RoadmapItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rmList, crsList] = await Promise.all([
        roadmapApiService.getAdminRoadmaps(),
        adminService.getCourses(),
      ]);
      setRoadmaps(rmList);
      setAllCourses(crsList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách lộ trình.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const courseMap = useMemo(() => {
    const map = new Map<string, AdminCourseOption>();
    for (const c of allCourses) {
      map.set(c.id, c);
    }
    return map;
  }, [allCourses]);

  const availableCourseOptions = useMemo(() => {
    const selectedSet = new Set(selectedCourseIds);
    const remaining = allCourses.filter((c) => !selectedSet.has(c.id));
    return [
      {
        value: '',
        label:
          remaining.length > 0
            ? '-- Chọn khóa học để thêm vào lộ trình --'
            : 'Đã thêm tất cả khóa học hiện có',
      },
      ...remaining.map((c) => ({
        value: c.id,
        label: `[${c.code}] ${c.title} (${getCourseLevelMeta(c.level).label}${c.isPublished ? '' : ' • Nháp'})`,
      })),
    ];
  }, [allCourses, selectedCourseIds]);

  const filteredRoadmaps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roadmaps;
    return roadmaps.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q) ||
        r.courses.some((c) => c.courseTitle.toLowerCase().includes(q))
    );
  }, [roadmaps, search]);

  const openCreateModal = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setIsPublished(true);
    setSelectedCourseIds([]);
    setCourseToAdd('');
    setModalOpen(true);
  };

  const openEditModal = (item: RoadmapItem) => {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setIsPublished(item.isPublished);
    setSelectedCourseIds(item.courses.map((c) => c.courseId));
    setCourseToAdd('');
    setModalOpen(true);
  };

  const handleAddCourse = () => {
    if (!courseToAdd) return;
    if (selectedCourseIds.includes(courseToAdd)) return;
    setSelectedCourseIds((prev) => [...prev, courseToAdd]);
    setCourseToAdd('');
  };

  const handleRemoveCourse = (courseId: string) => {
    setSelectedCourseIds((prev) => prev.filter((id) => id !== courseId));
  };

  const handleMoveCourse = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= selectedCourseIds.length) return;
    setSelectedCourseIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      showToast('Vui lòng nhập tên lộ trình.', 'error');
      return;
    }

    if (selectedCourseIds.length < MIN_COURSES) {
      showToast(`Mỗi lộ trình phải có ít nhất ${MIN_COURSES} khóa học.`, 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: trimmedTitle,
        description: description.trim() || null,
        isPublished,
        courseIds: selectedCourseIds,
      };

      if (editing) {
        await roadmapApiService.updateRoadmap(editing.id, payload);
        showToast('Đã cập nhật lộ trình học tập.', 'success');
      } else {
        await roadmapApiService.createRoadmap(payload);
        showToast('Đã tạo lộ trình học tập mới.', 'success');
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu lộ trình.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await roadmapApiService.deleteRoadmap(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Đã xóa lộ trình học tập.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa lộ trình.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isCourseCountValid = selectedCourseIds.length >= MIN_COURSES;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase">
            Quản lý lộ trình học tập
          </h1>
          <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
            Xây dựng lộ trình gồm ít nhất {MIN_COURSES} khóa học theo thứ tự học tập rõ ràng cho học viên.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminRefreshButton onRefresh={loadData} loading={loading} />
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Tạo lộ trình
          </Button>
        </div>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Tìm kiếm theo mã lộ trình, tên lộ trình hoặc khóa học..."
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredRoadmaps.length === 0 ? (
        <EmptyState
          title="Chưa có lộ trình học tập nào"
          description={`Nhấn 'Tạo lộ trình' để tạo lộ trình đầu tiên (chọn tối thiểu ${MIN_COURSES} khóa học và sắp xếp thứ tự).`}
          action={
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
              Tạo lộ trình
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredRoadmaps.map((rm) => (
            <div
              key={rm.id}
              className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-[5px] border border-[#E2E8F0] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                      {rm.code}
                    </span>
                    <Badge tone={rm.isPublished ? 'success' : 'neutral'}>
                      {rm.isPublished ? 'Đã xuất bản' : 'Bản nháp'}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      <BookOpen className="h-3.5 w-3.5" />
                      {rm.courseCount} khóa học • {rm.totalLessons} bài học
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {formatCourseDuration(rm.totalDurationMinutes)}
                    </span>
                  </div>
                  <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {rm.title}
                  </h2>
                  {rm.description && (
                    <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1]">
                      {rm.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => openEditModal(rm)}
                  >
                    Sửa
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                    onClick={() => setDeleteTarget(rm)}
                  >
                    Xóa
                  </Button>
                </div>
              </div>

              {/* Ordered Course Sequence Preview */}
              <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#362666]">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-2">
                  Thứ tự khóa học trong lộ trình
                </p>
                <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {rm.courses.map((c, idx) => (
                    <li
                      key={c.courseId}
                      className="flex items-center gap-2.5 rounded-[8px] border border-[#E5E7EB] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-3 py-2 text-[12.5px]"
                    >
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#6D28D9] text-white text-[11px] font-bold shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {c.courseTitle}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                          {c.courseCode} • {getCourseLevelMeta(c.level).label}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tạo / Chỉnh sửa Lộ trình */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Chỉnh sửa lộ trình (${editing.code})` : 'Tạo lộ trình học tập mới'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-[12.5px] text-[#475569] flex items-center justify-between gap-2">
            <span>Mã lộ trình:</span>
            <span className="font-mono font-semibold text-[#6D28D9]">
              {editing ? editing.code : 'Tự động sinh khi tạo (VD: RM-001)'}
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="roadmap-title" className="block text-[13px] font-medium text-[#334155]">
              Tên lộ trình <span className="text-[#DC2626]">*</span>
            </label>
            <Input
              id="roadmap-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Lộ trình lập trình Web Frontend từ cơ bản đến nâng cao"
              maxLength={200}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="roadmap-desc" className="block text-[13px] font-medium text-[#334155]">
              Mô tả ngắn
            </label>
            <Textarea
              id="roadmap-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả mục tiêu và đối tượng phù hợp với lộ trình này..."
              rows={2}
              maxLength={1000}
            />
          </div>

          <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] px-3.5 py-2.5">
            <div>
              <p className="text-[13px] font-medium text-[#0F172A]">Xuất bản lộ trình</p>
              <p className="text-[12px] text-[#64748B]">
                Hiển thị công khai trên trang Lộ trình của học viên.
              </p>
            </div>
            <Switch checked={isPublished} onChange={setIsPublished} />
          </div>

          {/* Course Selection & Ordering */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="roadmap-course-picker" className="text-[13px] font-semibold text-[#0F172A]">
                Danh sách khóa học trong lộ trình <span className="text-[#DC2626]">*</span>
              </label>
              <span
                className={
                  isCourseCountValid
                    ? 'text-[12px] font-semibold text-[#15803D] tabular-nums'
                    : 'text-[12px] font-semibold text-[#DC2626] tabular-nums'
                }
              >
                Đã chọn {selectedCourseIds.length}/{MIN_COURSES} tối thiểu
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 min-w-0">
                <Select
                  id="roadmap-course-picker"
                  value={courseToAdd}
                  onChange={(e) => setCourseToAdd(e.target.value)}
                  options={availableCourseOptions}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={!courseToAdd}
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={handleAddCourse}
                className="shrink-0"
              >
                Thêm khóa học
              </Button>
            </div>

            {!isCourseCountValid && (
              <div className="flex items-center gap-2 rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12.5px] text-[#B45309]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  Cần chọn thêm ít nhất <strong>{MIN_COURSES - selectedCourseIds.length}</strong> khóa học nữa để có thể lưu lộ trình.
                </span>
              </div>
            )}

            {selectedCourseIds.length === 0 ? (
              <div className="rounded-[8px] border border-dashed border-[#CBD5E1] px-4 py-6 text-center text-[13px] text-[#64748B]">
                Chưa có khóa học nào được chọn. Hãy chọn lần lượt từng khóa học ở ô phía trên.
              </div>
            ) : (
              <ul className="divide-y divide-[#F1F5F9] rounded-[10px] border border-[#E5E7EB] bg-white max-h-64 overflow-y-auto">
                {selectedCourseIds.map((cid, idx) => {
                  const course = courseMap.get(cid);
                  const fallbackCourse = editing?.courses.find((c) => c.courseId === cid);
                  const courseTitle = course?.title ?? fallbackCourse?.courseTitle ?? cid;
                  const courseCode = course?.code ?? fallbackCourse?.courseCode ?? '';
                  const courseLevel = course?.level ?? fallbackCourse?.level ?? '';
                  const courseLevelLabel = courseLevel ? getCourseLevelMeta(courseLevel).label : '';

                  return (
                    <li
                      key={cid}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#FAF8FF] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#6D28D9] px-1.5 text-[11px] font-bold text-white tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-[#0F172A] truncate">
                            {courseTitle}
                          </p>
                          <p className="text-[11.5px] text-[#64748B] truncate">
                            {courseCode}
                            {courseLevelLabel ? ` • ${courseLevelLabel}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveCourse(idx, -1)}
                          disabled={idx === 0}
                          title="Di chuyển lên"
                          aria-label="Di chuyển lên"
                          className="h-7 w-7 rounded-[6px] border border-[#E2E8F0] bg-white flex items-center justify-center text-[#475569] hover:text-[#6D28D9] hover:border-[#C4B5FD] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveCourse(idx, 1)}
                          disabled={idx === selectedCourseIds.length - 1}
                          title="Di chuyển xuống"
                          aria-label="Di chuyển xuống"
                          className="h-7 w-7 rounded-[6px] border border-[#E2E8F0] bg-white flex items-center justify-center text-[#475569] hover:text-[#6D28D9] hover:border-[#C4B5FD] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveCourse(cid)}
                          title="Bỏ khỏi lộ trình"
                          aria-label="Bỏ khỏi lộ trình"
                          className="h-7 w-7 rounded-[6px] border border-[#E2E8F0] bg-white flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:border-[#FECACA] hover:bg-[#FEF2F2] transition-colors cursor-pointer ml-1"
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
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setModalOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              loading={saving}
              disabled={!isCourseCountValid || !title.trim()}
            >
              {editing ? 'Lưu thay đổi' : 'Tạo lộ trình'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Xóa lộ trình học tập"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa lộ trình "${deleteTarget.title}" (${deleteTarget.code})? Các khóa học bên trong sẽ không bị ảnh hưởng.`
            : ''
        }
        confirmLabel="Xóa lộ trình"
        danger
      />
    </div>
  );
}
