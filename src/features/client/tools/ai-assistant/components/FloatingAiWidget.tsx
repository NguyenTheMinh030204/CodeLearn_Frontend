import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Bot, GripHorizontal, Lock, Send, Sparkles, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAiContext, type WorkspaceAiContext } from '@/app/providers/AiContextProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { aiService } from '@/services';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { IconButton } from '@/shared/components/ui/IconButton';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { AiMode } from '@/shared/types/ai-badge.types';
import { cn } from '@/shared/utils/cn';

interface AiTaskOption {
  id: string;
  label: string;
  mode: AiMode;
  placeholder: string;
  quickPrompts: string[];
}

function getRouteAiConfig(
  pathname: string,
  workspaceCtx: WorkspaceAiContext
): {
  contextKey: string;
  contextLabel: string;
  attachmentLabel?: string;
  courseId?: string;
  lessonId?: string;
  problemId?: string;
  tasks: AiTaskOption[];
} {
  const problemMatch = pathname.match(/^\/app\/problems\/([^/]+)/);
  if (problemMatch) {
    const lineCount = workspaceCtx.codeSnapshot?.trim()
      ? workspaceCtx.codeSnapshot.trim().split('\n').length
      : 0;
    const langName = workspaceCtx.languageName ?? 'Code Editor';
    const statusText = workspaceCtx.submitStatus ? ` • ${workspaceCtx.submitStatus}` : '';
    return {
      contextKey: `problem:${problemMatch[1]}`,
      contextLabel: workspaceCtx.problemCode
        ? `Bài tập ${workspaceCtx.problemCode} — ${workspaceCtx.problemTitle ?? ''}`
        : 'Đang hỗ trợ bài tập hiện tại',
      attachmentLabel: `Đính kèm: ${langName} • ${lineCount} dòng code${statusText}`,
      problemId: workspaceCtx.problemId ?? problemMatch[1],
      tasks: [
        {
          id: 'prob-hint',
          label: 'Gợi ý hướng giải',
          mode: 'Hint',
          placeholder: 'Hỏi hướng tiếp cận hoặc cấu trúc dữ liệu (AI sẽ không spoil đáp án)...',
          quickPrompts: [
            'Gợi ý hướng tiếp cận và cấu trúc dữ liệu phù hợp cho bài này.',
            'Những trường hợp biên (edge cases) nào dễ làm sai bài này?',
          ],
        },
        {
          id: 'prob-debug',
          label: 'Tìm lỗi từ code',
          mode: 'DebugAssistant',
          placeholder: 'Mô tả lỗi bạn đang gặp (AI tự đọc code hiện tại trong editor)...',
          quickPrompts: [
            'Kiểm tra giúp mình các lỗi tiềm ẩn trong đoạn code hiện tại.',
            'Tại sao đoạn code của mình có thể bị sai test hoặc tràn số?',
          ],
        },
        {
          id: 'prob-review',
          label: 'Review & Tối ưu',
          mode: 'CodeReview',
          placeholder: 'Hỏi về độ phức tạp Time/Space hoặc cách viết gọn sạch hơn...',
          quickPrompts: [
            'Đánh giá độ phức tạp Time/Space và cách tối ưu đoạn code hiện tại.',
          ],
        },
        {
          id: 'prob-explain',
          label: 'Giải thích code',
          mode: 'ExplainCode',
          placeholder: 'Hỏi về dòng code hoặc logic bạn muốn giải thích...',
          quickPrompts: ['Giải thích luồng xử lý của đoạn code mình đang viết.'],
        },
      ],
    };
  }

  const lessonMatch = pathname.match(/^\/app\/lessons\/([^/]+)/);
  if (lessonMatch) {
    return {
      contextKey: `lesson:${lessonMatch[1]}`,
      contextLabel: workspaceCtx.lessonTitle
        ? `Bài học: ${workspaceCtx.lessonTitle}`
        : 'Đang bám sát bài học hiện tại',
      lessonId: workspaceCtx.lessonId ?? lessonMatch[1],
      tasks: [
        {
          id: 'lesson-qa',
          label: 'Hỏi đáp bài học',
          mode: 'LessonQA',
          placeholder: 'Đặt câu hỏi bám sát nội dung bài học đang mở...',
          quickPrompts: [
            'Tạo 2 câu hỏi nhanh để kiểm tra xem mình đã hiểu bài chưa.',
            'Điểm nào dễ nhầm lẫn nhất trong bài học này?',
          ],
        },
        {
          id: 'lesson-summary',
          label: 'Tóm tắt & Ôn tập',
          mode: 'Tutor',
          placeholder: 'Yêu cầu tóm tắt ý chính hoặc lộ trình ôn tập bài này...',
          quickPrompts: ['Tóm tắt 3 ý quan trọng nhất của bài học này.'],
        },
        {
          id: 'lesson-example',
          label: 'Ví dụ minh họa',
          mode: 'ExplainCode',
          placeholder: 'Hỏi thêm ví dụ thực tế hoặc giải thích đoạn code trong bài...',
          quickPrompts: ['Cho một ví dụ code ngắn gọn minh họa bài học này.'],
        },
      ],
    };
  }

  const courseMatch = pathname.match(/^\/app\/courses\/([^/]+)/);
  if (courseMatch) {
    return {
      contextKey: `course:${courseMatch[1]}`,
      contextLabel: 'Đang bám sát khóa học hiện tại',
      courseId: courseMatch[1],
      tasks: [
        {
          id: 'course-guide',
          label: 'Cách học theo giáo trình',
          mode: 'Tutor',
          placeholder: 'Hỏi về cách học hiệu quả hoặc thứ tự các chương...',
          quickPrompts: [
            'Hướng dẫn cách học chuẩn theo giáo trình và tài liệu của khóa học này.',
            'Nên học các chương và làm bài tập đi kèm theo thứ tự nào?',
          ],
        },
        {
          id: 'course-prereq',
          label: 'Hỏi đáp khóa học',
          mode: 'LessonQA',
          placeholder: 'Hỏi về kiến thức đầu vào hoặc nội dung khóa học...',
          quickPrompts: ['Khóa học này cần chuẩn bị kiến thức nền tảng gì?'],
        },
      ],
    };
  }

  return {
    contextKey: 'general',
    contextLabel: 'Trợ lý học tập nội bộ CodeLearn',
    tasks: [
      {
        id: 'gen-roadmap',
        label: 'Tư vấn lộ trình & khóa học',
        mode: 'Tutor',
        placeholder: 'Hỏi lộ trình học phù hợp với mục tiêu của bạn...',
        quickPrompts: [
          'Tư vấn lộ trình học cho người mới và đề xuất các khóa học phù hợp trên CodeLearn.',
          'Nên bắt đầu học Cấu trúc dữ liệu & Giải thuật từ khóa nào?',
        ],
      },
      {
        id: 'gen-concept',
        label: 'Hỏi đáp kiến thức lập trình',
        mode: 'LessonQA',
        placeholder: 'Hỏi về khái niệm, SQL, thuật toán hoặc khóa học trên CodeLearn...',
        quickPrompts: [
          'Trên CodeLearn có khóa học nào về SQL và cơ sở dữ liệu?',
          'Phân biệt INNER JOIN và LEFT JOIN trong PostgreSQL.',
        ],
      },
    ],
  };
}

