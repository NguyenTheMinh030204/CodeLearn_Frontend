import { useCallback, useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import type * as signalR from '@microsoft/signalr';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Loader2,
  MessageCircle,
  Reply,
  RotateCcw,
  Send,
  ShieldAlert,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import {
  extractActiveMention,
  insertMentionText,
  MentionSuggestionList,
  renderContentWithMentions,
  shouldGroupChatMessage,
  type ActiveMentionQuery,
} from '@/features/client/components/ChatMention';
import {
  communityChatService,
  type CommunityChatMemberItem,
  type CommunityChatMessage,
  type CommunityChatStatus,
} from '@/services';
import { createCommunityChatHubConnection } from '@/services/community-chat.api-service';
import { useToast } from '@/shared/components/feedback/Toast';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';
import { formatRelativeTime } from '@/shared/utils/format';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];
const EMOJI_PICKER_LIST = [
  '😀', '😂', '🥰', '😎', '🤔', '👏', '🔥', '💯',
  '🚀', '💻', '🐛', '✅', '❤️', '👍', '🎉', '😭',
];

interface CommunityChatWidgetProps {
  open: boolean;
  onClose: () => void;
}

export function CommunityChatWidget({ open, onClose }: CommunityChatWidgetProps) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [status, setStatus] = useState<CommunityChatStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [joining, setJoining] = useState(false);

  const [messages, setMessages] = useState<CommunityChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);

  const [draft, setDraft] = useState('');
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [sending, setSending] = useState(false);
  const [replyTarget, setReplyTarget] = useState<CommunityChatMessage | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [reactionTargetId, setReactionTargetId] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [members, setMembers] = useState<CommunityChatMemberItem[]>([]);
  const [activeMention, setActiveMention] = useState<ActiveMentionQuery | null>(null);
  const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);
  const [unreadInViewCount, setUnreadInViewCount] = useState(0);
  const [showUnreadPill, setShowUnreadPill] = useState(false);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const unreadDividerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const hubRef = useRef<signalR.HubConnection | null>(null);

  const normalizeReactionFlags = useCallback(
    (msg: CommunityChatMessage): CommunityChatMessage => ({
      ...msg,
      reactions: msg.reactions.map((r) => ({
        ...r,
        reactedByMe: user ? r.userIds.includes(user.id) : false,
      })),
    }),
    [user]
  );

  const loadInitialMessages = useCallback(
    async (unreadSince?: string | null) => {
      setLoadingMessages(true);
      try {
        const [list, memberList] = await Promise.all([
          communityChatService.getMessages(undefined, 40),
          communityChatService.getMembers().catch(() => [] as CommunityChatMemberItem[]),
        ]);
        const normalized = list.map(normalizeReactionFlags);
        setMessages(normalized);
        setMembers(memberList);
        setHasMoreOlder(list.length >= 40);

        if (unreadSince && user) {
          const cutoff = new Date(unreadSince).getTime();
          const unreadMsgs = normalized.filter(
            (m) =>
              m.senderId !== user.id &&
              !m.isRecalled &&
              !m.isRemovedByAdmin &&
              new Date(m.createdAt).getTime() > cutoff
          );
          setFirstUnreadId(unreadMsgs[0]?.id ?? null);
          setUnreadInViewCount(unreadMsgs.length);
          setShowUnreadPill(unreadMsgs.length > 0);
        } else {
          setFirstUnreadId(null);
          setUnreadInViewCount(0);
          setShowUnreadPill(false);
        }

        window.setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
          setShowJumpToBottom(false);
        }, 40);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Không thể tải tin nhắn.', 'error');
      } finally {
        setLoadingMessages(false);
      }
    },
    [normalizeReactionFlags, showToast, user]
  );

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    setLoadingStatus(true);
    communityChatService
      .getStatus()
      .then((res) => {
        if (!active) return;
        setStatus(res);
        if (res.hasJoined) {
          void loadInitialMessages(res.lastReadAt ?? res.joinedAt);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [open, user, loadInitialMessages]);

  useEffect(() => {
    if (!open || !user || !status?.hasJoined) return;

    const conn = createCommunityChatHubConnection();
    hubRef.current = conn;

    conn.on('MessageCreated', (incoming: CommunityChatMessage) => {
      const normalized = normalizeReactionFlags(incoming);
      setMessages((prev) => {
        if (prev.some((m) => m.id === normalized.id)) return prev;
        return [...prev, normalized];
      });
      window.setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    });

    conn.on('MessageUpdated', (updated: CommunityChatMessage) => {
      const normalized = normalizeReactionFlags(updated);
      setMessages((prev) => prev.map((m) => (m.id === normalized.id ? normalized : m)));
    });

    conn.on('MemberMuteChanged', (payload: { isMuted: boolean; mutedUntil?: string | null }) => {
      setStatus((prev) =>
        prev ? { ...prev, isMuted: payload.isMuted, mutedUntil: payload.mutedUntil } : prev
      );
    });

    conn.on(
      'MemberAppearanceUpdated',
      (payload: { userId: string; chatBadge?: string | null; nameColor?: string | null }) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.senderId === payload.userId
              ? {
                  ...m,
                  senderBadge: payload.chatBadge ?? null,
                  senderNameColor: payload.nameColor ?? null,
                }
              : m
          )
        );
        setMembers((prev) =>
          prev.map((m) =>
            m.userId === payload.userId
              ? {
                  ...m,
                  chatBadge: payload.chatBadge ?? null,
                  nameColor: payload.nameColor ?? null,
                }
              : m
          )
        );
      }
    );

    conn.on('MemberJoined', (newMember: CommunityChatMemberItem) => {
      setMembers((prev) =>
        prev.some((m) => m.userId === newMember.userId) ? prev : [newMember, ...prev]
      );
    });

    void conn.start().catch(() => {});

    return () => {
      hubRef.current = null;
      void conn.stop();
    };
  }, [open, user, status?.hasJoined, normalizeReactionFlags]);

  const handleJoinChat = async () => {
    setJoining(true);
    try {
      const res = await communityChatService.join();
      setStatus(res);
      if (hubRef.current?.state === 'Connected') {
        await hubRef.current.invoke('JoinCommunityRoom').catch(() => {});
      }
      await loadInitialMessages();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tham gia chat.', 'error');
    } finally {
      setJoining(false);
    }
  };

  const handleLoadOlder = async () => {
    const firstId = messages[0]?.id;
    if (!firstId || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const older = await communityChatService.getMessages(firstId, 40);
      setHasMoreOlder(older.length >= 40);
      if (older.length > 0) {
        setMessages((prev) => [...older.map(normalizeReactionFlags), ...prev]);
      }
    } catch {
      showToast('Không thể tải tin nhắn cũ hơn.', 'error');
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingImage(true);
    try {
      const res = await communityChatService.uploadImage(file);
      setPendingImageUrl(res.imageUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải ảnh lên.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSend = async () => {
    if (sending || status?.isMuted) return;
    const trimmed = draft.trim();
    if (!trimmed && !pendingImageUrl) return;

    setSending(true);
    try {
      const created = await communityChatService.sendMessage({
        content: trimmed,
        imageUrl: pendingImageUrl,
        replyToMessageId: replyTarget?.id ?? null,
      });
      const normalized = normalizeReactionFlags(created);
      setMessages((prev) =>
        prev.some((m) => m.id === normalized.id) ? prev : [...prev, normalized]
      );
      setDraft('');
      setPendingImageUrl(null);
      setReplyTarget(null);
      setEmojiOpen(false);
      window.setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gửi tin nhắn.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleRecall = async (messageId: string) => {
    try {
      const updated = await communityChatService.recallMessage(messageId);
      setMessages((prev) =>
        prev.map((m) => (m.id === updated.id ? normalizeReactionFlags(updated) : m))
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể thu hồi tin nhắn.', 'error');
    }
  };

  const handleAdminRemove = async (messageId: string) => {
    try {
      const updated = await communityChatService.adminRemoveMessage(
        messageId,
        'Vi phạm quy tắc cộng đồng'
      );
      setMessages((prev) =>
        prev.map((m) => (m.id === updated.id ? normalizeReactionFlags(updated) : m))
      );
      showToast('Đã gỡ tin nhắn vi phạm.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gỡ tin nhắn.', 'error');
    }
  };

  const handleToggleReaction = async (messageId: string, emoji: string) => {
    setReactionTargetId(null);
    try {
      const updated = await communityChatService.toggleReaction(messageId, emoji);
      setMessages((prev) =>
        prev.map((m) => (m.id === updated.id ? normalizeReactionFlags(updated) : m))
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể thả cảm xúc.', 'error');
    }
  };

  if (!open) return null;

  return (
    <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-[410px] h-[540px] max-h-[80vh] bg-white dark:bg-[#1E1638] border border-[#E5E5E5] dark:border-[#362666] rounded-[12px] shadow-xl flex flex-col overflow-hidden z-50 animate-dropdown-in">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#EDEDED] dark:border-[#32225C] flex items-center justify-between gap-2 bg-[#FAF8FF] dark:bg-[#241747]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-7 w-7 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shrink-0">
            <MessageCircle className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[13.5px] font-semibold text-[#17243A] dark:text-white truncate">
              Chat cộng đồng CodeLearn
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Trao đổi học tập & giải đáp trực tuyến
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng khung chat"
          className="p-1 rounded hover:bg-[#E2E8F0] dark:hover:bg-[#362666] text-[#64748B]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      {!user ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <MessageCircle className="h-10 w-10 text-[#6D28D9]" />
          <p className="text-[14px] font-semibold text-[#17243A] dark:text-white">
            Đăng nhập để tham gia chat cộng đồng
          </p>
          <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
            Kết nối, trao đổi bài tập và chia sẻ kinh nghiệm cùng các học viên khác.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onClose();
              openAuthModal('login');
            }}
          >
            Đăng nhập ngay
          </Button>
        </div>
      ) : loadingStatus ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#6D28D9]" />
        </div>
      ) : !status?.hasJoined ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center">
            <MessageCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-[16px] font-bold text-[#17243A] dark:text-white">
              Tham gia chat cộng đồng
            </h3>
            <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
              Đây là phòng chat chung của học viên CodeLearn. Hãy giữ thái độ tôn trọng, không spam
              hoặc chia sẻ nội dung vi phạm.
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            loading={joining}
            onClick={() => void handleJoinChat()}
          >
            Tham gia chat
          </Button>
        </div>
      ) : (
        <>
          {/* Message list */}
          <div className="relative flex-1 min-h-0 flex flex-col">
            {showUnreadPill && firstUnreadId && unreadInViewCount > 0 && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20">
                <button
                  type="button"
                  onClick={() => {
                    setShowUnreadPill(false);
                    unreadDividerRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white px-3 py-1 text-[11.5px] font-semibold shadow-md transition-colors cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>{unreadInViewCount} tin nhắn chưa đọc</span>
                </button>
              </div>
            )}

            <div
              ref={listContainerRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                setShowJumpToBottom(distFromBottom > 80);

                if (showUnreadPill && unreadDividerRef.current) {
                  const dividerRect = unreadDividerRef.current.getBoundingClientRect();
                  const containerRect = el.getBoundingClientRect();
                  if (dividerRect.top >= containerRect.top - 24) {
                    setShowUnreadPill(false);
                  }
                }
              }}
              className="flex-1 overflow-y-auto px-3 py-3 bg-[#F8FAFC] dark:bg-[#130D24]"
            >
              {hasMoreOlder && messages.length > 0 && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => void handleLoadOlder()}
                    disabled={loadingOlder}
                    className="text-[11.5px] font-medium text-[#6D28D9] hover:underline disabled:opacity-50"
                  >
                    {loadingOlder ? 'Đang tải...' : 'Xem tin nhắn cũ hơn'}
                  </button>
                </div>
              )}

              {loadingMessages ? (
                <div className="py-10 flex justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#6D28D9]" />
                </div>
              ) : messages.length === 0 ? (
                <p className="text-center text-[12.5px] text-[#64748B] py-10">
                  Chưa có tin nhắn nào. Hãy gửi lời chào đầu tiên!
                </p>
              ) : (
                messages.map((msg, idx) => {
                  const isMine = msg.senderId === user.id;
                  const isModerated = msg.isRecalled || msg.isRemovedByAdmin;
                  const isFirstUnread = msg.id === firstUnreadId;
                  const isGrouped = shouldGroupChatMessage(messages[idx - 1], msg, isFirstUnread);

                  return (
                    <div
                      key={msg.id}
                      className={cn(idx === 0 ? '' : isGrouped ? 'mt-1' : 'mt-3.5', isFirstUnread && 'space-y-3')}
                    >
                      {isFirstUnread && (
                        <div
                          ref={unreadDividerRef}
                          className="flex items-center gap-2 py-1"
                        >
                          <span className="h-px flex-1 bg-[#C4B5FD] dark:bg-[#6D28D9]" />
                          <span className="text-[11px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD] px-2 py-0.5 rounded-full bg-[#EDE9FE] dark:bg-[#3B2673]">
                            Tin nhắn chưa đọc ({unreadInViewCount})
                          </span>
                          <span className="h-px flex-1 bg-[#C4B5FD] dark:bg-[#6D28D9]" />
                        </div>
                      )}
                      <div
                        className={cn('group flex gap-2', isMine ? 'flex-row-reverse' : 'flex-row')}
                      >
                    {!isMine &&
                      (isGrouped ? (
                        <div className="w-8 shrink-0" />
                      ) : (
                        <Link
                          to={ROUTES.PUBLIC_PROFILE(msg.senderId)}
                          onClick={onClose}
                          title={`Xem hồ sơ của ${msg.senderName}`}
                          className="mt-1 shrink-0 hover:opacity-85 transition-opacity"
                        >
                          <Avatar
                            src={msg.senderAvatarUrl ?? undefined}
                            name={msg.senderName}
                            size="sm"
                          />
                        </Link>
                      ))}

                    <div
                      className={cn(
                        'max-w-[78%] space-y-1',
                        isMine ? 'items-end flex flex-col' : 'items-start flex flex-col'
                      )}
                    >
                      {!isGrouped && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B] px-1">
                          {!isMine && (
                            <span
                              className="font-semibold text-[#334155] dark:text-[#CBD5E1]"
                              style={
                                msg.senderNameColor ? { color: msg.senderNameColor } : undefined
                              }
                            >
                              {msg.senderName}
                            </span>
                          )}
                          {msg.senderRole === 'Admin' && (
                            <Badge tone="brand" className="text-[10px] py-0 px-1.5">
                              Admin
                            </Badge>
                          )}
                          {msg.senderBadge && (
                            <Badge tone="teal" className="text-[10px] py-0 px-1.5">
                              {msg.senderBadge}
                            </Badge>
                          )}
                          <span>{formatRelativeTime(msg.createdAt)}</span>
                        </div>
                      )}

                      {msg.replyTo && !isModerated && (
                        <div className="rounded-[8px] bg-[#E2E8F0]/70 dark:bg-[#241747] px-2.5 py-1 text-[11px] text-[#475569] dark:text-[#CBD5E1] border-l-2 border-[#6D28D9] max-w-full truncate">
                          <span className="font-semibold">{msg.replyTo.senderName}: </span>
                          <span>{msg.replyTo.contentPreview}</span>
                        </div>
                      )}

                      <div className="relative flex items-center gap-1">
                        <div
                          className={cn(
                            'rounded-[12px] px-3 py-2 text-[13px] leading-relaxed break-words',
                            isModerated
                              ? 'bg-[#F1F5F9] dark:bg-[#241747] text-[#64748B] italic border border-dashed border-[#CBD5E1] dark:border-[#362666]'
                              : isMine
                                ? 'bg-[#6D28D9] text-white'
                                : 'bg-white dark:bg-[#241747] text-[#1E293B] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#362666]'
                          )}
                        >
                          {msg.isRemovedByAdmin ? (
                            <span>
                              Tin nhắn đã bị quản trị viên gỡ
                              {msg.removalReason ? ` (${msg.removalReason})` : ''}
                            </span>
                          ) : msg.isRecalled ? (
                            <span>Tin nhắn đã được thu hồi</span>
                          ) : (
                            <>
                              {msg.imageUrl && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewImageUrl(msg.imageUrl!)}
                                  className="block mb-1.5 rounded-[8px] overflow-hidden cursor-zoom-in"
                                >
                                  <img
                                    src={msg.imageUrl}
                                    alt="Ảnh đính kèm"
                                    className="max-h-48 max-w-full object-cover rounded-[8px]"
                                  />
                                </button>
                              )}
                              {msg.content && (
                                <p className="whitespace-pre-wrap">
                                  {renderContentWithMentions(msg.content, members, isMine)}
                                </p>
                              )}
                            </>
                          )}
                        </div>

                        {/* Hover actions */}
                        {!isModerated && (
                          <div
                            className={cn(
                              'opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0',
                              isMine ? 'order-first' : ''
                            )}
                          >
                            <button
                              type="button"
                              title="Thả cảm xúc"
                              onClick={() =>
                                setReactionTargetId((prev) => (prev === msg.id ? null : msg.id))
                              }
                              className="p-1 rounded hover:bg-[#E2E8F0] dark:hover:bg-[#362666] text-[#64748B]"
                            >
                              <Smile className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Trả lời"
                              onClick={() => setReplyTarget(msg)}
                              className="p-1 rounded hover:bg-[#E2E8F0] dark:hover:bg-[#362666] text-[#64748B]"
                            >
                              <Reply className="h-3.5 w-3.5" />
                            </button>
                            {isMine && (
                              <button
                                type="button"
                                title="Thu hồi tin nhắn"
                                onClick={() => void handleRecall(msg.id)}
                                className="p-1 rounded hover:bg-[#FEE2E2] text-[#64748B] hover:text-[#DC2626]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {user.role === 'Admin' && (
                              <button
                                type="button"
                                title="Gỡ tin nhắn vi phạm"
                                onClick={() => void handleAdminRemove(msg.id)}
                                className="p-1 rounded hover:bg-[#FEE2E2] text-[#64748B] hover:text-[#DC2626]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quick reaction picker */}
                      {reactionTargetId === msg.id && (
                        <div className="flex items-center gap-1 rounded-full bg-white dark:bg-[#241747] border border-[#E2E8F0] dark:border-[#362666] px-2 py-1 shadow-md">
                          {QUICK_REACTIONS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => void handleToggleReaction(msg.id, emoji)}
                              className="text-[15px] hover:scale-125 transition-transform px-0.5"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Reaction summary pills */}
                      {msg.reactions.length > 0 && !isModerated && (
                        <div className="flex flex-wrap gap-1 px-1">
                          {msg.reactions.map((r) => (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => void handleToggleReaction(msg.id, r.emoji)}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] border transition-colors',
                                r.reactedByMe
                                  ? 'bg-[#EDE9FE] border-[#6D28D9] text-[#6D28D9] font-semibold'
                                  : 'bg-white dark:bg-[#241747] border-[#E2E8F0] dark:border-[#362666] text-[#475569] dark:text-[#CBD5E1]'
                              )}
                            >
                              <span>{r.emoji}</span>
                              <span>{r.count}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
            </div>

            {showJumpToBottom && (
              <button
                type="button"
                title="Xuống tin nhắn mới nhất"
                onClick={() => {
                  messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                  setShowUnreadPill(false);
                  setFirstUnreadId(null);
                  setUnreadInViewCount(0);
                }}
                className="absolute bottom-3 right-3 z-20 h-8 w-8 rounded-full bg-white dark:bg-[#241747] border border-[#CBD5E1] dark:border-[#362666] text-[#6D28D9] dark:text-[#C4B5FD] shadow-md hover:bg-[#F5F3FF] flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Composer */}
          <div className="p-2.5 border-t border-[#EDEDED] dark:border-[#32225C] bg-white dark:bg-[#1E1638] space-y-2">
            {status.isMuted ? (
              <div className="rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[12px] text-[#DC2626] flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  Bạn đang bị tạm khóa chat
                  {status.mutedUntil ? ` đến ${new Date(status.mutedUntil).toLocaleString('vi-VN')}` : ''}.
                </span>
              </div>
            ) : (
              <>
                {replyTarget && (
                  <div className="flex items-center justify-between gap-2 rounded-[6px] bg-[#F5F3FF] dark:bg-[#241747] px-2.5 py-1 text-[11.5px] text-[#475569] dark:text-[#CBD5E1]">
                    <span className="truncate">
                      Đang trả lời <strong>{replyTarget.senderName}</strong>:{' '}
                      {replyTarget.content || '[Hình ảnh]'}
                    </span>
                    <button type="button" onClick={() => setReplyTarget(null)}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {pendingImageUrl && (
                  <div className="relative inline-block">
                    <img
                      src={pendingImageUrl}
                      alt="Ảnh chờ gửi"
                      className="h-16 w-16 object-cover rounded-[8px] border border-[#CBD5E1]"
                    />
                    <button
                      type="button"
                      onClick={() => setPendingImageUrl(null)}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-[#1E293B] text-white flex items-center justify-center"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {emojiOpen && (
                  <div className="grid grid-cols-8 gap-1 rounded-[8px] border border-[#E2E8F0] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#241747] p-2">
                    {EMOJI_PICKER_LIST.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setDraft((prev) => prev + em)}
                        className="text-[16px] hover:bg-white dark:hover:bg-[#362666] rounded p-1"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                {activeMention && (
                  <MentionSuggestionList
                    members={members}
                    query={activeMention.query}
                    excludeUserId={user.id}
                    onSelect={(member) => {
                      const caret = textareaRef.current?.selectionStart ?? draft.length;
                      const { nextText, nextCaret } = insertMentionText(
                        draft,
                        activeMention,
                        caret,
                        member.fullName
                      );
                      setDraft(nextText);
                      setActiveMention(null);
                      window.setTimeout(() => {
                        textareaRef.current?.focus();
                        textareaRef.current?.setSelectionRange(nextCaret, nextCaret);
                      }, 0);
                    }}
                  />
                )}

                <div className="flex items-end gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => void handleImagePick(e)}
                  />
                  <button
                    type="button"
                    title="Gửi ảnh"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 rounded-[8px] hover:bg-[#F1F5F9] dark:hover:bg-[#241747] text-[#64748B] shrink-0"
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImagePlus className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    title="Chèn emoji"
                    onClick={() => setEmojiOpen((p) => !p)}
                    className="p-2 rounded-[8px] hover:bg-[#F1F5F9] dark:hover:bg-[#241747] text-[#64748B] shrink-0"
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                  <textarea
                    ref={textareaRef}
                    value={draft}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft(val);
                      setActiveMention(
                        extractActiveMention(val, e.target.selectionStart ?? val.length)
                      );
                    }}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    maxLength={1000}
                    placeholder="Nhập tin nhắn... (gõ @ để nhắc)"
                    className="flex-1 resize-none rounded-[8px] border border-[#CBD5E1] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#130D24] px-3 py-1.5 text-[13px] text-[#17243A] dark:text-white focus:border-[#6D28D9] focus:outline-none max-h-24"
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    loading={sending}
                    disabled={!draft.trim() && !pendingImageUrl}
                    onClick={() => void handleSend()}
                    className="shrink-0 px-2.5"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {/* Lightbox xem ảnh phóng to */}
      {previewImageUrl && (
        <div
          onClick={() => setPreviewImageUrl(null)}
          className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4"
        >
          <img
            src={previewImageUrl}
            alt="Xem ảnh"
            className="max-h-[85vh] max-w-[90vw] rounded-[10px] object-contain"
          />
        </div>
      )}
    </div>
  );
}
