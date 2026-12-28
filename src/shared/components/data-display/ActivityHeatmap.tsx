import { useMemo, useState } from 'react';
import { CalendarDays, Flame, Trophy } from 'lucide-react';
import type { ActivityHeatmapData, ActivityHeatmapDay } from '@/services';
import { cn } from '@/shared/utils/cn';

interface ActivityHeatmapProps {
  data: ActivityHeatmapData;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[#F1F5F9] dark:bg-[#241B45]',
  1: 'bg-[#DDD6FE] dark:bg-[#4C1D95]',
  2: 'bg-[#A78BFA] dark:bg-[#6D28D9]',
  3: 'bg-[#7C3AED] dark:bg-[#8B5CF6]',
  4: 'bg-[#5B21B6] dark:bg-[#A855F7]',
};

const WEEKDAY_LABELS = [
  { row: 0, label: 'T2' },
  { row: 2, label: 'T4' },
  { row: 4, label: 'T6' },
  { row: 6, label: 'CN' },
];

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatVnDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

// Đổi chỉ số getDay() của JS (0=CN..6=T7) sang thứ Hai đầu tuần (0=T2..6=CN).
function mondayFirstIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

interface GridWeek {
  days: Array<ActivityHeatmapDay | null>;
  monthLabel: string | null;
}

export function ActivityHeatmap({
  data,
  title = 'Biểu đồ hoạt động học tập',
  subtitle,
  compact = false,
  className,
}: ActivityHeatmapProps) {
  const [hovered, setHovered] = useState<ActivityHeatmapDay | null>(null);

  const weeks = useMemo<GridWeek[]>(() => {
    if (data.days.length === 0) return [];

    const firstDate = parseIsoDate(data.days[0].date);
    const leadingBlanks = mondayFirstIndex(firstDate);
    const padded: Array<ActivityHeatmapDay | null> = [
      ...Array.from({ length: leadingBlanks }, () => null),
      ...data.days,
    ];

    const result: GridWeek[] = [];
    let lastMonth = -1;
    let lastLabelIdx = -4;

    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);

      let monthLabel: string | null = null;
      const firstReal = slice.find((d): d is ActivityHeatmapDay => d !== null);
      if (firstReal) {
        const dt = parseIsoDate(firstReal.date);
        const m = dt.getMonth();
        const weekIdx = result.length;
        if (m !== lastMonth) {
          if (weekIdx - lastLabelIdx >= 3) {
            monthLabel = `Th${m + 1}`;
            lastLabelIdx = weekIdx;
          }
          lastMonth = m;
        }
      }

      result.push({ days: slice, monthLabel });
    }

    return result;
  }, [data.days]);

  const showKeepStreakHint = data.currentStreak > 0 && !data.isActiveToday;

  return (
    <section
      className={cn(
        'rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] shadow-2xs',
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6',
        className
      )}
    >
      {/* Header & Streak summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#F1F5F9] dark:border-[#2D2052]">
        <div className="space-y-0.5">
          <h2 className="text-[17px] font-semibold tracking-tight text-[#171329] dark:text-[#F8FAFC]">
            {title}
          </h2>
          <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9]">
            {subtitle ??
              `${data.totalActivities} hoạt động trong ${data.totalActiveDays} ngày có luyện tập (12 tháng gần nhất)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={cn(
              'inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border text-[13px]',
              data.isActiveToday && data.currentStreak > 0
                ? 'border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412] dark:border-[#B45309] dark:bg-[#431407]/40 dark:text-[#FDBA74]'
                : 'border-[#E5E1EF] bg-[#F8FAFC] text-[#3B3254] dark:border-[#362666] dark:bg-[#241747] dark:text-[#E2E8F0]'
            )}
          >
            <Flame
              className={cn(
                'h-4 w-4 shrink-0',
                data.currentStreak > 0
                  ? 'text-[#EA580C] dark:text-[#FB923C]'
                  : 'text-[#94A3B8] dark:text-[#64748B]'
              )}
            />
            <span>
              Chuỗi hiện tại:{' '}
              <strong className="tabular-nums font-semibold">{data.currentStreak} ngày</strong>
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#241747] text-[13px] text-[#3B3254] dark:text-[#E2E8F0]">
            <Trophy className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD] shrink-0" />
            <span>
              Dài nhất:{' '}
              <strong className="tabular-nums font-semibold">{data.longestStreak} ngày</strong>
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#241747] text-[13px] text-[#3B3254] dark:text-[#E2E8F0]">
            <CalendarDays className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
            <span>
              <strong className="tabular-nums font-semibold">{data.totalActiveDays}</strong> ngày học
            </span>
          </div>
        </div>
      </div>

      {showKeepStreakHint && (
        <div className="mt-3 px-3 py-2 rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] dark:border-[#92400E]/60 dark:bg-[#451A03]/30 text-[12.5px] text-[#92400E] dark:text-[#FCD34D] flex items-center gap-2">
          <Flame className="h-3.5 w-3.5 shrink-0" />
          <span>
            Bạn đang giữ chuỗi <strong>{data.currentStreak} ngày</strong> — hoàn thành 1 bài học
            hoặc nộp 1 bài tập hôm nay để nối dài chuỗi.
          </span>
        </div>
      )}

      {/* Heatmap Grid */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="inline-flex flex-col min-w-max">
          {/* Month headers */}
          <div className="flex items-center pl-8 mb-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] select-none">
            {weeks.map((w, idx) => (
              <div key={idx} className="w-[15px] mr-[3px] shrink-0 overflow-visible whitespace-nowrap">
                {w.monthLabel ?? ''}
              </div>
            ))}
          </div>

          <div className="flex items-start">
            {/* Weekday labels */}
            <div className="w-8 pr-2 grid grid-rows-7 gap-[3px] text-[11px] text-[#64748B] dark:text-[#94A3B8] select-none shrink-0">
              {Array.from({ length: 7 }, (_, rowIdx) => {
                const match = WEEKDAY_LABELS.find((item) => item.row === rowIdx);
                return (
                  <span key={rowIdx} className="h-[12px] leading-[12px] text-right block">
                    {match?.label ?? ''}
                  </span>
                );
              })}
            </div>

            {/* 53 x 7 cells */}
            <div className="flex gap-[3px]" role="grid" aria-label="Biểu đồ hoạt động theo ngày">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]" role="row">
                  {week.days.map((day, dIdx) => {
                    if (!day) {
                      return <span key={dIdx} className="h-[12px] w-[12px] rounded-[2.5px]" />;
                    }
                    const isSelected = hovered?.date === day.date;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHovered(day)}
                        onFocus={() => setHovered(day)}
                        onMouseLeave={() => setHovered(null)}
                        onBlur={() => setHovered(null)}
                        aria-label={`${formatVnDate(day.date)}: ${day.total} hoạt động (${day.lessonsCompleted} bài học, ${day.submissionsCount} lượt nộp bài)`}
                        title={`${formatVnDate(day.date)} — ${day.total} hoạt động (${day.lessonsCompleted} bài học, ${day.submissionsCount} lượt nộp bài)`}
                        className={cn(
                          'h-[12px] w-[12px] rounded-[2.5px] transition-transform duration-100 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#6D28D9]',
                          LEVEL_CLASSES[day.level],
                          isSelected && 'ring-1 ring-[#171329] dark:ring-white scale-110'
                        )}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Hover readout + Legend */}
      <div className="mt-3 pt-3 border-t border-[#F1F5F9] dark:border-[#2D2052] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#625B75] dark:text-[#94A3B8]">
        <div className="min-h-[18px]">
          {hovered ? (
            <span>
              <strong className="text-[#171329] dark:text-[#F8FAFC] tabular-nums">
                {formatVnDate(hovered.date)}
              </strong>
              :{' '}
              {hovered.total === 0 ? (
                'Chưa có hoạt động'
              ) : (
                <>
                  <strong className="text-[#6D28D9] dark:text-[#C4B5FD] tabular-nums">
                    {hovered.total} hoạt động
                  </strong>{' '}
                  ({hovered.lessonsCompleted} bài học · {hovered.submissionsCount} lượt nộp bài)
                </>
              )}
            </span>
          ) : (
            <span>Di chuột vào từng ô ngày để xem chi tiết bài học và lượt nộp bài.</span>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 select-none">
          <span>Ít</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={cn('h-[11px] w-[11px] rounded-[2.5px]', LEVEL_CLASSES[lvl])}
            />
          ))}
          <span>Nhiều</span>
        </div>
      </div>
    </section>
  );
}