function clampPosition(x: number, y: number, width: number, height: number) {
  const maxX = Math.max(8, window.innerWidth - width - 8);
  const maxY = Math.max(8, window.innerHeight - height - 8);
  return {
    x: Math.min(Math.max(8, x), maxX),
    y: Math.min(Math.max(8, y), maxY),
  };
}

export function FloatingAiWidget() {
  const { user, openAuthModal } = useAuth();
  const { context: workspaceCtx } = useAiContext();
  const { showToast } = useToast();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<Array<{ role: 'User' | 'Assistant'; content: string }>>(
    []
  );
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Draggable position (top-left coordinates in viewport)
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    return { x: window.innerWidth - 76, y: window.innerHeight - 76 };
  });

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });

  const routeConfig = getRouteAiConfig(location.pathname, workspaceCtx);
  const selectedTask = routeConfig.tasks.find((t) => t.id === selectedTaskId) ?? null;

  // Reset selected task when switching to a different page context
  useEffect(() => {
    setSelectedTaskId(null);
  }, [routeConfig.contextKey]);

  useEffect(() => {
    const handleResize = () => {
      const w = open ? Math.min(400, window.innerWidth - 16) : 56;
      const h = open ? Math.min(560, window.innerHeight * 0.84) : 56;
      setPos((prev) => clampPosition(prev.x, prev.y, w, h));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [open]);

  const toggleOpen = (nextOpen: boolean) => {
    if (nextOpen && !user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập hoặc đăng ký để trò chuyện với Trợ lý AI.',
      });
      return;
    }
    const w = nextOpen ? Math.min(400, window.innerWidth - 16) : 56;
    const h = nextOpen ? Math.min(560, window.innerHeight * 0.84) : 56;
    setPos((prev) => {
      if (nextOpen) {
        return clampPosition(prev.x - (w - 56), prev.y - (h - 56), w, h);
      }
      return clampPosition(prev.x + (400 - 56), prev.y + (560 - 56), 56, 56);
    });
    setOpen(nextOpen);
  };

  const startDrag = (
    e: ReactPointerEvent,
    width: number,
    height: number,
    onClickNoDrag?: () => void
  ) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button[data-no-drag="true"], a')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = ev.clientX - dragRef.current.startX;
      const dy = ev.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragRef.current.moved = true;
      }
      setPos(
        clampPosition(dragRef.current.originX + dx, dragRef.current.originY + dy, width, height)
      );
    };

    const handleUp = () => {
      const moved = dragRef.current.moved;
      dragRef.current.active = false;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      if (!moved && onClickNoDrag) {
        onClickNoDrag();
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleSend = async (e?: FormEvent, overridePrompt?: string) => {
    e?.preventDefault();
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập hoặc đăng ký để trò chuyện với Trợ lý AI.',
      });
      return;
    }
    if (!selectedTask) {
      showToast('Vui lòng chọn tác vụ trước khi đặt câu hỏi.', 'warning');
      return;
    }
    const content = (overridePrompt ?? input).trim();
    if (!content || sending) return;

    if (!overridePrompt) setInput('');
    setSending(true);
    setMessages((prev) => [...prev, { role: 'User', content }]);

    try {
      const res = await aiService.sendMessage({
        userId: user.id,
        conversationId,
        mode: selectedTask.mode,
        content,
        courseId: routeConfig.courseId ?? null,
        lessonId: routeConfig.lessonId ?? null,
        problemId: routeConfig.problemId ?? null,
        languageId: workspaceCtx.languageId ?? null,
        codeSnapshot: workspaceCtx.codeSnapshot ?? null,
      });
      setConversationId(res.conversation.id);
      setMessages((prev) => [...prev, { role: 'Assistant', content: res.assistantMessage.content }]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gửi câu hỏi AI.', 'error');
    } finally {
      setSending(false);
    }
  };

  const panelW = typeof window !== 'undefined' ? Math.min(400, window.innerWidth - 16) : 400;
  const panelH = typeof window !== 'undefined' ? Math.min(560, window.innerHeight * 0.84) : 560;

  return (
    <div
      className="fixed z-40 print:hidden select-none"
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
    >
      {open ? (
        <div
          style={{ width: `${panelW}px`, height: `${panelH}px` }}
          className="rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-lg flex flex-col overflow-hidden"
        >
          {/* Draggable Header */}
          <div
            onPointerDown={(e) => startDrag(e, panelW, panelH)}
            className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#0F172A] text-white flex items-center justify-between gap-2 cursor-move touch-none"
            title="Kéo để di chuyển khung chat"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-7 w-7 rounded-[6px] bg-[#2563EB] flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4 text-white" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold truncate flex items-center gap-1.5">
                  <span>Trợ lý AI CodeLearn</span>
                  <GripHorizontal className="h-3.5 w-3.5 text-[#64748B]" />
                </p>
                <p className="text-[11px] text-[#94A3B8]">Kéo thanh tiêu đề để di chuyển</p>
              </div>
            </div>
            <IconButton
              data-no-drag="true"
              label="Đóng Trợ lý AI"
              size="sm"
              className="text-[#CBD5E1] hover:bg-[#1E293B] hover:text-white shrink-0"
              onClick={() => toggleOpen(false)}
            >
              <X className="h-4 w-4" />
            </IconButton>
          </div>

          {/* Context + Mandatory Task Selector */}
          <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#161E2E] space-y-2">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{routeConfig.contextLabel}</span>
            </div>

            {routeConfig.attachmentLabel && (
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                {routeConfig.attachmentLabel}
              </p>
            )}

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                Chọn tác vụ <span className="text-[#DC2626]">*</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {routeConfig.tasks.map((task) => {
                  const active = selectedTaskId === task.id;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setSelectedTaskId(task.id)}
                      className={cn(
                        'px-2.5 py-1 rounded-full text-[11.5px] font-medium border transition-colors',
                        active
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white dark:bg-[#111827] text-[#334155] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155] hover:border-[#2563EB]'
                      )}
                    >
                      {task.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-[13px] select-text">
            {messages.length === 0 ? (
              !selectedTask ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6 space-y-2">
                  <Lock className="h-5 w-5 text-[#94A3B8]" />
                  <p className="text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1]">
                    Vui lòng chọn một tác vụ phía trên
                  </p>
                  <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                    Trợ lý AI sẽ dựa vào tác vụ bạn chọn và ngữ cảnh trang hiện tại để trả lời chính xác.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 py-1">
                  <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                    Gợi ý câu hỏi nhanh cho tác vụ <strong>{selectedTask.label}</strong>:
                  </p>
                  <div className="space-y-1.5">
                    {selectedTask.quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void handleSend(undefined, prompt)}
                        className="w-full text-left p-2.5 rounded-[8px] border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#161E2E] hover:border-[#2563EB] text-[12.5px] text-[#334155] dark:text-[#CBD5E1] transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'p-3 rounded-[8px]',
                    m.role === 'User'
                      ? 'bg-[#0F172A] text-white ml-6'
                      : 'bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F1F5F9] mr-3'
                  )}
                >
                  <MarkdownRenderer content={m.content} className="text-[13px]" />
                </div>
              ))
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => void handleSend(e)}
            className="p-3 border-t border-[#E2E8F0] dark:border-[#1F2937] flex items-end gap-2 bg-white dark:bg-[#111827]"
          >
            <Textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!selectedTask || sending}
              placeholder={
                selectedTask
                  ? selectedTask.placeholder
                  : 'Chọn tác vụ phía trên để mở khóa ô nhập câu hỏi...'
              }
              className="flex-1 text-[13px]"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
            />
            <Button
              type="submit"
              size="md"
              loading={sending}
              disabled={!selectedTask || !input.trim()}
              aria-label="Gửi câu hỏi"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          aria-label="Mở Trợ lý AI CodeLearn"
          title="Nhấn để mở hoặc kéo để di chuyển"
          onPointerDown={(e) => startDrag(e, 56, 56, () => toggleOpen(true))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleOpen(true);
            }
          }}
          className="h-14 w-14 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-transform hover:scale-105"
        >
          <Bot className="h-6 w-6" />
        </div>
      )}
    </div>
  );
}
