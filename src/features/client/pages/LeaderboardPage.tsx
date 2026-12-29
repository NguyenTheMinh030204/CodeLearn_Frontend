import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Code2,
  Crown,
  ExternalLink,
  Medal,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import {
  analyticsService,
  type LeaderboardEntry,
  type LeaderboardPeriod,
  type PublicLearnerProfile,
} from '@/services';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import {
  BadgeDetailModal,
  type BadgeDetailModalData,
} from '@/shared/components/ui/BadgeDetailModal';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/utils/cn';
import { formatDate } from '@/shared/utils/format';

const LEADERBOARD_PAGE_SIZE = 10;

function formatSolveDuration(seconds?: number | null): string {
  if (seconds == null || seconds <= 0) return '—';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

const PERIOD_OPTIONS: Array<{ key: LeaderboardPeriod; label: string }> = [
  { key: 'week', label: 'Tuần này' },
  { key: 'month', label: 'Tháng này' },
  { key: 'all', label: 'Toàn thời gian' },
];

const PODIUM_STYLES = {
  1: {
    topBar: 'bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#D97706]',
    cardBorder: 'border-[#F59E0B]/70 dark:border-[#D97706]/70',
    headerTint: 'bg-[#FFFBEB]/80 dark:bg-[#451A03]/25',
    badgeClass:
      'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D] dark:bg-[#451A03]/70 dark:text-[#FCD34D] dark:border-[#B45309]',
    avatarRing: 'ring-2 ring-[#F59E0B] ring-offset-2 ring-offset-white dark:ring-offset-[#1E1638]',
    label: 'Hạng 1',
  },
  2: {
    topBar: 'bg-[#94A3B8]',
    cardBorder: 'border-[#CBD5E1] dark:border-[#475569]',
    headerTint: 'bg-[#F8FAFC] dark:bg-[#1E293B]/60',
    badgeClass:
      'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1] dark:bg-[#1E293B] dark:text-[#E2E8F0] dark:border-[#475569]',
    avatarRing: 'ring-2 ring-[#94A3B8] ring-offset-2 ring-offset-white dark:ring-offset-[#1E1638]',
    label: 'Hạng 2',
  },
  3: {
    topBar: 'bg-[#C2410C]/85',
    cardBorder: 'border-[#FDBA74] dark:border-[#9A3412]/70',
    headerTint: 'bg-[#FFF7ED]/80 dark:bg-[#431407]/25',
    badgeClass:
      'bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74] dark:bg-[#431407]/70 dark:text-[#FDBA74] dark:border-[#9A3412]',
    avatarRing: 'ring-2 ring-[#EA580C]/80 ring-offset-2 ring-offset-white dark:ring-offset-[#1E1638]',
    label: 'Hạng 3',
  },
} as const;

function RankIndicator({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold tabular-nums border bg-[#FEF3C7] text-[#92400E] border-[#FCD34D] dark:bg-[#451A03]/70 dark:text-[#FCD34D] dark:border-[#B45309]">
        <Crown className="h-3.5 w-3.5" />
        <span>#1</span>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold tabular-nums border bg-[#F1F5F9] text-[#334155] border-[#CBD5E1] dark:bg-[#1E293B] dark:text-[#E2E8F0] dark:border-[#475569]">
        <Medal className="h-3.5 w-3.5" />
        <span>#2</span>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold tabular-nums border bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74] dark:bg-[#431407]/70 dark:text-[#FDBA74] dark:border-[#9A3412]">
        <Medal className="h-3.5 w-3.5" />
        <span>#3</span>
      </span>
    );
  }
  return (
    <span className="tabular-nums text-[14.5px] font-semibold text-[#4E4663] dark:text-[#B4ACC9] pl-1.5">
      #{rank}
    </span>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Đang tải bảng xếp hạng">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 items-end pt-2">
        <div className="h-[220px] rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] p-5 space-y-4">
          <div className="h-5 w-20 rounded-full bg-[#F1F5F9] dark:bg-[#2E1F59] mx-auto" />
          <div className="h-14 w-14 rounded-full bg-[#E2E8F0] dark:bg-[#32225C] mx-auto" />
          <div className="h-4 w-32 rounded bg-[#F1F5F9] dark:bg-[#2E1F59] mx-auto" />
          <div className="h-7 w-24 rounded bg-[#E2E8F0] dark:bg-[#32225C] mx-auto" />
        </div>
        <div className="h-[248px] rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] p-6 space-y-4">
          <div className="h-5 w-24 rounded-full bg-[#F1F5F9] dark:bg-[#2E1F59] mx-auto" />
          <div className="h-16 w-16 rounded-full bg-[#E2E8F0] dark:bg-[#32225C] mx-auto" />
          <div className="h-5 w-36 rounded bg-[#F1F5F9] dark:bg-[#2E1F59] mx-auto" />
          <div className="h-8 w-28 rounded bg-[#E2E8F0] dark:bg-[#32225C] mx-auto" />
        </div>
        <div className="h-[220px] rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] p-5 space-y-4">
          <div className="h-5 w-20 rounded-full bg-[#F1F5F9] dark:bg-[#2E1F59] mx-auto" />
          <div className="h-14 w-14 rounded-full bg-[#E2E8F0] dark:bg-[#32225C] mx-auto" />
          <div className="h-4 w-32 rounded bg-[#F1F5F9] dark:bg-[#2E1F59] mx-auto" />
          <div className="h-7 w-24 rounded bg-[#E2E8F0] dark:bg-[#32225C] mx-auto" />
        </div>
      </div>

      <div className="rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] overflow-hidden">
        <div className="h-12 bg-[#F8FAFC] dark:bg-[#241747] border-b border-[#E5E1EF] dark:border-[#32225C]" />
        <div className="divide-y divide-[#F1F5F9] dark:divide-[#2D2052]">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="h-5 w-10 rounded bg-[#F1F5F9] dark:bg-[#2E1F59]" />
                <div className="h-9 w-9 rounded-full bg-[#E2E8F0] dark:bg-[#32225C]" />
                <div className="h-4 w-36 rounded bg-[#F1F5F9] dark:bg-[#2E1F59]" />
              </div>
              <div className="flex items-center gap-8">
                <div className="h-4 w-10 rounded bg-[#F1F5F9] dark:bg-[#2E1F59]" />
                <div className="h-4 w-10 rounded bg-[#F1F5F9] dark:bg-[#2E1F59]" />
                <div className="h-5 w-14 rounded bg-[#E2E8F0] dark:bg-[#32225C]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LeaderboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<LeaderboardPeriod>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<PublicLearnerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [selectedBadge, setSelectedBadge] = useState<BadgeDetailModalData | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getLeaderboard(user?.id ?? '', period);
      setEntries(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    void loadData();
  }, [user?.id, period]);

  const openProfile = async (userId: string) => {
    setSelectedUserId(userId);
    setProfile(null);
    setProfileError('');
    setProfileLoading(true);
    try {
      const data = await analyticsService.getPublicProfile(userId);
      setProfile(data);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Không thể tải hồ sơ học viên.');
    } finally {
      setProfileLoading(false);
    }
  };

  const closeProfile = () => {
    setSelectedUserId(null);
    setProfile(null);
    setProfileError('');
  };

  const topThree = entries.slice(0, 3);
  const myEntry = entries.find(
    (e) => e.isCurrentUser || (Boolean(user?.id) && e.userId === user?.id)
  );
  const totalPages = Math.max(1, Math.ceil(entries.length / LEADERBOARD_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * LEADERBOARD_PAGE_SIZE;
  const visibleEntries = entries.slice(startIndex, startIndex + LEADERBOARD_PAGE_SIZE);
  // Trên desktop xếp hạng #1 ở giữa, #2 bên trái, #3 bên phải; trên mobile xếp dọc #1 -> #2 -> #3.
  const getPodiumOrderClass = (rank: number) => {
    if (topThree.length < 3) return '';
    if (rank === 1) return 'order-1 md:order-2';
    if (rank === 2) return 'order-2 md:order-1';
    return 'order-3 md:order-3';
  };

  return (
    <div className="space-y-7">
      {/* Khu vực A & B: Page Header + Bộ lọc thời gian */}
      <div className="space-y-4">
        <Breadcrumb
          className="text-[13.5px]"
          items={[
            { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
            { label: 'Bảng xếp hạng' },
          ]}
        />

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
              <Trophy className="h-3.5 w-3.5" />
              <span>Vinh danh học tập</span>
            </div>
            <h1 className="font-display text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-[var(--color-ink)] leading-tight">
              Bảng xếp hạng
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--color-stone)] max-w-2xl">
              Xếp hạng tính theo điểm và số bài giải đúng từ kho bài tập công khai (mục Luyện tập), không tính bài tập trong khóa học.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Lọc bảng xếp hạng theo thời gian"
            className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-[10px] bg-[var(--color-surface-soft)] border border-[var(--color-hairline)] w-full sm:w-auto self-start lg:self-auto"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const isActive = period === opt.key;
              return (
                <button
                  key={opt.key}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setPeriod(opt.key)}
                  className={cn(
                    'h-9 px-3 sm:px-4 rounded-[7px] text-[13.5px] sm:text-[14px] font-medium transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-1',
                    isActive
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-sm'
                      : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface)]/80 hover:text-[var(--color-ink)]'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Nội dung chính */}
      {loading ? (
        <LeaderboardSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : entries.length === 0 ? (
        <div className="rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] py-12 px-4">
          <EmptyState
            icon={<Trophy className="h-6 w-6 text-[#625B75]" />}
            title="Chưa có dữ liệu xếp hạng trong khoảng thời gian này"
            description="Hãy bắt đầu giải các bài tập công khai trong mục Luyện tập để tích lũy điểm và ghi tên lên bảng xếp hạng."
          />
        </div>
      ) : (
        <>
          {/* Khu vực C: Top 3 Leaderboard Podium */}
          <section aria-label="Top 3 học viên xuất sắc" className="pt-1">
            <div
              className={cn(
                'grid grid-cols-1 gap-4 md:gap-5 items-end',
                topThree.length === 1 && 'md:grid-cols-1 max-w-sm mx-auto',
                topThree.length === 2 && 'md:grid-cols-2 max-w-3xl mx-auto',
                topThree.length >= 3 && 'md:grid-cols-3'
              )}
            >
              {topThree.map((entry) => {
                const rankKey = (entry.rank === 1 || entry.rank === 2 || entry.rank === 3
                  ? entry.rank
                  : 3) as 1 | 2 | 3;
                const style = PODIUM_STYLES[rankKey];
                const isFirst = entry.rank === 1;

                return (
                  <button
                    key={entry.userId}
                    type="button"
                    onClick={() => void openProfile(entry.userId)}
                    className={cn(
                      'group relative w-full text-left rounded-[12px] border bg-[var(--color-surface)] overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-md)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
                      style.cardBorder,
                      getPodiumOrderClass(entry.rank),
                      isFirst && 'md:-translate-y-2 md:shadow-[var(--shadow-sm)]'
                    )}
                  >
                    <div className={cn('h-1.5 w-full', style.topBar)} />

                    <div
                      className={cn(
                        'px-5 flex flex-col items-center text-center',
                        style.headerTint,
                        isFirst ? 'pt-6 pb-5' : 'pt-5 pb-4'
                      )}
                    >
                      <div className="flex items-center justify-center gap-1.5 mb-4">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-semibold border',
                            style.badgeClass
                          )}
                        >
                          {isFirst ? (
                            <Crown className="h-3.5 w-3.5" />
                          ) : (
                            <Medal className="h-3.5 w-3.5" />
                          )}
                          <span>{style.label}</span>
                        </span>
                        {entry.isCurrentUser && <Badge tone="brand">Bạn</Badge>}
                      </div>

                      <Avatar
                        name={entry.fullName}
                        src={entry.avatarUrl}
                        size="lg"
                        className={cn(
                          style.avatarRing,
                          isFirst ? 'h-16 w-16 text-[20px]' : 'h-14 w-14 text-[17px]'
                        )}
                      />

                      <h2
                        className={cn(
                          'mt-3.5 font-semibold text-[#171329] dark:text-[#F8FAFC] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors leading-snug truncate max-w-full',
                          isFirst ? 'text-[18px]' : 'text-[16.5px]'
                        )}
                      >
                        {entry.fullName}
                      </h2>

                      <div className="mt-3 flex items-baseline justify-center gap-1.5">
                        <span
                          className={cn(
                            'tabular-nums font-bold text-[#008C6B] dark:text-[#34D399] leading-none',
                            isFirst ? 'text-[30px]' : 'text-[26px]'
                          )}
                        >
                          {entry.totalPoints}
                        </span>
                        <span className="text-[13px] font-medium text-[#625B75] dark:text-[#B4ACC9]">
                          điểm
                        </span>
                      </div>
                    </div>

                    <div className="px-4 lg:px-5 py-3.5 border-t border-[var(--color-hairline-soft)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13.5px]">
                      <span className="text-[var(--color-stone)]">
                        <strong className="tabular-nums font-semibold text-[var(--color-ink)]">
                          {entry.solvedCount}
                        </strong>{' '}
                        bài đã giải
                      </span>
                      <span className="text-[var(--color-stone)]">
                        <strong className="tabular-nums font-medium text-[var(--color-ink)]">
                          {entry.acceptedCount}
                        </strong>{' '}
                        Accepted
                      </span>
                      {entry.totalSolveDurationSeconds != null && entry.totalSolveDurationSeconds > 0 && (
                        <span
                          className="text-[var(--color-stone)]"
                          title="Tổng thời gian hoàn thành bài tập có tính giờ"
                        >
                          TG:{' '}
                          <strong className="tabular-nums font-medium text-[var(--color-ink)]">
                            {formatSolveDuration(entry.totalSolveDurationSeconds)}
                          </strong>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Tóm tắt thứ hạng của học viên đang đăng nhập */}
          {myEntry && (
            <div className="rounded-[10px] border border-[var(--color-primary)]/35 bg-[var(--color-brand-soft)]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <RankIndicator rank={myEntry.rank} />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-[var(--color-ink)] truncate">
                    Vị trí hiện tại của bạn: <span className="font-mono">#{myEntry.rank}</span>
                  </p>
                  <p className="text-[12px] text-[var(--color-stone)] tabular-nums">
                    {myEntry.solvedCount} bài đã giải · {myEntry.acceptedCount} lượt Accepted
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-[16px] font-bold text-[#008C6B] dark:text-[#34D399] tabular-nums">
                  {myEntry.totalPoints} điểm
                </span>
                <Button size="sm" variant="outline" onClick={() => void openProfile(myEntry.userId)}>
                  Xem hồ sơ
                </Button>
              </div>
            </div>
          )}

          {/* Khu vực D: Bảng xếp hạng chi tiết */}
          <section
            aria-label="Bảng xếp hạng chi tiết"
            className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden shadow-2xs"
          >
            <div className="px-5 py-3.5 border-b border-[var(--color-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-[15.5px] font-semibold text-[var(--color-ink)]">
                  Danh sách xếp hạng
                </h2>
                <span className="text-[12px] tabular-nums px-2 py-0.5 rounded-full bg-[var(--color-surface-soft)] text-[var(--color-stone)] border border-[var(--color-hairline)]">
                  {entries.length} học viên
                </span>
              </div>
              <p className="text-[12.5px] text-[var(--color-stone)]">
                Nhấn vào học viên để xem hồ sơ công khai
              </p>
            </div>

            {/* Desktop & Tablet Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#241747] border-b border-[#E5E1EF] dark:border-[#32225C] text-[12.5px] font-semibold uppercase tracking-wider text-[#625B75] dark:text-[#B4ACC9]">
                    <th className="py-3 pl-5 pr-3 w-[104px]">Hạng</th>
                    <th className="py-3 px-4">Học viên</th>
                    <th className="py-3 px-4 text-right w-[130px]">Bài đã giải</th>
                    <th className="py-3 px-4 text-right w-[140px]">Lượt Accepted</th>
                    <th
                      className="py-3 px-4 text-right w-[130px]"
                      title="Tổng thời gian hoàn thành các bài tập công khai có giới hạn giờ"
                    >
                      Thời gian
                    </th>
                    <th className="py-3 pl-4 pr-5 text-right w-[150px]">Điểm tích lũy</th>
                    <th className="py-3 pr-4 w-[44px]" aria-label="Xem hồ sơ" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#2D2052]">
                  {visibleEntries.map((row) => {
                    const isMe = row.isCurrentUser || (Boolean(user?.id) && row.userId === user?.id);
                    return (
                      <tr
                        key={row.userId}
                        onClick={() => void openProfile(row.userId)}
                        className={cn(
                          'group transition-colors duration-150 cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#241747]/70',
                          isMe &&
                            'bg-[#ECFDF5]/70 dark:bg-[#052E16]/30 shadow-[inset_3px_0_0_#0D9488] hover:bg-[#ECFDF5] dark:hover:bg-[#052E16]/45'
                        )}
                      >
                        <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                          <RankIndicator rank={row.rank} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar name={row.fullName} src={row.avatarUrl} size="md" />
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[15px] font-semibold text-[#171329] dark:text-[#F8FAFC] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors truncate">
                                {row.fullName}
                              </span>
                              {isMe && <Badge tone="teal">Bạn</Badge>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[15px] font-medium text-[#171329] dark:text-[#F8FAFC]">
                          {row.solvedCount}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[15px] text-[#4E4663] dark:text-[#C4B5FD]">
                          {row.acceptedCount}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[14.5px] text-[#4E4663] dark:text-[#C4B5FD]">
                          {formatSolveDuration(row.totalSolveDurationSeconds)}
                        </td>
                        <td className="py-3.5 pl-4 pr-5 text-right tabular-nums text-[16px] font-bold text-[#008C6B] dark:text-[#34D399]">
                          {row.totalPoints}
                        </td>
                        <td className="py-3.5 pr-4 text-right">
                          <ChevronRight className="h-4 w-4 text-[#94A3B8] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors inline-block" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="sm:hidden divide-y divide-[#F1F5F9] dark:divide-[#2D2052]">
              {visibleEntries.map((row) => {
                const isMe = row.isCurrentUser || (Boolean(user?.id) && row.userId === user?.id);
                return (
                  <button
                    key={row.userId}
                    type="button"
                    onClick={() => void openProfile(row.userId)}
                    className={cn(
                      'w-full p-4 text-left transition-colors duration-150 hover:bg-[#F8FAFC] dark:hover:bg-[#241747]/70 space-y-3',
                      isMe && 'bg-[#ECFDF5]/70 dark:bg-[#052E16]/30 shadow-[inset_3px_0_0_#0D9488]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <RankIndicator rank={row.rank} />
                        <Avatar name={row.fullName} src={row.avatarUrl} size="sm" />
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[15px] font-semibold text-[#171329] dark:text-[#F8FAFC] truncate">
                            {row.fullName}
                          </span>
                          {isMe && <Badge tone="teal">Bạn</Badge>}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="tabular-nums text-[16.5px] font-bold text-[#008C6B] dark:text-[#34D399]">
                          {row.totalPoints}
                        </span>
                        <span className="block text-[11.5px] text-[#625B75] dark:text-[#94A3B8]">
                          điểm
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[13px] text-[#625B75] dark:text-[#B4ACC9] pt-2 border-t border-[#F1F5F9] dark:border-[#2D2052]">
                      <span>
                        Bài đã giải:{' '}
                        <strong className="tabular-nums text-[#171329] dark:text-[#F8FAFC]">
                          {row.solvedCount}
                        </strong>
                      </span>
                      <span>
                        Lượt Accepted:{' '}
                        <strong className="tabular-nums text-[#171329] dark:text-[#F8FAFC]">
                          {row.acceptedCount}
                        </strong>
                      </span>
                      {row.totalSolveDurationSeconds != null && row.totalSolveDurationSeconds > 0 && (
                        <span>
                          TG:{' '}
                          <strong className="tabular-nums text-[#171329] dark:text-[#F8FAFC]">
                            {formatSolveDuration(row.totalSolveDurationSeconds)}
                          </strong>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer: Phân trang 10 học viên / trang */}
            <div className="px-5 py-3.5 border-t border-[#E5E1EF] dark:border-[#32225C] bg-[#FAFAFC] dark:bg-[#241747]/50">
              {totalPages > 1 ? (
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={entries.length}
                  pageSize={LEADERBOARD_PAGE_SIZE}
                  onPageChange={setPage}
                  className="pt-0"
                />
              ) : (
                <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9]">
                  Hiển thị{' '}
                  <strong className="tabular-nums text-[#171329] dark:text-[#F8FAFC]">
                    1–{entries.length}
                  </strong>{' '}
                  trong tổng số{' '}
                  <strong className="tabular-nums text-[#171329] dark:text-[#F8FAFC]">
                    {entries.length}
                  </strong>{' '}
                  học viên
                </p>
              )}
            </div>
          </section>
        </>
      )}

      {/* Modal Hồ sơ công khai học viên */}
      <Modal
        open={Boolean(selectedUserId)}
        onClose={closeProfile}
        title="Hồ sơ công khai học viên"
        description="Thống kê tổng quan toàn thời gian và các huy hiệu đã mở khóa."
        size="lg"
      >
        {profileLoading ? (
          <div className="space-y-4 py-4 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-[#EDEDED]" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-44 rounded bg-[#EDEDED]" />
                <div className="h-3 w-32 rounded bg-[#EDEDED]" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-[8px] bg-[#F5F5F5]" />
              ))}
            </div>
          </div>
        ) : profileError || !profile ? (
          <ErrorState
            message={profileError || 'Không thể tải thông tin học viên.'}
            onRetry={() => {
              if (selectedUserId) void openProfile(selectedUserId);
            }}
          />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EDEDED]">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar name={profile.fullName} src={profile.avatarUrl} size="lg" />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[17px] font-semibold text-[#0A0A0A] truncate">
                      {profile.fullName}
                    </h3>
                    {profile.rank > 0 && (
                      <Badge tone="purple" icon={<Trophy className="h-3 w-3" />}>
                        Hạng #{profile.rank}
                      </Badge>
                    )}
                    {profile.userId === user?.id && <Badge tone="brand">Bạn</Badge>}
                  </div>
                  <p className="inline-flex items-center gap-1.5 text-[12.5px] text-[#5A5A5C]">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Tham gia ngày {formatDate(profile.joinedAt)}</span>
                  </p>
                  {profile.bio && (
                    <p className="text-[13px] text-[#3A3A3C] pt-0.5">{profile.bio}</p>
                  )}
                </div>
              </div>
              <Link
                to={ROUTES.PUBLIC_PROFILE(profile.userId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#E5E1EF] bg-[#FAFAFC] text-[13px] font-medium text-[#171329] hover:border-[#6D28D9] hover:text-[#6D28D9] transition-colors shrink-0 self-start sm:self-center"
              >
                <span>Hồ sơ đầy đủ</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA]">
                <p className="text-[12px] text-[#5A5A5C]">Điểm tích lũy</p>
                <p className="tabular-nums text-[20px] font-bold text-[#008C6B] mt-1">
                  {profile.totalPoints}
                </p>
                <p className="text-[11.5px] text-[#888888] mt-0.5">Toàn thời gian</p>
              </div>
              <div className="p-3.5 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA]">
                <p className="text-[12px] text-[#5A5A5C] inline-flex items-center gap-1">
                  <Code2 className="h-3.5 w-3.5" />
                  <span>Bài đã giải</span>
                </p>
                <p className="tabular-nums text-[20px] font-bold text-[#0A0A0A] mt-1">
                  {profile.solvedCount}
                </p>
                <p className="text-[11.5px] text-[#888888] mt-0.5">
                  Dễ {profile.solvedByDifficulty.easy} · TB {profile.solvedByDifficulty.medium} · Khó{' '}
                  {profile.solvedByDifficulty.hard}
                </p>
              </div>
              <div className="p-3.5 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA]">
                <p className="text-[12px] text-[#5A5A5C] inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Lượt Accepted</span>
                </p>
                <p className="tabular-nums text-[20px] font-bold text-[#0A0A0A] mt-1">
                  {profile.acceptedCount}
                </p>
                <p className="text-[11.5px] text-[#888888] mt-0.5">
                  Tỷ lệ {profile.acceptedRatePercent}% ({profile.totalSubmissionsCount} lượt nộp)
                </p>
              </div>
              <div className="p-3.5 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA]">
                <p className="text-[12px] text-[#5A5A5C] inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Học tập</span>
                </p>
                <p className="tabular-nums text-[20px] font-bold text-[#0A0A0A] mt-1">
                  {profile.lessonsCompleted}
                </p>
                <p className="text-[11.5px] text-[#888888] mt-0.5">
                  bài học · {profile.coursesCompleted}/{profile.enrolledCoursesCount} khóa xong
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-[14px] font-semibold text-[#0A0A0A] inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-[#1BA673]" />
                  <span>Thành tích & huy hiệu</span>
                </h4>
                <span className="tabular-nums text-[12px] text-[#5A5A5C]">
                  {profile.earnedBadges.length}/{profile.totalBadgesCount} đã đạt
                </span>
              </div>

              {profile.earnedBadges.length === 0 ? (
                <div className="p-4 rounded-[8px] border border-dashed border-[#E5E5E5] text-center text-[13px] text-[#5A5A5C]">
                  Học viên này chưa mở khóa huy hiệu nào.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto pr-1">
                  {profile.earnedBadges.map((badge) => (
                    <button
                      key={badge.id}
                      type="button"
                      onClick={() =>
                        setSelectedBadge({
                          ...badge,
                          isEarned: true,
                        })
                      }
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-[8px] border border-[#A7F3D0] bg-[#ECFDF5]/40 hover:border-[#10B981] transition-colors cursor-pointer text-left"
                    >
                      <div className="h-7 w-7 rounded-[6px] bg-white border border-[#A7F3D0] flex items-center justify-center shrink-0 overflow-hidden">
                        {badge.iconUrl ? (
                          <img
                            src={badge.iconUrl}
                            alt={badge.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Award className="h-4 w-4 text-[#1BA673]" />
                        )}
                      </div>
                      <span className="text-[13px] font-medium text-[#0A0A0A]">{badge.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <BadgeDetailModal badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
    </div>
  );
}
