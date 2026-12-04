import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Bot, GripHorizontal, Maximize2, Send, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { aiService } from '@/services';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { IconButton } from '@/shared/components/ui/IconButton';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { AiMode } from '@/shared/types/ai-badge.types';
import { cn } from '@/shared/utils/cn';

const AI_MODES: Array<{ value: AiMode; label: string }> = [
  { value: 'Tutor', label: 'Gia sư kiến thức' },
  { value: 'ExplainCode', label: 'Giải thích mã nguồn' },
  { value: 'DebugAssistant', label: 'Hỗ trợ gỡ lỗi' },
  { value: 'Hint', label: 'Gợi ý hướng giải' },
  { value: 'CodeReview', label: 'Đánh giá mã nguồn' },
  { value: 'LessonQA', label: 'Hỏi đáp bài học' },
];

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
  const { showToast } = useToast();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AiMode>('Tutor');
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<Array<{ role: 'User' | 'Assistant'; content: string }>>([]);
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

  useEffect(() => {
    const handleResize = () => {
      const w = open ? Math.min(390, window.innerWidth - 16) : 56;
      const h = open ? Math.min(520, window.innerHeight * 0.82) : 56;
      setPos((prev) => clampPosition(prev.x, prev.y, w, h));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [open]);

  // Ensure panel fits inside viewport when toggled open/closed
  const toggleOpen = (nextOpen: boolean) => {
    const w = nextOpen ? Math.min(390, window.innerWidth - 16) : 56;
    const h = nextOpen ? Math.min(520, window.innerHeight * 0.82) : 56;
    setPos((prev) => {
      if (nextOpen) {
        return clampPosition(prev.x - (w - 56), prev.y - (h - 56), w, h);
      }
      return clampPosition(prev.x + (390 - 56), prev.y + (520 - 56), 56, 56);
    });
    setOpen(nextOpen);
  };

  const startDrag = (e: ReactPointerEvent, width: number, height: number, onClickNoDrag?: () => void) => {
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
      setPos(clampPosition(dragRef.current.originX + dx, dragRef.current.originY + dy, width, height));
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

  // Hide on full AI Assistant page to avoid duplication
  if (!user || location.pathname === ROUTES.CLIENT.AI_ASSISTANT) return null;

  const handleSend = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = input.trim();
    if (!content || sending) return;

    setInput('');
    setSending(true);
    setMessages((prev) => [...prev, { role: 'User', content }]);

    try {
      const res = await aiService.sendMessage({
        userId: user.id,
        conversationId,
        mode,
        content,
      });
      setConversationId(res.conversation.id);
      setMessages((prev) => [...prev, { role: 'Assistant', content: res.assistantMessage.content }]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gửi câu hỏi AI.', 'error');
    } finally {
      setSending(false);
    }
  };

  const panelW = typeof window !== 'undefined' ? Math.min(390, window.innerWidth - 16) : 390;
  const panelH = typeof window !== 'undefined' ? Math.min(520, window.innerHeight * 0.82) : 520;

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
            <div className="flex items-center gap-1 shrink-0">
              <Link
                to={ROUTES.CLIENT.AI_ASSISTANT}
                onClick={() => toggleOpen(false)}
                title="Mở toàn màn hình"
                aria-label="Mở trang Trợ lý AI đầy đủ"
                className="p-1.5 rounded-[6px] text-[#CBD5E1] hover:bg-[#1E293B] hover:text-white transition-colors"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
              <IconButton
                data-no-drag="true"
                label="Đóng Trợ lý AI"
                size="sm"
                className="text-[#CBD5E1] hover:bg-[#1E293B] hover:text-white"
                onClick={() => toggleOpen(false)}
              >
                <X className="h-4 w-4" />
              </IconButton>
            </div>
          </div>

          {/* Mode bar */}
          <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#161E2E] flex items-center justify-between gap-2">
            <Select
              value={mode}
              onChange={(e) => setMode(e.target.value as AiMode)}
              options={AI_MODES}
              aria-label="Chọn chế độ AI"
              className="flex-1"
            />
            <Badge tone="neutral">Demo</Badge>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-[13px] select-text">
            {messages.length === 0 ? (
              <div className="space-y-3 py-4">
                <p className="text-[13px] text-[#64748B] text-center">
                  Đặt câu hỏi về bài học, lỗi code hoặc thuật toán bạn đang luyện tập.
                </p>
                <div className="space-y-1.5">
                  {[
                    'Giải thích độ phức tạp Big-O của tìm kiếm nhị phân.',
                    'Tại sao vòng lặp for của mình bị lệch 1 phần tử?',
                    'Phân biệt INNER JOIN và LEFT JOIN trong PostgreSQL.',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setInput(prompt)}
                      className="w-full text-left p-2.5 rounded-[8px] border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#161E2E] hover:border-[#2563EB] text-[12.5px] text-[#334155] dark:text-[#CBD5E1] transition-colors"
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
                    'p-3 rounded-[8px]',
                    m.role === 'User'
                      ? 'bg-[#2563EB] text-white ml-6'
                      : 'bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F1F5F9] mr-4'
                  )}
                >
                  {m.role === 'User' ? (
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  ) : (
                    <MarkdownRenderer content={m.content} className="text-[13px]" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="p-3 border-t border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] flex items-end gap-2"
          >
            <Textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi..."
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
              size="sm"
              loading={sending}
              disabled={!input.trim()}
              aria-label="Gửi câu hỏi"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onPointerDown={(e) => startDrag(e, 56, 56, () => toggleOpen(true))}
          aria-label="Mở hoặc kéo Trợ lý AI CodeLearn"
          title="Bấm để mở • Kéo để di chuyển"
          className="h-14 w-14 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-lg border-2 border-[#60A5FA]/50 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-transform hover:scale-105"
        >
          <Bot className="h-8 w-8 pointer-events-none" />
        </button>
      )}
    </div>
  );
}
