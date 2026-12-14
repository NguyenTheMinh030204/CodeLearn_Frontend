import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { analyticsService, type AchievementItem } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { StatCard } from '@/shared/components/data-display/StatCard';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Card } from '@/shared/components/ui/Card';
import { formatDate } from '@/shared/utils/format';

export function AchievementsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 9;
  const [error, setError] = useState('');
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

  if (loading) return <PageSkeleton />;
  if (error || !summary) return <ErrorState message={error || 'Chưa có dữ liệu.'} onRetry={loadData} />;

  const earnedCount = summary.badges.filter((b) => b.isEarned).length;

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Thành tích' },
        ]}
      />

      <PageHeader
        title="Thành tích và huy hiệu"
        description="Tổng hợp huy hiệu đã mở khóa và các cột mốc học tập tiếp theo."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Điểm tích lũy" value={summary.totalPoints} accent />
        <StatCard label="Bài tập đã giải" value={summary.solvedCount} />
        <StatCard label="Bài học hoàn thành" value={summary.lessonsCompleted} />
        <StatCard label="Huy hiệu đạt được" value={`${earnedCount}/${summary.badges.length}`} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {summary.badges.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((badge) => (
          <Card
            key={badge.id}
            padding="md"
            className={badge.isEarned ? 'border-[#A7F3D0] bg-[#ECFDF5]/30' : 'bg-white'}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-9 w-9 rounded-[8px] border border-[#E5E5E5] bg-white flex items-center justify-center shrink-0 overflow-hidden">
                {badge.iconUrl ? (
                  <img
                    src={badge.iconUrl}
                    alt={badge.name}
                    className={
                      badge.isEarned
                        ? 'h-full w-full object-cover'
                        : 'h-full w-full object-cover opacity-40 grayscale'
                    }
                  />
                ) : badge.isEarned ? (
                  <Award className="h-5 w-5 text-[#1BA673]" />
                ) : (
                  <Lock className="h-4 w-4 text-[#888888]" />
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

            <h3 className="text-[15px] font-semibold text-[#0A0A0A] mt-3">{badge.name}</h3>
            <p className="text-[13px] text-[#5A5A5C] mt-1">{badge.description}</p>

            <div className="mt-4 pt-3 border-t border-[#EDEDED]">
              {badge.isEarned ? (
                <p className="text-[12px] text-[#1BA673] font-medium">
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

      <Pagination
        page={page}
        totalPages={Math.max(1, Math.ceil(summary.badges.length / PAGE_SIZE))}
        totalItems={summary.badges.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
