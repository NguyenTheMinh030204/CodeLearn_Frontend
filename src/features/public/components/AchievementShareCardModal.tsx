import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Award, CheckCircle2, Code2, Download, Flame, Trophy } from 'lucide-react';
import type { ActivityHeatmapData, PublicLearnerProfile } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface AchievementShareCardModalProps {
  open: boolean;
  onClose: () => void;
  profile: PublicLearnerProfile;
  heatmap: ActivityHeatmapData | null;
}

export function AchievementShareCardModal({
  open,
  onClose,
  profile,
  heatmap,
}: AchievementShareCardModalProps) {
  const { showToast } = useToast();
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: '#131024',
      });
      const link = document.createElement('a');
      const slugName = profile.fullName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.download = `codelearn-profile-${slugName || 'learner'}.png`;
      link.href = dataUrl;
      link.click();
      showToast('Đã tải xuống thẻ thành tích PNG.', 'success');
    } catch {
      showToast('Không thể xuất ảnh thẻ thành tích. Vui lòng thử lại.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const totalSolved = Math.max(
    1,
    profile.solvedByDifficulty.easy +
      profile.solvedByDifficulty.medium +
      profile.solvedByDifficulty.hard
  );
  const easyPct = Math.round((profile.solvedByDifficulty.easy / totalSolved) * 100);
  const mediumPct = Math.round((profile.solvedByDifficulty.medium / totalSolved) * 100);
  const hardPct = Math.max(0, 100 - easyPct - mediumPct);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thẻ thành tích lập trình viên"
      description="Tải ảnh chất lượng cao (PNG) để đính kèm CV, LinkedIn hoặc chia sẻ."
      size="xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
          <Button
            size="sm"
            loading={exporting}
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => void handleDownloadPng()}
          >
            Tải ảnh PNG
          </Button>
        </div>
      }
    >
      <div className="overflow-x-auto pb-2">
        <div
          ref={cardRef}
          className="w-full min-w-[600px] rounded-[16px] border border-[#2E2656] bg-[#131024] text-[#F8FAFC] p-7 space-y-6 relative overflow-hidden"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-[12px] font-mono uppercase tracking-wider text-[#C4B5FD]">
                <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
                <span>CodeLearn Developer Card</span>
              </div>
              <h2 className="text-[28px] font-extrabold tracking-tight text-white leading-tight">
                {profile.fullName}
              </h2>
              {profile.bio && (
                <p className="text-[13px] text-[#CBD5E1] max-w-md line-clamp-2">{profile.bio}</p>
              )}
            </div>

            <div className="text-right shrink-0 space-y-1">
              {profile.rank > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9]/35 border border-[#A78BFA]/40 text-[#E9D5FF] text-[12.5px] font-bold">
                  <Trophy className="h-3.5 w-3.5 text-[#FBBF24]" />
                  Hạng #{profile.rank}
                </span>
              )}
              {heatmap && heatmap.currentStreak > 0 && (
                <p className="text-[12px] text-[#FDE68A] font-medium inline-flex items-center gap-1 justify-end block">
                  <Flame className="h-3.5 w-3.5 text-[#F59E0B]" />
                  Chuỗi {heatmap.currentStreak} ngày liên tiếp
                </p>
              )}
            </div>
          </div>

          {/* 4 Metric Tiles */}
          <div className="grid grid-cols-4 gap-3">
            <div className="rounded-[10px] border border-white/10 bg-white/5 p-3.5">
              <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
                <Trophy className="h-3 w-3 text-[#34D399]" />
                Điểm
              </span>
              <p className="text-[24px] font-bold text-[#34D399] tabular-nums mt-1">
                {profile.totalPoints}
              </p>
            </div>
            <div className="rounded-[10px] border border-white/10 bg-white/5 p-3.5">
              <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
                <Code2 className="h-3 w-3 text-[#C4B5FD]" />
                Bài đã giải
              </span>
              <p className="text-[24px] font-bold text-white tabular-nums mt-1">
                {profile.solvedCount}
              </p>
            </div>
            <div className="rounded-[10px] border border-white/10 bg-white/5 p-3.5">
              <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-[#38BDF8]" />
                Tỷ lệ AC
              </span>
              <p className="text-[24px] font-bold text-white tabular-nums mt-1">
                {profile.acceptedRatePercent}%
              </p>
            </div>
            <div className="rounded-[10px] border border-white/10 bg-white/5 p-3.5">
              <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
                <Award className="h-3 w-3 text-[#FBBF24]" />
                Huy hiệu
              </span>
              <p className="text-[24px] font-bold text-white tabular-nums mt-1">
                {profile.earnedBadges.length}/{profile.totalBadgesCount}
              </p>
            </div>
          </div>

          {/* Difficulty Distribution Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px] text-[#CBD5E1]">
              <span className="font-medium">Phân bổ độ khó bài tập đã giải</span>
              <span className="font-mono text-[11.5px] text-[#94A3B8]">
                Dễ {profile.solvedByDifficulty.easy} · TB {profile.solvedByDifficulty.medium} · Khó{' '}
                {profile.solvedByDifficulty.hard}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden flex">
              {profile.solvedCount > 0 ? (
                <>
                  <div style={{ width: `${easyPct}%` }} className="bg-[#22C55E] h-full" />
                  <div style={{ width: `${mediumPct}%` }} className="bg-[#F59E0B] h-full" />
                  <div style={{ width: `${hardPct}%` }} className="bg-[#EF4444] h-full" />
                </>
              ) : (
                <div className="w-full bg-white/10 h-full" />
              )}
            </div>
          </div>

          {/* Footer watermark */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11.5px] text-[#94A3B8] font-mono">
            <span>{profile.lessonsCompleted} bài học hoàn thành · {profile.coursesCompleted} khóa học</span>
            <span>codelearn.local/learners/{profile.userId.slice(0, 8)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
