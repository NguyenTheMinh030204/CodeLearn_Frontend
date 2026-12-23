import { useCallback, useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  ArrowDown,
  Award,
  ImagePlus,
  Loader2,
  MessageCircle,
  Palette,
  Reply,
  RotateCcw,
  Send,
  ShieldBan,
  ShieldCheck,
  Smile,
  Trash2,
  Users,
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
} from '@/services';
import { adminUsersApiService, type UserPresenceItem } from '@/services/admin.api-service';
import { createCommunityChatHubConnection } from '@/services/community-chat.api-service';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { useToast } from '@/shared/components/feedback/Toast';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { cn } from '@/shared/utils/cn';
import { formatRelativeTime } from '@/shared/utils/format';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];
const EMOJI_PICKER_LIST = [
  '😀', '😂', '🥰', '😎', '🤔', '👏', '🔥', '💯',
  '🚀', '💻', '🐛', '✅', '❤️', '👍', '🎉', '😭',
];
const PRESET_BADGES = ['Cộng tác viên', 'Tích cực', 'Mentor', 'Hỗ trợ', 'Top đóng góp'];
const PRESET_NAME_COLORS = [
  { label: 'Mặc định', value: '' },
  { label: 'Tím', value: '#6D28D9' },
  { label: 'Hồng', value: '#E11D48' },
  { label: 'Xanh lá', value: '#059669' },
  { label: 'Cam', value: '#D97706' },
  { label: 'Xanh dương', value: '#0284C7' },
  { label: 'Teal', value: '#0D9488' },
];

