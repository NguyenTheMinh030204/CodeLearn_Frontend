import { useEffect, useState } from 'react';
import { BookOpen, History, Plus, Send } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { aiService } from '@/services';
import { CodeBlock } from '@/shared/components/data-display/CodeBlock';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { AiConversation, AiMessage, AiMode } from '@/shared/types/ai-badge.types';
import { cn } from '@/shared/utils/cn';
import { formatRelativeTime } from '@/shared/utils/format';

const AI_MODE_LABELS: Record<AiMode, string> = {
  Tutor: 'Gia sư kiến thức',
  ExplainCode: 'Giải thích mã nguồn',
  DebugAssistant: 'Hỗ trợ gỡ lỗi',
  Hint: 'Gợi ý hướng giải',
  CodeReview: 'Đánh giá mã nguồn',
  LessonQA: 'Hỏi đáp bài học (RAG)',
};

const STARTER_PROMPTS: Array<{ mode: AiMode; text: string }> = [
  { mode: 'Tutor', text: 'Giải thích sự khác nhau giữa Stack và Queue kèm ví dụ thực tế.' },
  { mode: 'Hint', text: 'Gợi ý hướng giải bài Two Sum với độ phức tạp O(n).' },
  { mode: 'DebugAssistant', text: 'Tại sao vòng lặp của mình bị lỗi vượt quá chỉ số mảng?' },
  { mode: 'CodeReview', text: 'Đánh giá cấu trúc và cách đặt tên cho hàm tìm kiếm nhị phân.' },
];

