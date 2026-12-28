import { useCallback, useEffect, useState } from 'react';
import { Clock, Edit2, ExternalLink, Plus, StickyNote, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { noteService, type LessonNoteItem } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { formatRelativeTime } from '@/shared/utils/format';

export function formatVideoTimestamp(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

interface LessonNotesPanelProps {
  lessonId: string;
  hasVideo: boolean;
  onGetCurrentTime: () => number | null;
  onPauseVideo: () => void;
  onSeekTo: (seconds: number) => void;
}

export function LessonNotesPanel({
  lessonId,
  hasVideo,
  onGetCurrentTime,
  onPauseVideo,
  onSeekTo,
}: LessonNotesPanelProps) {
  const { showToast } = useToast();

  const [notes, setNotes] = useState<LessonNoteItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [composerOpen, setComposerOpen] = useState(false);
  const [draftTimestamp, setDraftTimestamp] = useState<number | null>(null);
  const [draftContent, setDraftContent] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [updating, setUpdating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LessonNoteItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadNotes = useCallback(async () => {
    if (!lessonId) return;
    setLoading(true);
    try {
      const items = await noteService.getLessonNotes(lessonId);
      setNotes(items);
    } catch {
      // Không chặn luồng học nếu tải ghi chú thất bại.
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    setComposerOpen(false);
    setDraftContent('');
    setDraftTimestamp(null);
    setEditingId(null);
    void loadNotes();
  }, [loadNotes]);

  const handleOpenComposer = () => {
    if (hasVideo) {
      const current = onGetCurrentTime();
      setDraftTimestamp(current);
      onPauseVideo();
    } else {
      setDraftTimestamp(null);
    }
    setComposerOpen(true);
  };

  const handleCreateNote = async () => {
    const trimmed = draftContent.trim();
    if (!trimmed) {
      showToast('Vui lòng nhập nội dung ghi chú.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const created = await noteService.createNote({
        lessonId,
        timestampSeconds: draftTimestamp,
        content: trimmed,
      });
      setNotes((prev) =>
        [...prev, created].sort((a, b) => {
          if (a.timestampSeconds === null && b.timestampSeconds === null) {
            return a.createdAt.localeCompare(b.createdAt);
          }
          if (a.timestampSeconds === null) return 1;
          if (b.timestampSeconds === null) return -1;
          return a.timestampSeconds - b.timestampSeconds || a.createdAt.localeCompare(b.createdAt);
        })
      );
      setDraftContent('');
      setDraftTimestamp(null);
      setComposerOpen(false);
      showToast('Đã lưu ghi chú.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu ghi chú.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (note: LessonNoteItem) => {
    const trimmed = editContent.trim();
    if (!trimmed) {
      showToast('Nội dung ghi chú không được để trống.', 'warning');
      return;
    }

    setUpdating(true);
    try {
      const updated = await noteService.updateNote(note.id, {
        content: trimmed,
        timestampSeconds: note.timestampSeconds,
      });
      setNotes((prev) => prev.map((item) => (item.id === note.id ? updated : item)));
      setEditingId(null);
      showToast('Đã cập nhật ghi chú.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật ghi chú.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await noteService.deleteNote(deleteTarget.id);
      setNotes((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Đã xóa ghi chú.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa ghi chú.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4.5 w-4.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
          <h2 className="text-[15px] font-semibold text-[var(--color-ink)]">
            Ghi chú bài học ({notes.length})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={ROUTES.CLIENT.NOTES}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:underline"
          >
            <span>Tất cả ghi chú</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          {!composerOpen && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={handleOpenComposer}
            >
              {hasVideo ? 'Ghi chú tại đoạn đang xem' : 'Thêm ghi chú'}
            </Button>
          )}
        </div>
      </div>

      {composerOpen && (
        <div className="rounded-[10px] border border-[#DDD6FE] bg-[#FAF8FF] dark:bg-[#241747] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            {draftTimestamp !== null ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE9FE] dark:bg-[#2E1F59] text-[#6D28D9] dark:text-[#C4B5FD] px-2.5 py-0.5 text-[12px] font-semibold">
                <Clock className="h-3 w-3" />
                Mốc {formatVideoTimestamp(draftTimestamp)}
                <button
                  type="button"
                  aria-label="Bỏ mốc thời gian"
                  onClick={() => setDraftTimestamp(null)}
                  className="hover:text-[#4C1D95]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : (
              <span className="text-[12px] font-medium text-[var(--color-stone)]">
                Ghi chú chung cho bài học
              </span>
            )}
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="text-[12px] text-[var(--color-stone)] hover:text-[#111827]"
            >
              Đóng
            </button>
          </div>

          <textarea
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Nhập điều cần nhớ ở đoạn này..."
            className="w-full rounded-[8px] border border-[#CBD5E1] bg-[var(--color-surface)] px-3 py-2 text-[13.5px] text-[var(--color-ink)] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] text-[var(--color-stone)]">{draftContent.length}/2000</span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setComposerOpen(false);
                  setDraftContent('');
                }}
              >
                Hủy
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={saving}
                onClick={() => void handleCreateNote()}
              >
                Lưu ghi chú
              </Button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-14 rounded-[8px] bg-[#F1F5F9]" />
          <div className="h-14 rounded-[8px] bg-[#F1F5F9]" />
        </div>
      ) : notes.length === 0 ? (
        <p className="text-[13px] text-[var(--color-stone)]">
          Chưa có ghi chú nào cho bài học này. Bấm{' '}
          <span className="font-medium text-[var(--color-ink)]">
            {hasVideo ? 'Ghi chú tại đoạn đang xem' : 'Thêm ghi chú'}
          </span>{' '}
          để lưu lại điểm quan trọng.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {notes.map((note) => {
            const isEditing = editingId === note.id;
            return (
              <li
                key={note.id}
                className="rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {note.timestampSeconds !== null ? (
                      <button
                        type="button"
                        onClick={() => onSeekTo(note.timestampSeconds!)}
                        title="Nhảy tới đoạn video này"
                        className="inline-flex items-center gap-1 rounded-full bg-[#EDE9FE] dark:bg-[#2E1F59] hover:bg-[#DDD6FE] text-[#6D28D9] dark:text-[#C4B5FD] px-2.5 py-0.5 text-[12px] font-semibold transition-colors cursor-pointer"
                      >
                        <Clock className="h-3 w-3" />
                        {formatVideoTimestamp(note.timestampSeconds)}
                      </button>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-[#E2E8F0] text-[#475569] px-2.5 py-0.5 text-[11.5px] font-medium">
                        Ghi chú chung
                      </span>
                    )}
                    <span className="text-[11.5px] text-[var(--color-stone)]">
                      {formatRelativeTime(note.updatedAt)}
                    </span>
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Sửa ghi chú"
                        onClick={() => {
                          setEditingId(note.id);
                          setEditContent(note.content);
                        }}
                        className="p-1 rounded hover:bg-[#E2E8F0] text-[var(--color-stone)] hover:text-[var(--color-ink)]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Xóa ghi chú"
                        onClick={() => setDeleteTarget(note)}
                        className="p-1 rounded hover:bg-[#FEE2E2] text-[var(--color-stone)] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={2}
                      maxLength={2000}
                      className="w-full rounded-[8px] border border-[#CBD5E1] bg-[var(--color-surface)] px-3 py-2 text-[13.5px] text-[var(--color-ink)] focus:border-[#6D28D9] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                        Hủy
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={updating}
                        onClick={() => void handleSaveEdit(note)}
                      >
                        Lưu
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[13.5px] text-[var(--color-ink)] whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Xóa ghi chú"
        description="Bạn có chắc muốn xóa ghi chú này? Hành động này không thể hoàn tác."
        confirmLabel="Xóa"
        danger
        loading={deleting}
      />
    </section>
  );
}
