import type { ReactNode } from 'react';
import type { CommunityChatMemberItem } from '@/services';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';

export interface ActiveMentionQuery {
  query: string;
  startIndex: number;
}

/**
 * Tìm từ khóa @mention ngay trước con trỏ nhập liệu.
 */
export function extractActiveMention(text: string, caretPosition: number): ActiveMentionQuery | null {
  const beforeCaret = text.slice(0, caretPosition);
  const match = beforeCaret.match(/(?:^|\s)@([^\s@]*)$/);
  if (!match) return null;
  const fullMatch = match[0];
  const atOffset = fullMatch.indexOf('@');
  const startIndex = beforeCaret.length - fullMatch.length + atOffset;
  return { query: match[1].toLowerCase(), startIndex };
}

export function insertMentionText(
  text: string,
  mention: ActiveMentionQuery,
  caretPosition: number,
  fullName: string
): { nextText: string; nextCaret: number } {
  const prefix = text.slice(0, mention.startIndex);
  const suffix = text.slice(caretPosition);
  const inserted = `@${fullName} `;
  return {
    nextText: `${prefix}${inserted}${suffix}`,
    nextCaret: prefix.length + inserted.length,
  };
}

export function renderContentWithMentions(
  content: string,
  members: CommunityChatMemberItem[],
  isMineBubble: boolean
): ReactNode {
  if (!content) return null;
  const names = members
    .map((m) => m.fullName.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (names.length === 0) {
    return content;
  }

  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(@(?:${escaped.join('|')}))`, 'gi');
  const parts = content.split(regex);

  return parts.map((part, idx) => {
    if (part.startsWith('@') && names.some((n) => `@${n}`.toLowerCase() === part.toLowerCase())) {
      return (
        <span
          key={idx}
          className={
            isMineBubble
              ? 'font-semibold underline decoration-white/60 bg-white/15 rounded px-1'
              : 'font-semibold text-[#6D28D9] dark:text-[#C4B5FD] bg-[#EDE9FE] dark:bg-[#3B2673] rounded px-1'
          }
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function shouldGroupChatMessage(
  prev: { senderId: string; createdAt: string } | undefined,
  current: { senderId: string; createdAt: string },
  isFirstUnread = false
): boolean {
  if (!prev || isFirstUnread) return false;
  if (prev.senderId !== current.senderId) return false;
  const diffMs = Math.abs(
    new Date(current.createdAt).getTime() - new Date(prev.createdAt).getTime()
  );
  return diffMs < 5 * 60 * 1000;
}

export function MentionSuggestionList({
  members,
  query,
  excludeUserId,
  onSelect,
}: {
  members: CommunityChatMemberItem[];
  query: string;
  excludeUserId?: string;
  onSelect: (member: CommunityChatMemberItem) => void;
}) {
  const filtered = members
    .filter((m) => m.userId !== excludeUserId && m.fullName.toLowerCase().includes(query))
    .slice(0, 6);

  if (filtered.length === 0) return null;

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="rounded-[8px] border border-[#E2E8F0] dark:border-[#362666] bg-white dark:bg-[#241747] shadow-lg overflow-hidden max-h-48 overflow-y-auto divide-y divide-[#F1F5F9] dark:divide-[#32225C]"
    >
      {filtered.map((m) => (
        <button
          key={m.userId}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelect(m);
          }}
          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F5F3FF] dark:hover:bg-[#362666] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Avatar src={m.avatarUrl ?? undefined} name={m.fullName} size="sm" />
            <span
              className="text-[12.5px] font-semibold text-[#17243A] dark:text-white truncate"
              style={m.nameColor ? { color: m.nameColor } : undefined}
            >
              {m.fullName}
            </span>
          </div>
          {m.chatBadge && (
            <Badge tone="teal" className="text-[10px] py-0 px-1.5 shrink-0">
              {m.chatBadge}
            </Badge>
          )}
        </button>
      ))}
    </div>
  );
}
