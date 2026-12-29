import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { LearningSpaceTabs } from '@/features/client/components/HubNavTabs';
import { analyticsService, type AchievementItem } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { StatCard } from '@/shared/components/data-display/StatCard';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import {
  BadgeDetailModal,
  type BadgeDetailModalData,
} from '@/shared/components/ui/BadgeDetailModal';
import { Card } from '@/shared/components/ui/Card';
import { useCountUp } from '@/shared/hooks/useCountUp';
import { cn } from '@/shared/utils/cn';
import { formatDate } from '@/shared/utils/format';

export function AchievementsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 9;
  const [error, setError] = useState('');
  const [selectedBadge, setSelectedBadge] = useState<BadgeDetailModalData | null>(null);
  const [summary, setSummary] = useState<{
    totalPoints: number;
    solvedCount: number;
    lessonsCompleted: number;
    coursesCompleted: number;
    badges: AchievementItem[];
  } | null>(null);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getAchievements(user.id);
      setSummary(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thành tích.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id]);

  const animPoints = useCountUp(summary?.totalPoints ?? 0);
  const animSolved = useCountUp(summary?.solvedCount ?? 0);
  const animLessons = useCountUp(summary?.lessonsCompleted ?? 0);

  if (loading) return <PageSkeleton />;
  if (error || !summary) return <ErrorState message={error || 'Chưa có dữ liệu.'} onRetry={loadData} />;

  const earnedCount = summary.badges.filter((b) => b.isEarned).length;
  const lockedCount = summary.badges.length - earnedCount;
  const filteredBadges = summary.badges.filter((b) => {
    if (statusFilter === 'earned') return b.isEarned;
    if (statusFilter === 'locked') return !b.isEarned;
    return true;
  });

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Thành tích' },
        ]}
      />

      <LearningSpaceTabs />

      <PageHeader
        title="Thành tích và huy hiệu"
        description="Tổng hợp huy hiệu đã mở khóa và các cột mốc học tập tiếp theo."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Điểm tích lũy" value={animPoints} accent />
        <StatCard label="Bài tập đã giải" value={animSolved} />
        <StatCard label="Bài học hoàn thành" value={animLessons} />
        <StatCard label="Huy hiệu đạt được" value={`${earnedCount}/${summary.badges.length}`} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'all', label: 'Tất cả', count: summary.badges.length },
            { key: 'earned', label: 'Đã đạt', count: earnedCount },
            { key: 'locked', label: 'Chưa đạt', count: lockedCount },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border transition-colors cursor-pointer',
                active
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-stone)] border-[var(--color-hairline)] hover:text-[var(--color-ink)] hover:border-[var(--color-primary)]/45'
              )}
            >
              <span>{tab.label}</span>
              <span className="text-[11px] opacity-80">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {filteredBadges.length === 0 ? (
        <EmptyState
          title={
            statusFilter === 'earned'
              ? 'Bạn chưa mở khóa huy hiệu nào'
              : 'Chưa có huy hiệu khả dụng'
          }
          description="Hoàn thành bài học, duy trì chuỗi học tập hoặc giải bài tập lập trình để mở khóa các huy hiệu mới."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBadges.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((badge) => (
          <Card
            key={badge.id}
            padding="md"
            hoverable
            onClick={() => setSelectedBadge(badge)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedBadge(badge);
              }
            }}
            className={
              badge.isEarned
                ? 'cursor-pointer border-[#16A34A]/45 bg-[#ECFDF5]/40 dark:bg-[#052E16]/35'
                : 'cursor-pointer'
            }
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-11 w-11 rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] flex items-center justify-center shrink-0 overflow-hidden">
                {badge.iconUrl ? (
                  <img
                    src={badge.iconUrl}
                    alt={badge.name}
                    className={
                      badge.isEarned
                        ? 'h-full w-full object-cover'
                        : 'h-full w-full object-cover opacity-80'
                    }
                  />
                ) : badge.isEarned ? (
                  <Award className="h-5 w-5 text-[#1BA673] dark:text-[#4ADE80]" />
                ) : (
                  <Lock className="h-4 w-4 text-[var(--color-muted)]" />
                )}
              </div>
              {badge.isEarned ? (
                <Badge tone="success" icon={<CheckCircle2 className="h-3 w-3" />}>
                  Đã đạt
                </Badge>
              ) : (
                <Badge tone="neutral">Chưa đạt</Badge>
              )}
            </div>

            <h3 className="text-[15px] font-semibold text-[var(--color-ink)] mt-3">{badge.name}</h3>
            <p className="text-[13px] text-[var(--color-stone)] mt-1">{badge.description}</p>

            <div className="mt-4 pt-3 border-t border-[var(--color-hairline-soft)]">
              {badge.isEarned ? (
                <p className="text-[12px] text-[#1BA673] dark:text-[#4ADE80] font-medium">
                  Mở khóa ngày {formatDate(badge.earnedAt)}
                </p>
              ) : (
                <ProgressBar
                  value={badge.currentProgress}
                  max={badge.criteriaThreshold}
                  label={`Tiến độ: ${Math.min(badge.currentProgress, badge.criteriaThreshold)}/${badge.criteriaThreshold}`}
                  showPercent
                  size="sm"
                />
              )}
            </div>
          </Card>
        ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={Math.max(1, Math.ceil(filteredBadges.length / PAGE_SIZE))}
        totalItems={filteredBadges.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <BadgeDetailModal badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
    </div>
  );
}
