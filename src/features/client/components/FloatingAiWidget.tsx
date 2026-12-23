import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { GripHorizontal, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { useAiContext } from '@/app/providers/AiContextProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { aiService } from '@/services';
import type { AiMode } from '@/shared/types/ai-badge.types';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { IconButton } from '@/shared/components/ui/IconButton';
import { Textarea } from '@/shared/components/ui/Textarea';
import { cn } from '@/shared/utils/cn';

const GLOBAL_QUICK_PROMPTS = [
  'Tư vấn lộ trình học lập trình phù hợp trên CodeLearn.',
  'Giải thích khái niệm lập trình hoặc cấu trúc dữ liệu mình đang hỏi.',
  'Kiểm tra giúp mình lỗi tiềm ẩn hoặc cách tối ưu đoạn code.',
];

function AiRobotMascot({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="botBodyGrad" x1="12" y1="14" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9D5FF" />
        </linearGradient>
        <linearGradient id="botVisorGrad" x1="16" y1="22" x2="48" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A1033" />
          <stop offset="100%" stopColor="#3B1D7A" />
        </linearGradient>
      </defs>
      {/* Antenna */}
      <line x1="32" y1="7" x2="32" y2="14" stroke="#C084FC" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="6" r="3.5" fill="#A855F7" stroke="#FFFFFF" strokeWidth="1.5" />
      {/* Side Ears */}
      <rect x="7" y="25" width="7" height="14" rx="3.5" fill="#7C3AED" />
      <rect x="50" y="25" width="7" height="14" rx="3.5" fill="#7C3AED" />
      {/* Robot Head */}
      <rect x="12" y="14" width="40" height="34" rx="14" fill="url(#botBodyGrad)" stroke="#C4B5FD" strokeWidth="1.5" />
      {/* Visor */}
      <rect x="17" y="21" width="30" height="19" rx="8" fill="url(#botVisorGrad)" />
      {/* Friendly Eyes */}
      <ellipse cx="25.5" cy="30.5" rx="2.6" ry="3.4" fill="#E9D5FF" />
      <ellipse cx="38.5" cy="30.5" rx="2.6" ry="3.4" fill="#E9D5FF" />
      <circle cx="26.2" cy="29.3" r="0.9" fill="#FFFFFF" />
      <circle cx="39.2" cy="29.3" r="0.9" fill="#FFFFFF" />
      {/* Smile */}
      <path d="M28.5 35.2C29.8 36.8 34.2 36.8 35.5 35.2" stroke="#C084FC" strokeWidth="1.8" strokeLinecap="round" />
      {/* Subtle Collar */}
      <rect x="22" y="50" width="20" height="7" rx="3.5" fill="#6D28D9" />
    </svg>
  );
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
  const { user } = useAuth();
  const { context: workspaceCtx } = useAiContext();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(true);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [selectedMode, setSelectedMode] = useState<AiMode | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'User' | 'Assistant'; content: string }>>(
    []
  );
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const isHiddenRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/app/contests') ||
    [
      ROUTES.LOGIN,
      ROUTES.REGISTER,
      ROUTES.VERIFY_EMAIL,
      ROUTES.FORGOT_PASSWORD,
      ROUTES.RESET_PASSWORD,
    ].some((route) => location.pathname === route);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    return {
      x: Math.max(16, window.innerWidth - 80),
      y: Math.max(88, window.innerHeight - 92),
    };
  });

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });

  // Tự lấy ngữ cảnh trang hiện tại nếu có, không khóa chatbot vào một màn hình cố định
  const courseMatch = location.pathname.match(/^\/app\/courses\/([^/]+)/);
  const lessonMatch = location.pathname.match(/^\/app\/lessons\/([^/]+)/);
  const problemMatch = location.pathname.match(/^\/app\/problems\/([^/]+)/);

  const activeCourseId = courseMatch?.[1] ?? null;
  const activeLessonId = workspaceCtx.lessonId ?? lessonMatch?.[1] ?? null;
  const activeProblemId = workspaceCtx.problemId ?? problemMatch?.[1] ?? null;
  const defaultMode: AiMode = activeProblemId ? 'Hint' : activeLessonId ? 'LessonQA' : 'Tutor';
  const effectiveMode: AiMode = selectedMode ?? defaultMode;

  const availableModes: Array<{ value: AiMode; label: string }> = activeProblemId
    ? [
        { value: 'Hint', label: 'Gợi ý' },
        { value: 'ExplainCode', label: 'Giải thích' },
        { value: 'DebugAssistant', label: 'Gỡ lỗi' },
        { value: 'CodeReview', label: 'Review' },
      ]
    : activeLessonId
      ? [
          { value: 'LessonQA', label: 'Hỏi bài học' },
          { value: 'Tutor', label: 'Gia sư' },
        ]
      : [{ value: 'Tutor', label: 'Gia sư' }];

  useEffect(() => {
    const handleResize = () => {
      const w = open ? Math.min(400, window.innerWidth - 16) : 56;
      const h = open ? Math.min(540, window.innerHeight * 0.84) : 56;
      setPos((prev) => clampPosition(prev.x, prev.y, w, h));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [open]);

  const toggleOpen = (nextOpen: boolean) => {
    const w = nextOpen ? Math.min(400, window.innerWidth - 16) : 56;
    const h = nextOpen ? Math.min(540, window.innerHeight * 0.84) : 56;
    setPos((prev) => {
      if (nextOpen) {
        return clampPosition(prev.x - (w - 56), prev.y - (h - 56), w, h);
      }
      return clampPosition(prev.x + (400 - 56), prev.y + (540 - 56), 56, 56);
    });
    if (nextOpen) setShowGreeting(false);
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

  const handleNewConversation = () => {
    setConversationId(undefined);
    setMessages([]);
    setSelectedMode(null);
  };

  const handleSend = async (e?: FormEvent, overridePrompt?: string) => {
    e?.preventDefault();
    const content = (overridePrompt ?? input).trim();
    if (!content || sending) return;
    if (!user) {
      showToast('Vui lòng đăng nhập để sử dụng Trợ lý AI.', 'error');
      return;
    }

    if (!overridePrompt) setInput('');
    setSending(true);
    setMessages((prev) => [...prev, { role: 'User', content }]);

    try {
      const res = await aiService.sendMessage({
        userId: user.id,
        conversationId,
        mode: effectiveMode,
        content,
        courseId: activeCourseId,
        lessonId: activeLessonId,
        problemId: activeProblemId,
        languageId: workspaceCtx.languageId ?? null,
        codeSnapshot: workspaceCtx.codeSnapshot ?? null,
      });
      setConversationId(res.conversation.id);
      setMessages((prev) => [...prev, { role: 'Assistant', content: res.assistantMessage.content }]);
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      if (!overridePrompt) setInput(content);
      showToast(err instanceof Error ? err.message : 'Không thể gửi câu hỏi AI.', 'error');
    } finally {
      setSending(false);
    }
  };

  const panelW = typeof window !== 'undefined' ? Math.min(400, window.innerWidth - 16) : 400;
  const panelH = typeof window !== 'undefined' ? Math.min(540, window.innerHeight * 0.84) : 540;

  if (isHiddenRoute) {
    return null;
  }

  return (
    <div
      className="fixed z-40 print:hidden select-none"
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
    >
      {open ? (
        <div
          style={{ width: `${panelW}px`, height: `${panelH}px` }}
          className="rounded-[14px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] shadow-xl flex flex-col overflow-hidden"
        >
          {/* Draggable Midnight Navy Header */}
          <div
            onPointerDown={(e) => startDrag(e, panelW, panelH)}
            className="px-4 py-3 border-b border-[#362666] bg-[#1A1033] text-white flex items-center justify-between gap-2 cursor-move touch-none"
            title="Kéo để di chuyển khung chat"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-8 w-8 rounded-[8px] bg-[#241747] border border-[#4C1D95] flex items-center justify-center shrink-0 p-0.5">
                <AiRobotMascot className="h-7 w-7" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold truncate flex items-center gap-1.5">
                  <span>Trợ lý AI CodeLearn</span>
                  <GripHorizontal className="h-3.5 w-3.5 text-[#9E95B8]" />
                </p>
                <p className="text-[11px] text-[#C4B5FD]">Hỗ trợ học tập & lập trình 24/7</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <IconButton
                  data-no-drag="true"
                  label="Cuộc trò chuyện mới"
                  size="sm"
                  className="text-[#D8D2E8] hover:bg-[#241747] hover:text-white shrink-0"
                  onClick={handleNewConversation}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </IconButton>
              )}
              <IconButton
                data-no-drag="true"
                label="Đóng Trợ lý AI"
                size="sm"
                className="text-[#D8D2E8] hover:bg-[#241747] hover:text-white shrink-0"
                onClick={() => toggleOpen(false)}
              >
                <X className="h-4 w-4" />
              </IconButton>
            </div>
          </div>

          {availableModes.length > 1 && (
            <div className="px-3 py-2 border-b border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] flex items-center gap-1.5 overflow-x-auto">
              {availableModes.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setSelectedMode(m.value)}
                  className={cn(
                    'px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium whitespace-nowrap transition-colors',
                    effectiveMode === m.value
                      ? 'bg-[#6D28D9] text-white'
                      : 'bg-white dark:bg-[#241747] text-[#625B75] dark:text-[#B4ACC9] border border-[#E5E1EF] dark:border-[#362666] hover:border-[#6D28D9]'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          {/* Messages Area */}
          <div
            className="flex-1 overflow-y-auto p-3.5 space-y-3 text-[13px] select-text"
            onClick={(e) => {
              const anchor = (e.target as HTMLElement).closest('a');
              const href = anchor?.getAttribute('href');
              if (href && href.startsWith('/app/')) {
                e.preventDefault();
                navigate(href);
              }
            }}
          >
            {messages.length === 0 ? (
              <div className="space-y-3 py-1">
                <div className="p-3 rounded-[10px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F5F3FF] dark:bg-[#2E1F59] text-[#171329] dark:text-[#F8FAFC] space-y-1">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6D28D9] dark:text-[#C084FC]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>Xin chào! Bạn cần mình hỗ trợ gì hôm nay?</span>
                  </div>
                  <p className="text-[12px] text-[#625B75] dark:text-[#B4ACC9]">
                    Bạn có thể hỏi bất kỳ kiến thức lập trình, lộ trình học hoặc debug code.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11.5px] font-medium text-[#625B75] dark:text-[#B4ACC9]">
                    Gợi ý nhanh:
                  </p>
                  {GLOBAL_QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSend(undefined, prompt)}
                      className="w-full text-left p-2.5 rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] hover:border-[#6D28D9] dark:hover:border-[#A855F7] text-[12.5px] text-[#171329] dark:text-[#E5E1EF] transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'p-3 rounded-[10px]',
                    m.role === 'User'
                      ? 'bg-[#6D28D9] text-white ml-6'
                      : 'bg-[#F8FAFC] dark:bg-[#1A1033] border border-[#E5E1EF] dark:border-[#362666] text-[#171329] dark:text-[#F8FAFC] mr-3'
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
            className="p-3 border-t border-[#E5E1EF] dark:border-[#362666] flex items-end gap-2 bg-white dark:bg-[#241747]"
          >
            <Textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder="Nhập câu hỏi cho Trợ lý AI..."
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
              disabled={!input.trim()}
              aria-label="Gửi câu hỏi"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      ) : (
        <div className="relative">
          {showGreeting && (
            <div className="absolute bottom-16 right-0 w-60 rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-3 shadow-lg text-[12.5px] text-[#171329] dark:text-[#F8FAFC]">
              <button
                type="button"
                data-no-drag="true"
                aria-label="Ẩn lời chào"
                onClick={() => setShowGreeting(false)}
                className="absolute top-2 right-2 p-0.5 rounded text-[#625B75] hover:text-[#171329] dark:text-[#B4ACC9] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <div className="pr-5">
                <p className="font-semibold">Xin chào! 👋</p>
                <p className="text-[#625B75] dark:text-[#D8D2E8] mt-0.5 leading-snug">
                  Bạn cần mình hỗ trợ gì không?
                </p>
              </div>
            </div>
          )}

          <div className="relative h-14 w-14">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-[#A855F7]/70 bg-[#7C3AED]/15 ai-halo-ring"
            />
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
              className="relative h-14 w-14 rounded-full bg-[#1A1033] hover:bg-[#241747] border-2 border-[#7C3AED] text-white shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-transform hover:scale-105 p-1"
            >
              <AiRobotMascot className="h-11 w-11" />
              <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-[#DC2626] border-2 border-white dark:border-[#1A1033]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
