import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Lock, Play, StickyNote, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { MyLibraryTabs } from '@/features/client/components/HubNavTabs';
import { formatVideoTimestamp } from '@/features/client/components/LessonNotesPanel';
import {
  learningService,
  noteService,
  type CourseListItem,
  type LessonNoteSummaryItem,
} from '@/services';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { formatRelativeTime } from '@/shared/utils/format';

export function LessonNotesPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState<LessonNoteSummaryItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<LessonNoteSummaryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void learningService
      .getCourses('', { enrolledOnly: true, pageSize: 100 })
      .then((res) => setCourses(res))
      .catch(() => {});
  }, []);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await noteService.getMyNotes({
        courseId: selectedCourseId || undefined,
        search: debouncedSearch || undefined,
        page,
        pageSize,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách ghi chú.');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId, debouncedSearch, page]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const groupedByCourse = useMemo(() => {
    const map = new Map<
      string,
      { courseId: string; courseTitle: string; notes: LessonNoteSummaryItem[] }
    >();
    for (const item of items) {
      const existing = map.get(item.courseId);
      if (existing) {
        existing.notes.push(item);
      } else {
        map.set(item.courseId, {
          courseId: item.courseId,
          courseTitle: item.courseTitle,
          notes: [item],
        });
      }
    }
    return Array.from(map.values());
  }, [items]);

  const courseOptions = useMemo(
    () => [
      { value: '', label: 'Tất cả khóa học' },
      ...courses.map((c) => ({ value: c.id, label: c.title })),
    ],
    [courses]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await noteService.deleteNote(deleteTarget.id);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setTotalCount((prev) => Math.max(0, prev - 1));
      setDeleteTarget(null);
      showToast('Đã xóa ghi chú.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa ghi chú.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">
      <Breadcrumb
        items={[{ label: 'Trang chủ', to: ROUTES.CLIENT.HOME }, { label: 'Thư viện của tôi' }]}
      />

      <MyLibraryTabs />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-[#362666]">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-bold text-[#17243A] dark:text-[#F8FAFC] flex items-center gap-2">
            <StickyNote className="h-5 w-5 text-[#6D28D9]" />
            <span>Ghi chú của tôi</span>
          </h1>
          <p className="text-[13.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
            Tổng hợp các đoạn ghi chú theo mốc thời gian video để bạn ôn tập và quay lại đúng đoạn đã lưu.
          </p>
        </div>
        <span className="text-[13px] font-medium text-[#64748B]">
          {totalCount} ghi chú
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="w-full sm:w-80">
          <SearchInput
            value={searchQuery}
            onChange={(value) => {
              setSearchQuery(value);
              setPage(1);
            }}
            placeholder="Tìm trong nội dung ghi chú, bài học..."
          />
        </div>
        <div className="w-full sm:w-64">
          <Select
            value={selectedCourseId}
            onChange={(e) => {
              setSelectedCourseId(e.target.value);
              setPage(1);
            }}
            options={courseOptions}
          />
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void loadNotes()} />
      ) : loading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<StickyNote className="h-7 w-7 text-[#6D28D9]" />}
          title="Chưa có ghi chú nào"
          description={
            searchQuery || selectedCourseId
              ? 'Không tìm thấy ghi chú phù hợp với bộ lọc hiện tại.'
              : 'Khi xem video bài giảng, hãy bấm "Ghi chú tại đoạn đang xem" để lưu lại những điểm quan trọng.'
          }
          action={
            <Link to={ROUTES.CLIENT.COURSES}>
              <Button variant="primary" size="sm">
                Khám phá khóa học
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {groupedByCourse.map((group) => (
            <div key={group.courseId} className="space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#17243A] dark:text-[#E2E8F0]">
                <BookOpen className="h-4 w-4 text-[#6D28D9]" />
                <Link
                  to={ROUTES.CLIENT.COURSE_DETAIL(group.courseId)}
                  className="hover:text-[#6D28D9] transition-colors"
                >
                  {group.courseTitle}
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {group.notes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-[13.5px] font-semibold text-[#17243A] truncate">
                          {note.lessonTitle}
                        </span>
                        <span className="text-[12px] text-[#64748B]">• {note.chapterTitle}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[12px] text-[#64748B]">
                          {formatRelativeTime(note.updatedAt)}
                        </span>
                        <button
                          type="button"
                          aria-label="Xóa ghi chú"
                          onClick={() => setDeleteTarget(note)}
                          className="p-1 rounded hover:bg-[#FEE2E2] text-[#64748B] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[13.5px] text-[#334155] whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>

                    <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                      {note.timestampSeconds !== null ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EDE9FE] text-[#6D28D9] px-2.5 py-0.5 text-[12px] font-semibold">
                          <Clock className="h-3 w-3" />
                          {formatVideoTimestamp(note.timestampSeconds)}
                        </span>
                      ) : (
                        <span className="text-[12px] text-[#64748B]">Ghi chú chung</span>
                      )}

                      {note.isLocked ? (
                        <span className="inline-flex items-center gap-1 text-[12.5px] text-[#94A3B8]">
                          <Lock className="h-3.5 w-3.5" />
                          {note.lockReason ?? 'Bài học đang khóa'}
                        </span>
                      ) : (
                        <Link
                          to={note.url}
                          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6D28D9] hover:underline"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>
                            {note.timestampSeconds !== null
                              ? 'Mở đúng đoạn video'
                              : 'Mở bài học'}
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Trang trước
              </Button>
              <span className="text-[13px] text-[#64748B]">
                Trang {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Trang sau
              </Button>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Xóa ghi chú"
        description="Bạn có chắc muốn xóa ghi chú này?"
        confirmLabel="Xóa"
        danger
        loading={deleting}
      />
    </div>
  );
}
