import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Code2,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import {
  contestApiService,
  type ContestStatus,
  type ContestSummary,
} from '@/services/contest.api-service';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

type FilterTab = 'all' | ContestStatus;

function getEffectiveContestStatus(contest: ContestSummary, nowMs: number): ContestStatus {
  const startMs = new Date(contest.startAt).getTime();
  const endMs = new Date(contest.endAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return contest.status;
  }
  if (nowMs < startMs) return 'Upcoming';
  if (nowMs > endMs) return 'Ended';
  return 'Running';
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

function getRunningProgressPercent(startIso: string, endIso: string, nowMs: number): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (end <= start) return 100;
  const pct = ((nowMs - start) / (end - start)) * 100;
  return Math.min(100, Math.max(2, Math.round(pct)));
}

function getUserStatusMeta(
  status: ContestStatus,
  isRegistered: boolean
): { label: string; className: string; showCheck?: boolean } {
  if (status === 'Running') {
    return isRegistered
      ? {
          label: 'Đang tham gia',
          className: 'text-[#15803D] dark:text-[#4ADE80] font-medium',
          showCheck: true,
        }
      : {
          label: 'Chưa đăng ký',
          className: 'text-[#64748B] dark:text-[#94A3B8]',
        };
  }
  if (status === 'Upcoming') {
    return isRegistered
      ? {
          label: 'Đã đăng ký',
          className: 'text-[#6D28D9] dark:text-[#C4B5FD] font-medium',
          showCheck: true,
        }
      : {
          label: 'Chưa đăng ký',
          className: 'text-[#64748B] dark:text-[#94A3B8]',
        };
  }
  return isRegistered
    ? {
        label: 'Đã tham gia',
        className: 'text-[#15803D] dark:text-[#4ADE80] font-medium',
        showCheck: true,
      }
    : {
        label: 'Chưa tham gia',
        className: 'text-[#64748B] dark:text-[#94A3B8]',
      };
}