export function AdminCommunityChatPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [messages, setMessages] = useState<CommunityChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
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
  const [memberPresence, setMemberPresence] = useState<Record<string, UserPresenceItem>>({});
  const [memberSearch, setMemberSearch] = useState('');
  const debouncedMemberSearch = useDebounce(memberSearch, 250);
  const [loadingMembers, setLoadingMembers] = useState(true);

  const [appearanceTarget, setAppearanceTarget] = useState<CommunityChatMemberItem | null>(null);
  const [badgeInput, setBadgeInput] = useState('');
  const [colorInput, setColorInput] = useState('');
  const [savingAppearance, setSavingAppearance] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<CommunityChatMessage | null>(null);
  const [removeReason, setRemoveReason] = useState('Vi phạm quy tắc cộng đồng');
  const [removing, setRemoving] = useState(false);

  const [muteTarget, setMuteTarget] = useState<CommunityChatMemberItem | null>(null);
  const [muting, setMuting] = useState(false);
  const [activeMention, setActiveMention] = useState<ActiveMentionQuery | null>(null);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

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

  const loadMessages = useCallback(async () => {
    setLoadingMessages(true);
    try {
      const list = await communityChatService.getMessages(undefined, 50);
      setMessages(list.map(normalizeReactionFlags));
      setHasMoreOlder(list.length >= 50);
      window.setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      }, 40);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải đoạn chat.', 'error');
    } finally {
      setLoadingMessages(false);
    }
  }, [normalizeReactionFlags, showToast]);

  const loadMembers = useCallback(async () => {
    setLoadingMembers(true);
    try {
      const list = await communityChatService.adminGetMembers(debouncedMemberSearch || undefined);
      setMembers(list);
      if (list.length > 0) {
        void adminUsersApiService
          .getUserPresence(list.map((m) => m.userId))
          .then((res) => setMemberPresence(res.users))
          .catch(() => {});
      }
    } catch {
      // Bỏ qua lỗi phụ khi tải danh sách thành viên.
    } finally {
      setLoadingMembers(false);
    }
  }, [debouncedMemberSearch]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    const conn = createCommunityChatHubConnection();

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
      void conn.stop();
    };
  }, [normalizeReactionFlags]);

  useEffect(() => {
    const handlePresence = (e: Event) => {
      const detail = (
        e as CustomEvent<{ userId: string; isOnline: boolean; lastActiveAt?: string }>
      ).detail;
      if (!detail?.userId) return;
      setMemberPresence((prev) => ({
        ...prev,
        [detail.userId]: {
          isOnline: detail.isOnline,
          lastActiveAt: detail.lastActiveAt ?? prev[detail.userId]?.lastActiveAt,
        },
      }));
    };

    window.addEventListener('codelearn:presence-changed', handlePresence);
    return () => window.removeEventListener('codelearn:presence-changed', handlePresence);
  }, []);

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
    if (sending) return;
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
      void loadMembers();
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

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      const updated = await communityChatService.adminRemoveMessage(removeTarget.id, removeReason);
      setMessages((prev) =>
        prev.map((m) => (m.id === updated.id ? normalizeReactionFlags(updated) : m))
      );
      showToast('Đã gỡ tin nhắn vi phạm.', 'success');
      setRemoveTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gỡ tin nhắn.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  const openAppearanceModal = (member: CommunityChatMemberItem) => {
    setAppearanceTarget(member);
    setBadgeInput(member.chatBadge ?? '');
    setColorInput(member.nameColor ?? '');
  };

  const handleSaveAppearance = async () => {
    if (!appearanceTarget) return;
    setSavingAppearance(true);
    try {
      await communityChatService.adminUpdateMemberAppearance(appearanceTarget.userId, {
        chatBadge: badgeInput.trim() || null,
        nameColor: colorInput.trim() || null,
      });
      showToast(`Đã cập nhật huy hiệu & màu tên cho ${appearanceTarget.fullName}.`, 'success');
      setAppearanceTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật.', 'error');
    } finally {
      setSavingAppearance(false);
    }
  };

  const handleToggleMute = async () => {
    if (!muteTarget) return;
    setMuting(true);
    try {
      const minutes = muteTarget.isMuted ? 0 : 60 * 24;
      const res = await communityChatService.adminSetMute(muteTarget.userId, minutes);
      setMembers((prev) =>
        prev.map((m) =>
          m.userId === muteTarget.userId
            ? { ...m, isMuted: res.isMuted, mutedUntil: res.mutedUntil }
            : m
        )
      );
      showToast(
        muteTarget.isMuted
          ? `Đã mở khóa chat cho ${muteTarget.fullName}.`
          : `Đã khóa chat 24 giờ đối với ${muteTarget.fullName}.`,
        'info'
      );
      setMuteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái chat.', 'error');
    } finally {
      setMuting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Phòng Chat Cộng Đồng"
        description="Tham gia trò chuyện trực tiếp cùng học viên, gỡ tin nhắn vi phạm và gắn huy hiệu / đổi màu tên thành viên."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Cột trái: Phòng chat trực tiếp giống Messenger */}
        <section className="lg:col-span-8 rounded-[12px] border border-[#E2E8F0] bg-white flex flex-col h-[640px] overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#FAF8FF] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-full bg-[#6D28D9] text-white flex items-center justify-center">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-[#17243A]">
                  Chat cộng đồng CodeLearn
                </p>
                <p className="text-[11.5px] text-[#64748B]">
                  {members.length} thành viên đã tham gia
                </p>
              </div>
            </div>
          </div>

          <div className="relative flex-1 min-h-0 flex flex-col">
            <div
              onScroll={(e) => {
                const el = e.currentTarget;
                const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                setShowJumpToBottom(distFromBottom > 80);
              }}
              className="flex-1 overflow-y-auto px-4 py-4 bg-[#F8FAFC]"
            >
            {hasMoreOlder && messages.length > 0 && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => void handleLoadOlder()}
                  disabled={loadingOlder}
                  className="text-[12px] font-medium text-[#6D28D9] hover:underline disabled:opacity-50"
                >
                  {loadingOlder ? 'Đang tải...' : 'Xem tin nhắn cũ hơn'}
                </button>
              </div>
            )}

            {loadingMessages ? (
              <div className="py-16 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#6D28D9]" />
              </div>
            ) : messages.length === 0 ? (
              <p className="text-center text-[13px] text-[#64748B] py-16">
                Chưa có tin nhắn nào trong phòng chat.
              </p>
            ) : (
              messages.map((msg, idx) => {
                const isMine = user?.id === msg.senderId;
                const isModerated = msg.isRecalled || msg.isRemovedByAdmin;
                const isGrouped = shouldGroupChatMessage(messages[idx - 1], msg);

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      'group flex gap-2.5',
                      idx === 0 ? '' : isGrouped ? 'mt-1' : 'mt-3.5',
                      isMine ? 'flex-row-reverse' : 'flex-row'
                    )}
                  >
                    {!isMine &&
                      (isGrouped ? (
                        <div className="w-8 shrink-0" />
                      ) : (
                        <Link
                          to={ROUTES.PUBLIC_PROFILE(msg.senderId)}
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
                        'max-w-[75%] space-y-1 flex flex-col',
                        isMine ? 'items-end' : 'items-start'
                      )}
                    >
                      {!isGrouped && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#64748B] px-1">
                          <span
                            className="font-semibold text-[#1E293B]"
                            style={msg.senderNameColor ? { color: msg.senderNameColor } : undefined}
                          >
                            {msg.senderName}
                          </span>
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
                        <div className="rounded-[8px] bg-[#E2E8F0]/70 px-2.5 py-1 text-[11.5px] text-[#475569] border-l-2 border-[#6D28D9] max-w-full truncate">
                          <span className="font-semibold">{msg.replyTo.senderName}: </span>
                          <span>{msg.replyTo.contentPreview}</span>
                        </div>
                      )}

                      <div className="relative flex items-center gap-1.5">
                        <div
                          className={cn(
                            'rounded-[12px] px-3.5 py-2 text-[13.5px] leading-relaxed break-words',
                            isModerated
                              ? 'bg-[#F1F5F9] text-[#64748B] italic border border-dashed border-[#CBD5E1]'
                              : isMine
                                ? 'bg-[#6D28D9] text-white'
                                : 'bg-white text-[#1E293B] border border-[#E2E8F0]'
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
                                    className="max-h-52 max-w-full object-cover rounded-[8px]"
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
                              className="p-1 rounded hover:bg-[#E2E8F0] text-[#64748B]"
                            >
                              <Smile className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Trả lời"
                              onClick={() => setReplyTarget(msg)}
                              className="p-1 rounded hover:bg-[#E2E8F0] text-[#64748B]"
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
                            <button
                              type="button"
                              title="Gỡ tin nhắn vi phạm"
                              onClick={() => {
                                setRemoveTarget(msg);
                                setRemoveReason('Vi phạm quy tắc cộng đồng');
                              }}
                              className="p-1 rounded hover:bg-[#FEE2E2] text-[#64748B] hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {reactionTargetId === msg.id && (
                        <div className="flex items-center gap-1 rounded-full bg-white border border-[#E2E8F0] px-2 py-1 shadow-md">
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

                      {msg.reactions.length > 0 && !isModerated && (
                        <div className="flex flex-wrap gap-1 px-1">
                          {msg.reactions.map((r) => (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => void handleToggleReaction(msg.id, r.emoji)}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] border transition-colors',
                                r.reactedByMe
                                  ? 'bg-[#EDE9FE] border-[#6D28D9] text-[#6D28D9] font-semibold'
                                  : 'bg-white border-[#E2E8F0] text-[#475569]'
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
                }}
                className="absolute bottom-3 right-3 z-20 h-9 w-9 rounded-full bg-white border border-[#CBD5E1] text-[#6D28D9] shadow-md hover:bg-[#F5F3FF] flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Ô nhập tin nhắn của Admin */}
          <div className="p-3 border-t border-[#E2E8F0] bg-white space-y-2">
            {replyTarget && (
              <div className="flex items-center justify-between gap-2 rounded-[6px] bg-[#F5F3FF] px-2.5 py-1 text-[12px] text-[#475569]">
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
              <div className="grid grid-cols-8 gap-1 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-2">
                {EMOJI_PICKER_LIST.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setDraft((prev) => prev + em)}
                    className="text-[16px] hover:bg-white rounded p-1"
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
                excludeUserId={user?.id}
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
                className="p-2 rounded-[8px] hover:bg-[#F1F5F9] text-[#64748B] shrink-0"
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
                className="p-2 rounded-[8px] hover:bg-[#F1F5F9] text-[#64748B] shrink-0"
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
                placeholder="Nhắn tin với tư cách Admin... (gõ @ để nhắc)"
                className="flex-1 resize-none rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-[13.5px] text-[#17243A] focus:border-[#6D28D9] focus:outline-none max-h-24"
              />
              <Button
                variant="primary"
                size="sm"
                loading={sending}
                disabled={!draft.trim() && !pendingImageUrl}
                onClick={() => void handleSend()}
                className="shrink-0 px-3"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>

        {/* Cột phải: Thành viên, Gắn huy hiệu, Đổi màu tên & Khóa chat */}
        <aside className="lg:col-span-4 rounded-[12px] border border-[#E2E8F0] bg-white flex flex-col h-[640px] overflow-hidden shadow-2xs">
          <div className="p-3.5 border-b border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#17243A]">
                <Users className="h-4 w-4 text-[#6D28D9]" />
                Thành viên ({members.length})
              </span>
            </div>
            <SearchInput
              value={memberSearch}
              onChange={setMemberSearch}
              placeholder="Tìm tên hoặc huy hiệu..."
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
            {loadingMembers ? (
              <div className="p-4 space-y-2 animate-pulse">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-[8px] bg-[#F1F5F9]" />
                ))}
              </div>
            ) : members.length === 0 ? (
              <p className="text-center text-[13px] text-[#64748B] py-10 px-4">
                Chưa có thành viên phù hợp.
              </p>
            ) : (
              members.map((member) => (
                <div
                  key={member.userId}
                  className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Link
                      to={ROUTES.PUBLIC_PROFILE(member.userId)}
                      title={`Xem hồ sơ của ${member.fullName}`}
                      className="relative shrink-0 hover:opacity-85 transition-opacity"
                    >
                      <Avatar
                        src={member.avatarUrl ?? undefined}
                        name={member.fullName}
                        size="sm"
                      />
                      {memberPresence[member.userId]?.isOnline && (
                        <span
                          title="Đang hoạt động"
                          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[#22C55E] ring-2 ring-white"
                        />
                      )}
                    </Link>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p
                          className="text-[12.5px] font-semibold text-[#17243A] truncate"
                          style={member.nameColor ? { color: member.nameColor } : undefined}
                        >
                          {member.fullName}
                        </p>
                        {member.role === 'Admin' && (
                          <Badge tone="brand" className="text-[9.5px] py-0 px-1 shrink-0">
                            Admin
                          </Badge>
                        )}
                      </div>
                      {(member.chatBadge || member.isMuted) && (
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          {member.chatBadge && (
                            <Badge tone="teal" className="text-[9.5px] py-0 px-1.5">
                              {member.chatBadge}
                            </Badge>
                          )}
                          {member.isMuted && (
                            <Badge tone="error" className="text-[9.5px] py-0 px-1.5">
                              Khóa chat
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title="Gắn huy hiệu & đổi màu tên"
                      onClick={() => openAppearanceModal(member)}
                      className="p-1.5 rounded-[6px] border border-[#E2E8F0] hover:border-[#6D28D9] hover:bg-[#F5F3FF] text-[#475569] hover:text-[#6D28D9] transition-colors"
                    >
                      <Award className="h-3.5 w-3.5" />
                    </button>
                    {member.role !== 'Admin' && (
                      <button
                        type="button"
                        title={member.isMuted ? 'Mở khóa chat' : 'Khóa chat 24h'}
                        onClick={() => setMuteTarget(member)}
                        className="p-1.5 rounded-[6px] border border-[#E2E8F0] hover:border-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                      >
                        {member.isMuted ? (
                          <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                        ) : (
                          <ShieldBan className="h-3.5 w-3.5 text-[#DC2626]" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      {/* Modal gắn huy hiệu & đổi màu tên */}
      <Modal
        open={Boolean(appearanceTarget)}
        onClose={() => !savingAppearance && setAppearanceTarget(null)}
        title={`Tùy chỉnh hiển thị — ${appearanceTarget?.fullName ?? ''}`}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-[#17243A] flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[#6D28D9]" />
              Huy hiệu chat (tối đa 40 ký tự)
            </label>
            <Input
              value={badgeInput}
              onChange={(e) => setBadgeInput(e.target.value)}
              placeholder="Ví dụ: Cộng tác viên, Tích cực... (để trống để gỡ)"
              maxLength={40}
            />
            <div className="flex flex-wrap gap-1.5">
              {PRESET_BADGES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setBadgeInput(preset)}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[11.5px] border transition-colors',
                    badgeInput === preset
                      ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1] hover:border-[#6D28D9]'
                  )}
                >
                  {preset}
                </button>
              ))}
              {badgeInput && (
                <button
                  type="button"
                  onClick={() => setBadgeInput('')}
                  className="rounded-full px-2.5 py-0.5 text-[11.5px] border border-[#FECACA] text-[#DC2626]"
                >
                  Gỡ huy hiệu
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-[#17243A] flex items-center gap-1.5">
              <Palette className="h-4 w-4 text-[#6D28D9]" />
              Màu tên hiển thị
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_NAME_COLORS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setColorInput(c.value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] border',
                    colorInput === c.value
                      ? 'border-[#6D28D9] bg-[#F5F3FF] font-semibold'
                      : 'border-[#E2E8F0] bg-white'
                  )}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-[#CBD5E1]"
                    style={{ backgroundColor: c.value || '#334155' }}
                  />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="color"
                value={/^#[0-9A-Fa-f]{6}$/.test(colorInput) ? colorInput : '#6D28D9'}
                onChange={(e) => setColorInput(e.target.value)}
                className="h-8 w-10 rounded border border-[#CBD5E1] cursor-pointer"
              />
              <Input
                value={colorInput}
                onChange={(e) => setColorInput(e.target.value)}
                placeholder="#6D28D9 (để trống dùng màu mặc định)"
                maxLength={20}
              />
            </div>
          </div>

          <div className="rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-[13px]">
            <span className="text-[#64748B] mr-2">Xem trước:</span>
            <span
              className="font-semibold text-[#17243A]"
              style={colorInput ? { color: colorInput } : undefined}
            >
              {appearanceTarget?.fullName}
            </span>
            {badgeInput.trim() && (
              <Badge tone="teal" className="ml-2 text-[10px] py-0 px-1.5">
                {badgeInput.trim()}
              </Badge>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setAppearanceTarget(null)}>
              Hủy
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={savingAppearance}
              onClick={() => void handleSaveAppearance()}
            >
              Lưu thay đổi
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal gỡ tin nhắn vi phạm */}
      <Modal
        open={Boolean(removeTarget)}
        onClose={() => !removing && setRemoveTarget(null)}
        title="Gỡ tin nhắn vi phạm"
      >
        <div className="space-y-4">
          <p className="text-[13.5px] text-[#475569]">
            Tin nhắn sẽ bị ẩn khỏi phòng chat cộng đồng và thay thế bằng thông báo vi phạm.
          </p>
          <Input
            value={removeReason}
            onChange={(e) => setRemoveReason(e.target.value)}
            placeholder="Nhập lý do gỡ (tối đa 300 ký tự)..."
            maxLength={300}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setRemoveTarget(null)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={removing}
              onClick={() => void handleConfirmRemove()}
            >
              Xác nhận gỡ
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(muteTarget)}
        onClose={() => !muting && setMuteTarget(null)}
        onConfirm={() => void handleToggleMute()}
        title={muteTarget?.isMuted ? 'Mở khóa chat thành viên' : 'Khóa chat 24 giờ'}
        description={
          muteTarget?.isMuted
            ? `Cho phép ${muteTarget.fullName} gửi tin nhắn lại trong phòng chat cộng đồng?`
            : `Tạm khóa quyền gửi tin nhắn và thả cảm xúc của ${muteTarget?.fullName ?? ''} trong 24 giờ?`
        }
        confirmLabel={muteTarget?.isMuted ? 'Mở khóa' : 'Khóa 24h'}
        danger={!muteTarget?.isMuted}
        loading={muting}
      />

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