export function AiAssistantPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState('');

  const [mode, setMode] = useState<AiMode>('Tutor');
  const [input, setInput] = useState('');
  const [codeSnapshot, setCodeSnapshot] = useState('');
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const loadConversations = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const list = await aiService.getConversations(user.id);
      setConversations(list);
      if (list.length > 0 && !selectedConvId) {
        setSelectedConvId(list[0].id);
        setMode(list[0].mode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách hội thoại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConversations();
  }, [user?.id]);

  useEffect(() => {
    if (!user || !selectedConvId) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMessages(true);
    aiService
      .getMessages(selectedConvId, user.id)
      .then((msgs) => {
        if (active) setMessages(msgs);
      })
      .catch((err) => {
        if (active) showToast(err instanceof Error ? err.message : 'Lỗi tải tin nhắn.', 'error');
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });
    return () => {
      active = false;
    };
  }, [selectedConvId, user?.id]);

  const handleNewConversation = () => {
    setSelectedConvId(null);
    setMessages([]);
    setInput('');
    setCodeSnapshot('');
  };

  const handleSend = async () => {
    if (!user || !input.trim() || sending) return;
    setSending(true);
    try {
      const res = await aiService.sendMessage({
        userId: user.id,
        conversationId: selectedConvId,
        mode,
        content: input,
        codeSnapshot: codeSnapshot.trim() ? codeSnapshot : null,
      });
      setInput('');
      setCodeSnapshot('');
      setShowCodeBox(false);

      if (!selectedConvId) {
        setSelectedConvId(res.conversation.id);
        setConversations((prev) => [res.conversation, ...prev]);
      } else {
        setConversations((prev) =>
          prev.map((c) => (c.id === res.conversation.id ? res.conversation : c))
        );
      }
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gửi câu hỏi.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadConversations} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trợ lý AI học tập"
        description="Công cụ hỗ trợ giải thích kiến thức, gỡ lỗi, gợi ý hướng giải và đánh giá mã nguồn (phản hồi mô phỏng cục bộ)."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<History className="h-4 w-4" />}
              onClick={() => setMobileHistoryOpen((p) => !p)}
              className="lg:hidden"
            >
              {mobileHistoryOpen ? 'Ẩn lịch sử' : `Lịch sử (${conversations.length})`}
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                handleNewConversation();
                setMobileHistoryOpen(false);
              }}
            >
              Cuộc hội thoại mới
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Conversation list */}
        <Card
          padding="sm"
          className={cn(
            'lg:col-span-4 min-w-0 max-h-[320px] lg:max-h-[600px] overflow-y-auto space-y-2',
            mobileHistoryOpen ? 'block' : 'hidden lg:block'
          )}
        >
          <p className="px-2 py-1 text-[12px] font-semibold uppercase tracking-wider text-[#888888]">
            Lịch sử hội thoại ({conversations.length})
          </p>
          {conversations.length === 0 ? (
            <EmptyState title="Chưa có cuộc hội thoại" className="py-8" />
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => {
                const active = conv.id === selectedConvId;
                return (
                  <li key={conv.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(conv.id);
                        setMode(conv.mode);
                        setMobileHistoryOpen(false);
                      }}
                      className={cn(
                        'w-full text-left p-2.5 rounded-[6px] transition-colors border',
                        active
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white text-[#1C1C1E] border-transparent hover:bg-[#F7F7F7]'
                      )}
                    >
                      <p className="text-[13px] font-medium truncate">{conv.title}</p>
                      <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
                        <span className={active ? 'text-[#DBEAFE]' : 'text-[#5A5A5C]'}>
                          {AI_MODE_LABELS[conv.mode]}
                        </span>
                        <span className={active ? 'text-[#B3B3B3]' : 'text-[#888888]'}>
                          {formatRelativeTime(conv.updatedAt)}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Active chat area */}
        <Card padding="none" className="lg:col-span-8 min-w-0 flex flex-col h-[540px] sm:h-[600px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EDEDED] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#5A5A5C]">Chế độ:</span>
              <Select
                value={mode}
                onChange={(e) => setMode(e.target.value as AiMode)}
                options={Object.entries(AI_MODE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
                className="w-56"
                aria-label="Chọn chế độ AI"
              />
            </div>
            <Badge tone="neutral">Phản hồi Demo</Badge>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {loadingMessages ? (
              <p className="text-[13px] text-[#888888]">Đang tải nội dung hội thoại...</p>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-4">
                <div className="space-y-1">
                  <h2 className="text-[16px] font-semibold text-[#0A0A0A]">
                    Bắt đầu cuộc hội thoại học tập
                  </h2>
                  <p className="text-[13px] text-[#5A5A5C]">
                    Chọn một gợi ý nhanh bên dưới hoặc nhập câu hỏi của bạn.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full text-left">
                  {STARTER_PROMPTS.map((sp) => (
                    <button
                      key={sp.text}
                      type="button"
                      onClick={() => {
                        setMode(sp.mode);
                        setInput(sp.text);
                      }}
                      className="p-3 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] hover:border-[#0A0A0A] transition-colors text-[12px] text-[#1C1C1E]"
                    >
                      <span className="font-mono text-[10px] uppercase text-[#008C6B] block mb-1">
                        {AI_MODE_LABELS[sp.mode]}
                      </span>
                      {sp.text}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex flex-col gap-1.5 max-w-[85%]',
                    msg.role === 'User' ? 'ml-auto items-end' : 'mr-auto items-start'
                  )}
                >
                  <span className="text-[11px] font-medium text-[#888888]">
                    {msg.role === 'User' ? 'Bạn' : 'Trợ lý AI (Demo)'}
                  </span>
                  <div
                    className={cn(
                      'rounded-[8px] px-3.5 py-2.5 text-[14px] w-full',
                      msg.role === 'User'
                        ? 'bg-[#0A0A0A] text-white'
                        : 'bg-[#F7F7F7] border border-[#E5E5E5] text-[#1C1C1E]'
                    )}
                  >
                    {msg.role === 'User' ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <MarkdownRenderer content={msg.content} className="text-[14px]" />
                    )}
                    {msg.codeSnapshot && (
                      <div className="mt-2">
                        <CodeBlock code={msg.codeSnapshot} language="code" />
                      </div>
                    )}
                    {msg.referencedLessonTitle && (
                      <div className="mt-2 pt-2 border-t border-[#E5E5E5] flex items-center gap-1.5 text-[12px] text-[#008C6B]">
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        <span>Nguồn tham chiếu: {msg.referencedLessonTitle}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-3.5 border-t border-[#E5E5E5] bg-white space-y-2.5">
            {showCodeBox && (
              <Textarea
                rows={3}
                value={codeSnapshot}
                onChange={(e) => setCodeSnapshot(e.target.value)}
                placeholder="Dán đoạn mã nguồn đính kèm (tùy chọn)..."
                className="font-mono text-[12px]"
              />
            )}
            <div className="flex items-end gap-2">
              <div className="flex-1 space-y-1.5">
                <Textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Nhập câu hỏi lập trình của bạn..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowCodeBox((prev) => !prev)}
                  className="text-[12px] text-[#3772CF] hover:underline"
                >
                  {showCodeBox ? 'Ẩn ô đính kèm mã nguồn' : '+ Đính kèm đoạn mã nguồn'}
                </button>
              </div>
              <Button
                onClick={handleSend}
                loading={sending}
                disabled={!input.trim()}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Gửi
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
