import { BookOpenCheck, CalendarDays, Code2, Pencil, Trophy } from 'lucide-react';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import type { User } from '@/shared/types/user.types';
import { formatDate } from '@/shared/utils/format';

export interface ProfileLearningStats {
  totalPoints: number;
  solvedCount: number;
  lessonsCompleted: number;
}

export interface ProfileOverviewCardProps {
  user: User;
  avatarUrl: string | null;
  stats: ProfileLearningStats | null;
  onEditAvatar: () => void;
}

function getRoleLabel(role: User['role']): string {
  return role === 'Admin' ? 'Quản trị viên' : 'Học viên';
}

export function ProfileOverviewCard({
  user,
  avatarUrl,
  stats,
  onEditAvatar,
}: ProfileOverviewCardProps) {
  const statItems = [
    {
      id: 'points',
      label: 'Điểm tích lũy',
      value: stats?.totalPoints ?? 0,
      icon: Trophy,
      iconClass: 'text-[#269B73] bg-[#ECFDF5] dark:bg-[#052E16]/60 dark:text-[#4ADE80]',
      valueClass: 'text-[#269B73] dark:text-[#4ADE80]',
    },
    {
      id: 'solved',
      label: 'Bài tập đã giải',
      value: stats?.solvedCount ?? 0,
      icon: Code2,
      iconClass: 'text-[#6D28D9] bg-[#F5F3FF] dark:bg-[#2E1065]/60 dark:text-[#C4B5FD]',
      valueClass: 'text-[#202033] dark:text-[#F1F5F9]',
    },
    {
      id: 'lessons',
      label: 'Bài học hoàn thành',
      value: stats?.lessonsCompleted ?? 0,
      icon: BookOpenCheck,
      iconClass: 'text-[#475569] bg-[#F1F5F9] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
      valueClass: 'text-[#202033] dark:text-[#F1F5F9]',
    },
  ];

  return (
    <aside className="rounded-[10px] border border-[#E8E7EF] dark:border-[#1E293B] bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      {/* Identity */}
      <div className="p-6 flex flex-col items-center text-center">
        <div className="relative inline-block">
          <Avatar
            name={user.fullName}
            src={avatarUrl}
            size="lg"
            className="h-20 w-20 text-[22px] border border-[#E8E7EF] dark:border-[#334155]"
          />
          <button
            type="button"
            onClick={onEditAvatar}
            aria-label="Chỉnh sửa ảnh đại diện"
            title="Đổi ảnh đại diện"
            className="absolute -bottom-0.5 -right-0.5 h-7 w-7 rounded-full bg-white dark:bg-[#1E293B] border border-[#E8E7EF] dark:border-[#334155] text-[#202033] dark:text-[#F1F5F9] shadow-xs hover:bg-[#F5F3FF] hover:border-[#6D28D9] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#D8B4FE] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>

        <h2 className="mt-4 text-[17px] font-semibold text-[#202033] dark:text-[#F1F5F9] leading-snug max-w-full truncate">
          {user.fullName}
        </h2>
        <p className="mt-0.5 text-[13px] text-[#777789] dark:text-[#94A3B8] max-w-full truncate">
          {user.email}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Badge tone="brand">{getRoleLabel(user.role)}</Badge>
        </div>

        <div className="mt-4 pt-3.5 w-full border-t border-[#F1F0F6] dark:border-[#1E293B] flex items-center justify-center gap-1.5 text-[12.5px] text-[#777789] dark:text-[#94A3B8]">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          <span>Tham gia từ {formatDate(user.createdAt)}</span>
        </div>
      </div>

      {/* Learning statistics */}
      <div className="px-6 py-5 border-t border-[#E8E7EF] dark:border-[#1E293B] bg-[#FAFAFD] dark:bg-[#0F172A]/50">
        <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-[#777789] dark:text-[#94A3B8] mb-3.5">
          Thống kê học tập
        </h3>

        <div className="space-y-2.5">
          {statItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] bg-white dark:bg-[#111827] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-8 w-8 rounded-[6px] flex items-center justify-center shrink-0 ${item.iconClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[13px] text-[#525266] dark:text-[#CBD5E1] truncate">
                    {item.label}
                  </span>
                </div>
                <span className={`text-[16px] font-semibold tabular-nums shrink-0 ${item.valueClass}`}>
                  {item.value.toLocaleString('vi-VN')}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