export function ContestListPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [contests, setContests] = useState<ContestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [registeringId, setRegisteringId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadContests = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await contestApiService.getContests();
      setContests(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách kỳ thi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadContests();
  }, [user?.id]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const enrichedContests = useMemo(
    () =>
      contests.map((contest) => ({
        contest,
        liveStatus: getEffectiveContestStatus(contest, nowMs),
      })),
    [contests, nowMs]
  );

  const counts = useMemo(
    () => ({
      all: enrichedContests.length,
      Running: enrichedContests.filter((x) => x.liveStatus === 'Running').length,
      Upcoming: enrichedContests.filter((x) => x.liveStatus === 'Upcoming').length,
      Ended: enrichedContests.filter((x) => x.liveStatus === 'Ended').length,
    }),
    [enrichedContests]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const order: Record<ContestStatus, number> = { Running: 0, Upcoming: 1, Ended: 2 };
    return enrichedContests
      .filter((x) => {
        const matchTab = activeTab === 'all' || x.liveStatus === activeTab;
        const matchText =
          !q ||
          x.contest.title.toLowerCase().includes(q) ||
          x.contest.code.toLowerCase().includes(q);
        return matchTab && matchText;
      })
      .sort((a, b) => {
        const diffStatus = order[a.liveStatus] - order[b.liveStatus];
        if (diffStatus !== 0) return diffStatus;
        return new Date(b.contest.startAt).getTime() - new Date(a.contest.startAt).getTime();
      });
  }, [enrichedContests, activeTab, search]);

  const handleRegister = async (contest: ContestSummary, liveStatus: ContestStatus) => {
    if (liveStatus === 'Ended') return;

    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập để đăng ký tham gia kỳ thi.',
        redirectTo: ROUTES.CLIENT.CONTEST_DETAIL(contest.id),
      });
      return;
    }

    setRegisteringId(contest.id);
    try {
      await contestApiService.register(contest.id);
      showToast(`Đăng ký thành công kỳ thi "${contest.title}".`, 'success');
      if (liveStatus === 'Running') {
        navigate(ROUTES.CLIENT.CONTEST_DETAIL(contest.id));
      } else {
        await loadContests();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể đăng ký kỳ thi.', 'error');
    } finally {
      setRegisteringId(null);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadContests} />;

  const tabs: Array<{ key: FilterTab; label: string; count: number }> = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'Running', label: 'Đang diễn ra', count: counts.Running },
    { key: 'Upcoming', label: 'Sắp diễn ra', count: counts.Upcoming },
    { key: 'Ended', label: 'Đã kết thúc', count: counts.Ended },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Thi đấu lập trình' },
        ]}
      />

      {/* A. Header */}
      <header className="space-y-1.5 pb-4 border-b border-[var(--color-hairline)]">
        <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[var(--color-ink)] leading-tight">
          Kỳ thi lập trình (Coding Contest)
        </h1>
        <p className="text-[14px] text-[var(--color-stone)] max-w-2xl leading-relaxed">
          Thử sức giải đề trong thời gian giới hạn, xếp hạng trực tiếp theo luật ICPC (số bài Đạt và tổng thời gian phạt).
        </p>
      </header>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Lọc kỳ thi theo trạng thái"
          className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)] shadow-xs'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink-secondary)] border-[var(--color-hairline)] hover:border-[var(--color-primary)]/45 hover:text-[var(--color-brand)]'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold tabular-nums',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Tìm theo tên hoặc mã kỳ thi..."
          className="w-full sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Chưa có kỳ thi nào"
          description="Hiện chưa có kỳ thi lập trình nào trong mục này. Hãy quay lại sau nhé."
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map(({ contest, liveStatus }) => {
            const isRunning = liveStatus === 'Running';
            const isUpcoming = liveStatus === 'Upcoming';
            const isEnded = liveStatus === 'Ended';
            const userStatus = getUserStatusMeta(liveStatus, contest.isRegistered);
            const hasStandings = contest.participantCount > 0;
            const runningPercent = isRunning
              ? getRunningProgressPercent(contest.startAt, contest.endAt, nowMs)
              : 0;

            return (
              <article
                key={contest.id}
                className={cn(
                  'rounded-[12px] border bg-[var(--color-surface)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-stretch justify-between gap-4 lg:gap-6 transition-colors shadow-2xs',
                  isRunning
                    ? 'border-[#16A34A]/50 border-l-[3px] border-l-[#16A34A]'
                    : 'border-[var(--color-hairline)] hover:border-[var(--color-primary)]/45'
                )}
              >
                {/* 1. Left: Primary Contest Information */}
                <div className="space-y-2.5 min-w-0 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    {/* Code + Contest Status + User Status (clearly separated) */}
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="inline-flex items-center rounded-[5px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[var(--color-ink-secondary)]">
                        {contest.code}
                      </span>

                      {isRunning ? (
                        <Badge tone="success">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A] dark:bg-[#4ADE80]" />
                            LIVE · Đang diễn ra
                          </span>
                        </Badge>
                      ) : isUpcoming ? (
                        <Badge tone="info">Sắp diễn ra</Badge>
                      ) : (
                        <Badge tone="neutral">Đã kết thúc</Badge>
                      )}

                      {user && (
                        <>
                          <span className="text-[var(--color-muted)]">·</span>
                          <span className={cn('inline-flex items-center gap-1', userStatus.className)}>
                            {userStatus.showCheck && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {userStatus.label}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Title (Most prominent element) */}
                    <Link
                      to={ROUTES.CLIENT.CONTEST_DETAIL(contest.id)}
                      className="block font-display text-[17.5px] sm:text-[19px] font-bold tracking-tight text-[var(--color-ink)] hover:text-[var(--color-brand)] transition-colors leading-snug"
                    >
                      {contest.title}
                    </Link>

                    {/* Description */}
                    {contest.description && (
                      <p className="text-[13.5px] text-[var(--color-stone)] leading-relaxed line-clamp-2">
                        {contest.description}
                      </p>
                    )}
                  </div>

                  {/* Metadata Row + Live Contest Timeline */}
                  <div className="space-y-2 pt-1">
                    {isRunning && (
                      <div className="space-y-1 max-w-md">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                          <span>Tiến trình ca thi</span>
                          <span>{runningPercent}% thời gian đã trôi qua</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-soft)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#16A34A] transition-all"
                            style={{ width: `${runningPercent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--color-stone)] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 text-[var(--color-brand)] shrink-0" />
                        <span>
                          {formatDateTime(contest.startAt)} → {formatDateTime(contest.endAt)}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Code2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{contest.problemCount} bài thi</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 shrink-0" />
                        <span>{contest.participantCount} thí sinh</span>
                      </span>
                      <span>Phạt sai: +{contest.penaltyMinutes} phút</span>
                    </div>
                  </div>
                </div>

                {/* 2 & 3. Right: Countdown / Status Summary + Action */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3.5 pt-3.5 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[var(--color-hairline-soft)] lg:pl-6 shrink-0 lg:w-60">
                  {/* Timing Block */}
                  {isEnded ? (
                    <div className="text-left lg:text-right space-y-0.5">
                      <p className="text-[11px] uppercase tracking-wider font-semibold text-[var(--color-stone)]">
                        Đã kết thúc
                      </p>
                      <p className="text-[12.5px] text-[var(--color-ink-secondary)] tabular-nums">
                        {hasStandings
                          ? `${contest.participantCount} thí sinh đã tham gia`
                          : 'Chưa có bảng xếp hạng'}
                      </p>
                    </div>
                  ) : (
                    <div className="text-left lg:text-right space-y-0.5">
                      <p
                        className={cn(
                          'text-[11px] uppercase tracking-wider font-semibold',
                          isRunning
                            ? 'text-[#15803D] dark:text-[#4ADE80]'
                            : 'text-[var(--color-stone)]'
                        )}
                      >
                        {isRunning ? 'Còn lại' : 'Bắt đầu sau'}
                      </p>
                      <p
                        className={cn(
                          'font-mono text-[18px] sm:text-[20px] font-bold tracking-tight tabular-nums leading-tight px-2.5 py-1 rounded-[7px] border inline-block',
                          isRunning
                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-[#166534] dark:bg-[#052E16]/45 dark:text-[#4ADE80]'
                            : 'border-[var(--color-hairline)] bg-[var(--color-surface-soft)] text-[var(--color-brand)]'
                        )}
                      >
                        {formatCountdown(isRunning ? contest.endAt : contest.startAt, nowMs)}
                      </p>
                      {isUpcoming && (
                        <p className="text-[11.5px] text-[var(--color-stone)] tabular-nums">
                          Bắt đầu: {formatDateTime(contest.startAt)}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Action Block */}
                  <div className="flex items-center gap-2 sm:shrink-0 lg:w-full lg:justify-end">
                    {isUpcoming && !contest.isRegistered && (
                      <Button
                        size="sm"
                        loading={registeringId === contest.id}
                        onClick={() => handleRegister(contest, liveStatus)}
                        className="w-full sm:w-auto"
                      >
                        Đăng ký tham gia
                      </Button>
                    )}

                    {isUpcoming && contest.isRegistered && (
                      <Link
                        to={ROUTES.CLIENT.CONTEST_DETAIL(contest.id)}
                        className="w-full sm:w-auto"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                          className="w-full sm:w-auto"
                        >
                          Xem chi tiết
                        </Button>
                      </Link>
                    )}

                    {isRunning && contest.isRegistered && (
                      <Link
                        to={ROUTES.CLIENT.CONTEST_DETAIL(contest.id)}
                        className="w-full sm:w-auto"
                      >
                        <Button
                          size="sm"
                          variant="primary"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                          className="w-full sm:w-auto"
                        >
                          Vào phòng thi
                        </Button>
                      </Link>
                    )}

                    {isRunning && !contest.isRegistered && (
                      <Button
                        size="sm"
                        variant="primary"
                        loading={registeringId === contest.id}
                        onClick={() => handleRegister(contest, liveStatus)}
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        className="w-full sm:w-auto"
                      >
                        Đăng ký & vào thi
                      </Button>
                    )}

                    {isEnded && (
                      <Link
                        to={ROUTES.CLIENT.CONTEST_DETAIL(contest.id)}
                        className="w-full sm:w-auto"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                          className="w-full sm:w-auto"
                        >
                          {hasStandings ? 'Xem bảng xếp hạng' : 'Xem chi tiết'}
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
