import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Code2,
  ListOrdered,
  Lock,
  Maximize2,
  ShieldAlert,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { ProblemCodingWorkspace } from '@/features/client/components/ProblemCodingWorkspace';
import {
  contestApiService,
  createContestStandingsHubConnection,
  type ContestProctoringStatus,
  type ContestStandings,
  type ContestSummary,
  type ContestViolationType,
} from '@/services/contest.api-service';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { getProblemDifficultyLabel } from '@/shared/types/judge.types';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

type ContestTab = 'problems' | 'workspace' | 'standings';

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

export function ContestDetailPage() {
  const { contestId = '' } = useParams();
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [contest, setContest] = useState<ContestSummary | null>(null);
  const [standings, setStandings] = useState<ContestStandings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<ContestTab>('problems');
  const [activeProblemId, setActiveProblemId] = useState<string>('');
  const [registering, setRegistering] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [proctoringStatus, setProctoringStatus] = useState<ContestProctoringStatus | null>(null);
  const [examEntered, setExamEntered] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && document.fullscreenElement !== null
  );
  const lastViolationAtRef = useRef(0);
  const prevStandingsRef = useRef<Record<string, { rank: number; solvedCount: number; totalPenalty: number }>>({});
  const [flashedRows, setFlashedRows] = useState<Record<string, 'up' | 'update'>>({});

  const applyStandingsWithFlash = useCallback((nextStandings: ContestStandings) => {
    const prevMap = prevStandingsRef.current;
    const hasPrev = Object.keys(prevMap).length > 0;
    const changes: Record<string, 'up' | 'update'> = {};

    if (hasPrev) {
      for (const row of nextStandings.rows) {
        const old = prevMap[row.userId];
        if (!old || row.solvedCount > old.solvedCount || row.rank < old.rank) {
          changes[row.userId] = 'up';
        } else if (row.rank !== old.rank || row.totalPenalty !== old.totalPenalty) {
          changes[row.userId] = 'update';
        }
      }
    }

    const nextMap: Record<string, { rank: number; solvedCount: number; totalPenalty: number }> = {};
    for (const row of nextStandings.rows) {
      nextMap[row.userId] = {
        rank: row.rank,
        solvedCount: row.solvedCount,
        totalPenalty: row.totalPenalty,
      };
    }
    prevStandingsRef.current = nextMap;
    setStandings(nextStandings);

    if (Object.keys(changes).length > 0) {
      setFlashedRows(changes);
      window.setTimeout(() => setFlashedRows({}), 2200);
    }
  }, []);

  const loadAll = useCallback(async () => {
    if (!contestId) return;
    setError('');
    try {
      const [detailRes, standingsRes] = await Promise.all([
        contestApiService.getContestDetail(contestId),
        contestApiService.getStandings(contestId),
      ]);
      setContest(detailRes);
      applyStandingsWithFlash(standingsRes);
      setActiveProblemId((prev) => prev || detailRes.problems[0]?.problemId || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thông tin kỳ thi.');
    } finally {
      setLoading(false);
    }
  }, [contestId, applyStandingsWithFlash]);

  useEffect(() => {
    setLoading(true);
    void loadAll();
  }, [loadAll, user?.id]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isRunningContest = Boolean(
    contest && nowMs >= new Date(contest.startAt).getTime() && nowMs <= new Date(contest.endAt).getTime()
  );

  // Tự động làm mới bảng xếp hạng mỗi 20s khi đang xem tab xếp hạng trong kỳ thi đang diễn ra
  useEffect(() => {
    if (!contestId || !isRunningContest || activeTab !== 'standings') return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void contestApiService
        .getStandings(contestId)
        .then((res) => applyStandingsWithFlash(res))
        .catch(() => {});
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [contestId, isRunningContest, activeTab, applyStandingsWithFlash]);
  const proctoringActive = Boolean(
    isRunningContest && contest?.isRegistered && contest?.requireProctoring
  );

  // Tải trạng thái giám sát từ Backend để không bị mất khi thí sinh F5 trang.
  useEffect(() => {
    if (!contestId || !user || !contest?.isRegistered || !contest?.requireProctoring) {
      setProctoringStatus(null);
      return;
    }

    let active = true;
    void contestApiService
      .getProctoringStatus(contestId)
      .then((status) => {
        if (active) setProctoringStatus(status);
      })
      .catch(() => {
        // Bỏ qua nếu chưa đủ điều kiện truy cập trạng thái giám sát
      });

    return () => {
      active = false;
    };
  }, [contestId, user, contest?.isRegistered, contest?.requireProctoring]);

  const recordViolation = useCallback(
    async (type: ContestViolationType, details: string) => {
      if (!contestId || !proctoringActive || proctoringStatus?.isLocked) return;
      const now = Date.now();
      // Debounce 1.8 giây để tránh đếm trùng 1 lần Alt+Tab thành cả blur và visibilitychange.
      if (now - lastViolationAtRef.current < 1800) return;
      lastViolationAtRef.current = now;

      try {
        const updated = await contestApiService.reportViolation(contestId, type, details);
        setProctoringStatus(updated);
        if (updated.isLocked) {
          showToast(
            updated.lockReason ?? 'Bài thi của bạn đã bị khóa do vượt quá giới hạn vi phạm.',
            'error'
          );
          if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {});
          }
        } else {
          showToast(
            `Cảnh báo vi phạm (${updated.violationCount}/${updated.maxViolations}): ${details}`,
            'warning'
          );
        }
      } catch {
        // Tránh làm sập UI nếu mạng chập chờn
      }
    },
    [contestId, proctoringActive, proctoringStatus?.isLocked, showToast]
  );

  useEffect(() => {
    if (!proctoringActive || activeTab !== 'workspace' || !examEntered || proctoringStatus?.isLocked) {
      return;
    }

    const handleFullscreenChange = () => {
      const full = document.fullscreenElement !== null;
      setIsFullscreen(full);
      if (!full) {
        void recordViolation('ExitFullscreen', 'Thoát chế độ toàn màn hình khi đang thi');
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void recordViolation('TabSwitch', 'Chuyển tab hoặc thu nhỏ trình duyệt khi đang thi');
      }
    };

    const handleWindowBlur = () => {
      void recordViolation('WindowBlur', 'Rời khỏi cửa sổ trình duyệt khi đang thi');
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [proctoringActive, activeTab, examEntered, proctoringStatus?.isLocked, recordViolation]);

  const handleEnterExamFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(true);
      setExamEntered(true);
    } catch {
      showToast('Trình duyệt chặn chế độ toàn màn hình. Vui lòng cấp quyền để vào thi.', 'error');
    }
  };

  // Đăng ký nhận cập nhật bảng xếp hạng realtime qua SignalR khi xem kỳ thi.
  useEffect(() => {
    if (!contestId || !user) return;
    const connection = createContestStandingsHubConnection();
    let disposed = false;

    connection.on('ContestStandingsUpdated', (payload: { contestId?: string }) => {
      if (disposed) return;
      if (!payload?.contestId || payload.contestId === contestId) {
        void loadAll();
      }
    });

    const startPromise = connection
      .start()
      .then(() => {
        if (!disposed) {
          return connection.invoke('JoinContestGroup', contestId);
        }
      })
      .catch(() => {
        // Lỗi kết nối realtime thì bỏ qua, người dùng vẫn tải lại thủ công hoặc cập nhật sau khi nộp bài.
      });

    return () => {
      disposed = true;
      // Chờ negotiate xong mới gọi stop để tránh lỗi console khi React StrictMode unmount sớm.
      void startPromise.finally(() => {
        void connection.invoke('LeaveContestGroup', contestId).catch(() => {});
        void connection.stop().catch(() => {});
      });
    };
  }, [contestId, user?.id, loadAll]);

  const handleRegister = async () => {
    if (!contest) return;
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập để đăng ký tham gia kỳ thi.',
        redirectTo: ROUTES.CLIENT.CONTEST_DETAIL(contest.id),
      });
      return;
    }

    setRegistering(true);
    try {
      await contestApiService.register(contest.id);
      showToast('Đăng ký tham gia kỳ thi thành công!', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể đăng ký kỳ thi.', 'error');
    } finally {
      setRegistering(false);
    }
  };

  const handleOpenProblemInRoom = (problemId: string) => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập để vào phòng thi.',
        redirectTo: ROUTES.CLIENT.CONTEST_DETAIL(contestId),
      });
      return;
    }
    setActiveProblemId(problemId);
    setActiveTab('workspace');
  };

  if (loading) return <PageSkeleton />;
  if (error || !contest) {
    return <ErrorState message={error || 'Không tìm thấy kỳ thi.'} onRetry={loadAll} />;
  }

  const isRunning = contest.status === 'Running';
  const isUpcoming = contest.status === 'Upcoming';
  const isEnded = contest.status === 'Ended';
  const canSolve = isRunning && contest.isRegistered;

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
            { label: 'Thi đấu lập trình', to: ROUTES.CLIENT.CONTESTS },
            { label: contest.code },
          ]}
        />
        <Link to={ROUTES.CLIENT.CONTESTS}>
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
            Danh sách kỳ thi
          </Button>
        </Link>
      </div>

      {/* Contest Header Bar */}
      <header className="rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-[5px] border border-[#E2E8F0] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
              {contest.code}
            </span>
            <Badge tone={isRunning ? 'success' : isUpcoming ? 'info' : 'neutral'}>
              {isRunning ? 'Đang diễn ra' : isUpcoming ? 'Sắp diễn ra' : 'Đã kết thúc'}
            </Badge>
            <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              <Users className="h-3.5 w-3.5" />
              {contest.participantCount} thí sinh
            </span>
            <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Luật ICPC • Phạt sai +{contest.penaltyMinutes} phút
            </span>
          </div>

          <h1 className="text-[20px] sm:text-[22px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {contest.title}
          </h1>

          <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {formatDateTime(contest.startAt)} → {formatDateTime(contest.endAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!isEnded && (
            <div className="rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-[#FAF8FF] dark:bg-[#1A1033] px-3.5 py-2 text-right">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                {isRunning ? 'Thời gian còn lại' : 'Bắt đầu sau'}
              </p>
              <p
                className={cn(
                  'font-mono text-[16px] font-bold tabular-nums inline-flex items-center gap-1.5',
                  isRunning ? 'text-[#15803D] dark:text-[#4ADE80]' : 'text-[#6D28D9] dark:text-[#C4B5FD]'
                )}
              >
                <Clock className="h-4 w-4" />
                {formatCountdown(isRunning ? contest.endAt : contest.startAt, nowMs)}
              </p>
            </div>
          )}

          {!isEnded && !contest.isRegistered && (
            <Button loading={registering} onClick={handleRegister}>
              Đăng ký tham gia
            </Button>
          )}
        </div>
      </header>

      {/* Fair-exam notice when running */}
      {isRunning && (
        <div className="flex items-center gap-2 rounded-[8px] border border-[#DDD6FE] dark:border-[#5B21B6] bg-[#FAF8FF] dark:bg-[#1A1033] px-3.5 py-2 text-[12.5px] text-[#4C1D95] dark:text-[#E9D5FF]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Chế độ phòng thi: Trợ lý AI đã được tự động tắt trong suốt kỳ thi để đảm bảo công bằng.
          </span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E1EF] dark:border-[#362666] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('problems')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[13.5px] font-medium transition-colors cursor-pointer',
            activeTab === 'problems'
              ? 'bg-[#6D28D9] text-white'
              : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F5F3FF] dark:hover:bg-[#2E1F59]'
          )}
        >
          <ListOrdered className="h-4 w-4" />
          Danh sách bài thi ({contest.problems.length})
        </button>

        <button
          type="button"
          disabled={!canSolve && !isEnded}
          onClick={() => {
            if (!activeProblemId && contest.problems[0]) {
              setActiveProblemId(contest.problems[0].problemId);
            }
            setActiveTab('workspace');
          }}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[13.5px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
            activeTab === 'workspace'
              ? 'bg-[#6D28D9] text-white'
              : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F5F3FF] dark:hover:bg-[#2E1F59]'
          )}
        >
          <Code2 className="h-4 w-4" />
          Phòng làm bài
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('standings')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[13.5px] font-medium transition-colors cursor-pointer',
            activeTab === 'standings'
              ? 'bg-[#6D28D9] text-white'
              : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F5F3FF] dark:hover:bg-[#2E1F59]'
          )}
        >
          <Trophy className="h-4 w-4" />
          Bảng xếp hạng ({standings?.rows.length ?? 0})
        </button>
      </div>

      {/* TAB 1: Problems List */}
      {activeTab === 'problems' && (
        <div className="space-y-4">
          {isUpcoming ? (
            <EmptyState
              title="Kỳ thi chưa bắt đầu"
              description="Đề bài sẽ được mở ngay khi đồng hồ đếm ngược kết thúc. Hãy đăng ký trước để sẵn sàng vào thi!"
            />
          ) : (
            <div className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[14px]">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] text-[12px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="px-4 py-3 w-16">Bài</th>
                      <th className="px-4 py-3">Tên bài tập</th>
                      <th className="px-4 py-3 w-28">Độ khó</th>
                      <th className="px-4 py-3 w-40">Trạng thái của bạn</th>
                      <th className="px-4 py-3 w-36 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#362666]">
                    {contest.problems.map((p) => (
                      <tr key={p.problemId} className="hover:bg-[#FAF8FF] dark:hover:bg-[#2E1F59]/40">
                        <td className="px-4 py-3.5 font-mono font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                          {p.label}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {p.problemTitle}
                          </p>
                          <p className="text-[12px] font-mono text-[#64748B]">{p.problemCode}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge
                            tone={
                              p.difficulty === 'Easy'
                                ? 'success'
                                : p.difficulty === 'Medium'
                                  ? 'warning'
                                  : 'error'
                            }
                          >
                            {getProblemDifficultyLabel(p.difficulty)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-[13px]">
                          {p.myStatus === 'Accepted' ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D] dark:text-[#4ADE80]">
                              <CheckCircle2 className="h-4 w-4" />
                              Đạt ({p.myAcMinutes}p{p.myWrongAttempts > 0 ? `, -${p.myWrongAttempts}` : ''})
                            </span>
                          ) : p.myStatus === 'Attempted' ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#DC2626] dark:text-[#F87171]">
                              <XCircle className="h-4 w-4" />
                              Sai {p.myWrongAttempts} lần
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">Chưa nộp</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {canSolve ? (
                            <Button
                              size="sm"
                              variant={p.myStatus === 'Accepted' ? 'outline' : 'primary'}
                              onClick={() => handleOpenProblemInRoom(p.problemId)}
                            >
                              {p.myStatus === 'Accepted' ? 'Xem lại' : 'Làm bài'}
                            </Button>
                          ) : isEnded ? (
                            <Link to={ROUTES.CLIENT.PROBLEM_WORKSPACE(p.problemId)}>
                              <Button size="sm" variant="outline">
                                Luyện tập lại
                              </Button>
                            </Link>
                          ) : (
                            <span className="text-[12px] text-[#94A3B8]">Cần đăng ký</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Exam Workspace */}
      {activeTab === 'workspace' && activeProblemId && (
        <div className="space-y-4">
          {proctoringActive && proctoringStatus?.isLocked ? (
            <div className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] dark:bg-[#450A0A]/40 dark:border-[#991B1B] p-8 text-center space-y-3 max-w-xl mx-auto my-6">
              <div className="h-12 w-12 rounded-full bg-[#DC2626]/15 text-[#DC2626] mx-auto flex items-center justify-center">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-[18px] font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                Bài thi của bạn đã bị khóa
              </h2>
              <p className="text-[13.5px] text-[#7F1D1D] dark:text-[#FECACA]">
                {proctoringStatus.lockReason ??
                  `Bạn đã vượt quá giới hạn vi phạm quy chế kỳ thi (${proctoringStatus.violationCount}/${proctoringStatus.maxViolations}).`}
              </p>
              <div className="pt-2">
                <Button variant="outline" size="sm" onClick={() => setActiveTab('standings')}>
                  Xem bảng xếp hạng
                </Button>
              </div>
            </div>
          ) : proctoringActive && (!examEntered || !isFullscreen) ? (
            <div className="rounded-[12px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#241747] dark:border-[#4C1D95] p-6 sm:p-8 max-w-xl mx-auto my-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-[10px] bg-[#6D28D9] text-white flex items-center justify-center shrink-0">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[17px] font-bold text-[#171329] dark:text-[#F8FAFC]">
                    Phòng thi có giám sát
                  </h2>
                  <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9]">
                    Vui lòng bật toàn màn hình để bắt đầu hoặc tiếp tục làm bài thi.
                  </p>
                </div>
              </div>
              <ul className="text-[13px] text-[#334155] dark:text-[#D8D2E8] space-y-1.5 list-disc pl-5">
                <li>Không thoát chế độ toàn màn hình (ESC) trong thời gian làm bài.</li>
                <li>Không chuyển sang tab khác hoặc rời khỏi cửa sổ trình duyệt.</li>
                <li>
                  Hệ thống tự động khóa quyền nộp bài nếu vượt quá{' '}
                  <strong>{proctoringStatus?.maxViolations ?? contest.maxViolations ?? 3}</strong> lần vi phạm
                  {proctoringStatus && proctoringStatus.violationCount > 0
                    ? ` (hiện tại: ${proctoringStatus.violationCount}/${proctoringStatus.maxViolations})`
                    : ''}.
                </li>
              </ul>
              <Button
                variant="primary"
                size="md"
                leftIcon={<Maximize2 className="h-4 w-4" />}
                onClick={() => void handleEnterExamFullscreen()}
              >
                {examEntered ? 'Quay lại toàn màn hình để tiếp tục' : 'Vào phòng thi (Toàn màn hình)'}
              </Button>
            </div>
          ) : (
            <>
              {proctoringActive && proctoringStatus && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1F59] dark:border-[#4C1D95] px-3.5 py-2 text-[12.5px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#5B21B6] dark:text-[#DDD6FE]">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    Chế độ giám sát kỳ thi đang bật (Toàn màn hình)
                  </span>
                  <Badge tone={proctoringStatus.violationCount > 0 ? 'warning' : 'success'}>
                    Vi phạm: {proctoringStatus.violationCount}/{proctoringStatus.maxViolations}
                  </Badge>
                </div>
              )}

              {/* Quick Problem Switcher A | B | C | D */}
              <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-2.5">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] px-2">
                  Chọn bài:
                </span>
                {contest.problems.map((p) => {
                  const selected = p.problemId === activeProblemId;
                  return (
                    <button
                      key={p.problemId}
                      type="button"
                      onClick={() => setActiveProblemId(p.problemId)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer',
                        selected
                          ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                          : p.myStatus === 'Accepted'
                            ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-[#14532D]/30 dark:text-[#4ADE80] dark:border-[#166534]'
                            : 'bg-[#F8FAFC] dark:bg-[#1A1033] text-[#334155] dark:text-[#E2E8F0] border-[#E5E7EB] dark:border-[#362666] hover:border-[#7655E8]'
                      )}
                    >
                      <span className="font-mono">{p.label}</span>
                      <span className="hidden sm:inline max-w-[140px] truncate font-medium">
                        {p.problemTitle}
                      </span>
                      {p.myStatus === 'Accepted' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className={cn(proctoringActive && 'select-none')}>
                <ProblemCodingWorkspace
                  key={activeProblemId}
                  problemId={activeProblemId}
                  contestId={isRunning ? contest.id : undefined}
                  onSubmitted={() => {
                    void loadAll();
                  }}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: Live Standings Matrix (ICPC) */}
      {activeTab === 'standings' && standings && (
        <div className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] overflow-hidden">
          {standings.rows.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="Chưa có thí sinh nào"
                description="Bảng xếp hạng sẽ tự động cập nhật ngay khi có thí sinh đăng ký và nộp bài."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] text-[12px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="px-4 py-3 w-16 text-center">#</th>
                    <th className="px-4 py-3">Thí sinh</th>
                    <th className="px-4 py-3 w-24 text-center">Đã AC</th>
                    <th className="px-4 py-3 w-28 text-center">Penalty</th>
                    {standings.problems.map((p) => (
                      <th
                        key={p.problemId}
                        className="px-3 py-3 w-24 text-center font-mono text-[#6D28D9] dark:text-[#C4B5FD]"
                        title={p.problemTitle}
                      >
                        {p.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#362666] tabular-nums">
                  {standings.rows.map((row) => {
                    const flash = flashedRows[row.userId];
                    return (
                    <tr
                      key={row.userId}
                      className={cn(
                        'transition-colors duration-500',
                        flash === 'up'
                          ? 'bg-[#DCFCE7] dark:bg-[#14532D]/60'
                          : flash === 'update'
                            ? 'bg-[#EDE9FE] dark:bg-[#3B2673]/60'
                            : row.isCurrentUser
                              ? 'bg-[#FAF8FF] dark:bg-[#2E1F59]/50 font-medium'
                              : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E143B]'
                      )}
                    >
                      <td className="px-4 py-3 text-center font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        <span>{row.rank}</span>
                        {flash === 'up' && (
                          <span className="ml-1 inline-block text-[10px] font-bold text-[#16A34A] dark:text-[#4ADE80]">
                            ↑
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {row.fullName}
                        </span>
                        {row.isCurrentUser && (
                          <span className="ml-2 text-[11px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                            (Bạn)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-[#15803D] dark:text-[#4ADE80]">
                        {row.solvedCount}
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-[#475569] dark:text-[#CBD5E1]">
                        {row.totalPenalty}
                      </td>
                      {row.problemCells.map((cell) => (
                        <td key={cell.problemId} className="px-2 py-2 text-center">
                          {cell.isAccepted ? (
                            <div className="rounded-[6px] bg-[#F0FDF4] dark:bg-[#14532D]/40 border border-[#BBF7D0] dark:border-[#166534] px-2 py-1">
                              <p className="text-[12.5px] font-bold text-[#15803D] dark:text-[#4ADE80] leading-tight">
                                +{cell.wrongAttempts > 0 ? cell.wrongAttempts : ''}
                              </p>
                              <p className="text-[11px] text-[#166534] dark:text-[#86EFAC] leading-tight">
                                {cell.acMinutes}p
                              </p>
                            </div>
                          ) : cell.wrongAttempts > 0 ? (
                            <div className="rounded-[6px] bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 border border-[#FECACA] dark:border-[#991B1B] px-2 py-1.5">
                              <p className="text-[12.5px] font-bold text-[#DC2626] dark:text-[#F87171] leading-tight">
                                -{cell.wrongAttempts}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[#CBD5E1] dark:text-[#475569]">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
