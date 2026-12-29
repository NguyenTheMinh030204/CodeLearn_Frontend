import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { GripHorizontal, History, RotateCcw, Send, Sparkles, Square, Trash2, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { useAiContext } from '@/app/providers/AiContextProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { aiService } from '@/services';
import type { AiConversation, AiMode } from '@/shared/types/ai-badge.types';
import { formatDateTime } from '@/shared/utils/format';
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
  const [showGreeting, setShowGreeting] = useState(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('codelearn_ai_greeting_dismissed') !== '1';
  });
  const [showHistory, setShowHistory] = useState(false);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [selectedMode, setSelectedMode] = useState<AiMode | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'User' | 'Assistant'; content: string }>>(
    []
  );
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingIndex, setStreamingIndex] = useState<number | null>(null);
  const hydratedUserRef = useRef<string | null>(null);
  const hasUserDraggedRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingQueueRef = useRef('');
  const dripTimerRef = useRef<number | null>(null);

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

  const dismissGreeting = () => {
    setShowGreeting(false);
    try {
      sessionStorage.setItem('codelearn_ai_greeting_dismissed', '1');
    } catch {
      // Bỏ qua nếu sessionStorage bị giới hạn.
    }
  };

  useEffect(() => {
    if (!showGreeting || open) return;
    const timer = window.setTimeout(() => dismissGreeting(), 4500);
    return () => window.clearTimeout(timer);
  }, [showGreeting, open]);

  // Ẩn popup lời chào ở các trang danh sách/IDE có nút thao tác hoặc ô nhập nằm góc phải dưới.
  const suppressGreetingOnRoute =
    location.pathname.startsWith('/app/problems') ||
    location.pathname === ROUTES.CLIENT.LEADERBOARD ||
    location.pathname === ROUTES.CLIENT.SUBMISSIONS;

  useEffect(() => {
    const syncPosition = () => {
      const w = open ? Math.min(400, window.innerWidth - 16) : 56;
      const h = open ? Math.min(540, window.innerHeight * 0.84) : 56;
      if (!open && !hasUserDraggedRef.current) {
        setPos(clampPosition(window.innerWidth - 80, window.innerHeight - 92, w, h));
        return;
      }
      setPos((prev) => clampPosition(prev.x, prev.y, w, h));
    };
    syncPosition();
    window.addEventListener('resize', syncPosition);
    return () => window.removeEventListener('resize', syncPosition);
  }, [open]);

  // Tự khôi phục cuộc hội thoại gần nhất khi người dùng mở widget lần đầu trong phiên.
  useEffect(() => {
    if (!open || !user) return;
    if (hydratedUserRef.current === user.id) return;
    hydratedUserRef.current = user.id;

    let active = true;
    void (async () => {
      setLoadingHistory(true);
      try {
        const list = await aiService.getConversations(user.id);
        if (!active) return;
        setConversations(list);
        if (list.length > 0 && !conversationId) {
          const latest = list[0];
          const historyMsgs = await aiService.getMessages(latest.id, user.id);
          if (!active) return;
          setConversationId(latest.id);
          setMessages(
            historyMsgs
              .filter((m) => m.role === 'User' || m.role === 'Assistant')
              .map((m) => ({ role: m.role as 'User' | 'Assistant', content: m.content }))
          );
        }
      } catch {
        // Bỏ qua lỗi khôi phục ngầm để không làm gián đoạn thao tác mở chat
      } finally {
        if (active) setLoadingHistory(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [open, user, conversationId]);

  useEffect(() => {
    if (open && !showHistory) {
      messagesEndRef.current?.scrollIntoView({ behavior: streamingIndex !== null ? 'auto' : 'smooth' });
    }
  }, [messages, open, showHistory, streamingIndex]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (dripTimerRef.current !== null) {
        window.clearInterval(dripTimerRef.current);
      }
    };
  }, []);

  const stopDripTimer = () => {
    if (dripTimerRef.current !== null) {
      window.clearInterval(dripTimerRef.current);
      dripTimerRef.current = null;
    }
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    pendingQueueRef.current = '';
    stopDripTimer();
    setStreamingIndex(null);
    setSending(false);
  };

  const toggleOpen = (nextOpen: boolean) => {
    const w = nextOpen ? Math.min(400, window.innerWidth - 16) : 56;
    const h = nextOpen ? Math.min(540, window.innerHeight * 0.84) : 56;
    setPos((prev) => {
      if (nextOpen) {
        return clampPosition(prev.x - (w - 56), prev.y - (h - 56), w, h);
      }
      return clampPosition(prev.x + (400 - 56), prev.y + (540 - 56), 56, 56);
    });
    if (nextOpen) dismissGreeting();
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
        hasUserDraggedRef.current = true;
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
    handleStopStreaming();
    setConversationId(undefined);
    setMessages([]);
    setSelectedMode(null);
    setShowHistory(false);
  };

  const handleToggleHistory = async () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next && user) {
      setLoadingHistory(true);
      try {
        const list = await aiService.getConversations(user.id);
        setConversations(list);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Không thể tải lịch sử chat.', 'error');
      } finally {
        setLoadingHistory(false);
      }
    }
  };

  const handleSelectConversation = async (conv: AiConversation) => {
    if (!user) return;
    setLoadingHistory(true);
    try {
      const list = await aiService.getMessages(conv.id, user.id);
      setConversationId(conv.id);
      setMessages(
        list
          .filter((m) => m.role === 'User' || m.role === 'Assistant')
          .map((m) => ({ role: m.role as 'User' | 'Assistant', content: m.content }))
      );
      setShowHistory(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể mở cuộc hội thoại.', 'error');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    try {
      await aiService.deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (conversationId === convId) {
        setConversationId(undefined);
        setMessages([]);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa cuộc hội thoại.', 'error');
    }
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
    pendingQueueRef.current = '';
    stopDripTimer();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let assistantMsgIndex = -1;
    setMessages((prev) => {
      assistantMsgIndex = prev.length + 1;
      return [
        ...prev,
        { role: 'User', content },
        { role: 'Assistant', content: '' },
      ];
    });
    setStreamingIndex(assistantMsgIndex);

    // Xả dần bộ đệm ký tự theo từng nhịp để chữ chạy đều mắt kể cả khi server gửi chunk lớn.
    const startDrip = () => {
      if (dripTimerRef.current !== null) return;
      dripTimerRef.current = window.setInterval(() => {
        const queued = pendingQueueRef.current;
        if (!queued) {
          stopDripTimer();
          return;
        }
        const step = queued.length > 120 ? 8 : queued.length > 40 ? 4 : 2;
        const slice = queued.slice(0, step);
        pendingQueueRef.current = queued.slice(step);
        setMessages((prev) => {
          if (prev.length === 0) return prev;
          const next = [...prev];
          const lastIdx = next.length - 1;
          if (next[lastIdx].role === 'Assistant') {
            next[lastIdx] = { ...next[lastIdx], content: next[lastIdx].content + slice };
          }
          return next;
        });
      }, 18);
    };

    try {
      const res = await aiService.sendMessageStream(
        {
          userId: user.id,
          conversationId,
          mode: effectiveMode,
          content,
          courseId: activeCourseId,
          lessonId: activeLessonId,
          problemId: activeProblemId,
          languageId: workspaceCtx.languageId ?? null,
          codeSnapshot: workspaceCtx.codeSnapshot ?? null,
          submissionId: workspaceCtx.submissionId ?? null,
        },
        {
          signal: controller.signal,
          onChunk: (delta) => {
            pendingQueueRef.current += delta;
            startDrip();
          },
        }
      );

      // Chờ xả nốt các ký tự còn lại trong hàng đợi để hiệu ứng chạy chữ kết thúc tự nhiên.
      while (pendingQueueRef.current.length > 0 && !controller.signal.aborted) {
        await new Promise((resolve) => window.setTimeout(resolve, 24));
      }
      stopDripTimer();

      if (res) {
        setConversationId(res.conversation.id);
        setMessages((prev) => {
          if (prev.length === 0) return prev;
          const next = [...prev];
          const lastIdx = next.length - 1;
          if (next[lastIdx].role === 'Assistant') {
            next[lastIdx] = { ...next[lastIdx], content: res.assistantMessage.content };
          }
          return next;
        });
        setConversations((prev) => [
          res.conversation,
          ...prev.filter((c) => c.id !== res.conversation.id),
        ]);
      }
    } catch (err) {
      stopDripTimer();
      pendingQueueRef.current = '';
      if (controller.signal.aborted) {
        return;
      }
      setMessages((prev) => prev.slice(0, -2));
      if (!overridePrompt) setInput(content);
      showToast(err instanceof Error ? err.message : 'Không thể gửi câu hỏi AI.', 'error');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setStreamingIndex(null);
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
              {user && (
                <button
                  type="button"
                  data-no-drag="true"
                  aria-label="Lịch sử trò chuyện"
                  title="Lịch sử trò chuyện"
                  onClick={() => void handleToggleHistory()}
                  className={cn(
                    'h-8 w-8 rounded-[6px] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0',
                    showHistory
                      ? 'bg-[#6D28D9] text-white'
                      : 'text-[#E9D5FF] hover:bg-[#362666] hover:text-white'
                  )}
                >
                  <History className="h-4 w-4" />
                </button>
              )}
              {(messages.length > 0 || showHistory) && (
                <button
                  type="button"
                  data-no-drag="true"
                  aria-label="Cuộc trò chuyện mới"
                  title="Cuộc trò chuyện mới"
                  onClick={handleNewConversation}
                  className="h-8 w-8 rounded-[6px] inline-flex items-center justify-center text-[#E9D5FF] hover:bg-[#362666] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                data-no-drag="true"
                aria-label="Đóng Trợ lý AI"
                title="Đóng Trợ lý AI"
                onClick={() => toggleOpen(false)}
                className="h-8 w-8 rounded-[6px] inline-flex items-center justify-center text-[#E9D5FF] hover:bg-[#362666] hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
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

          {(workspaceCtx.problemTitle || workspaceCtx.lessonTitle) && (
            <div className="px-3 py-1.5 border-b border-[#E5E1EF] dark:border-[#362666] bg-[#F5F3FF] dark:bg-[#2E1F59] text-[11.5px] text-[#5B21B6] dark:text-[#DDD6FE] truncate">
              Ngữ cảnh:{' '}
              <span className="font-semibold">
                {workspaceCtx.problemTitle
                  ? `${workspaceCtx.problemCode ? `${workspaceCtx.problemCode} — ` : ''}${workspaceCtx.problemTitle}`
                  : workspaceCtx.lessonTitle}
              </span>
              {workspaceCtx.submitStatus ? ` (${workspaceCtx.submitStatus})` : ''}
            </div>
          )}

          {/* Messages / History Area */}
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
            {showHistory ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-semibold text-[#171329] dark:text-[#F8FAFC]">
                    Lịch sử trò chuyện
                  </p>
                  <button
                    type="button"
                    onClick={handleNewConversation}
                    className="text-[11.5px] font-medium text-[#6D28D9] dark:text-[#C084FC] hover:underline"
                  >
                    + Đoạn chat mới
                  </button>
                </div>

                {loadingHistory ? (
                  <p className="text-[12px] text-[#625B75] dark:text-[#B4ACC9] py-4 text-center">
                    Đang tải lịch sử...
                  </p>
                ) : conversations.length === 0 ? (
                  <p className="text-[12px] text-[#625B75] dark:text-[#B4ACC9] py-4 text-center">
                    Chưa có cuộc hội thoại nào.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {conversations.map((conv) => (
                      <div
                        key={conv.id}
                        className={cn(
                          'flex items-center justify-between gap-2 p-2.5 rounded-[8px] border transition-colors',
                          conv.id === conversationId
                            ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-[#2E1F59]'
                            : 'border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] hover:border-[#6D28D9]'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => void handleSelectConversation(conv)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <p className="text-[12.5px] font-medium text-[#171329] dark:text-[#F8FAFC] truncate">
                            {conv.title}
                          </p>
                          <p className="text-[11px] text-[#625B75] dark:text-[#B4ACC9] mt-0.5">
                            {conv.mode} · {formatDateTime(conv.updatedAt)}
                          </p>
                        </button>
                        <IconButton
                          label="Xóa cuộc hội thoại"
                          size="sm"
                          className="text-[#625B75] hover:text-[#DC2626] shrink-0"
                          onClick={() => void handleDeleteConversation(conv.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </IconButton>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : messages.length === 0 ? (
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
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] ml-6'
                      : 'bg-[var(--color-surface-soft)] border border-[var(--color-hairline)] text-[var(--color-ink)] mr-3'
                  )}
                >
                  {m.role === 'User' ? (
                    <p className="text-[13px] text-white whitespace-pre-wrap break-words leading-relaxed">
                      {m.content}
                    </p>
                  ) : m.content.length === 0 && streamingIndex === idx ? (
                    <div className="flex items-center gap-1.5 text-[12.5px] text-[var(--color-stone)] py-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] animate-bounce [animation-delay:-0.2s]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] animate-bounce [animation-delay:-0.1s]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] animate-bounce" />
                      <span className="ml-1">Đang suy nghĩ...</span>
                    </div>
                  ) : (
                    <div>
                      <MarkdownRenderer content={m.content} className="text-[13px]" />
                      {streamingIndex === idx && (
                        <span
                          aria-hidden="true"
                          className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[var(--color-primary)] animate-pulse rounded-[1px]"
                        />
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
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
            {sending ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleStopStreaming}
                aria-label="Dừng trả lời"
                title="Dừng trả lời"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="md"
                disabled={!input.trim()}
                aria-label="Gửi câu hỏi"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </form>
        </div>
      ) : (
        <div className="relative">
          {showGreeting && !suppressGreetingOnRoute && (
            <div className="absolute bottom-16 right-0 w-60 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-3 shadow-lg text-[12.5px] text-[var(--color-ink)]">
              <button
                type="button"
                data-no-drag="true"
                aria-label="Ẩn lời chào"
                onClick={dismissGreeting}
                className="absolute top-2 right-2 p-0.5 rounded text-[var(--color-stone)] hover:text-[var(--color-ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <div className="pr-5">
                <p className="font-semibold">Xin chào! 👋</p>
                <p className="text-[var(--color-stone)] mt-0.5 leading-snug">
                  Bạn cần mình hỗ trợ gì không?
                </p>
              </div>
            </div>
          )}

          <div className="relative h-14 w-14">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-[var(--color-primary)]/60 bg-[var(--color-primary)]/15 ai-halo-ring"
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
              className="relative h-14 w-14 rounded-full bg-[#1A1033] hover:bg-[#241747] border-2 border-[var(--color-primary)] text-white shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-transform hover:scale-105 p-1"
            >
              <AiRobotMascot className="h-11 w-11" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
