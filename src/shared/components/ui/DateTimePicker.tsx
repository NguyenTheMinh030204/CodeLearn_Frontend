import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

interface DateTimePickerProps {
  id?: string;
  value: string; // Định dạng YYYY-MM-DDTHH:mm
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseLocalDateTime(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    const [datePart, timePart] = value.split('T');
    const [y, m, d] = datePart.split('-').map(Number);
    const [hh, mm] = timePart.split(':').map(Number);
    const parsed = new Date(y, m - 1, d, hh, mm, 0, 0);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function formatToLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatDisplay(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return '';
  const [datePart, timePart] = value.split('T');
  const [y, m, d] = datePart.split('-');
  return `${d}/${m}/${y}  ${timePart}`;
}

export function DateTimePicker({
  id,
  value,
  onChange,
  placeholder = 'Chọn ngày và giờ',
  disabled = false,
}: DateTimePickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const selectedDate = useMemo(() => parseLocalDateTime(value), [value]);
  const [viewYear, setViewYear] = useState(() => selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => selectedDate.getMonth());

  useEffect(() => {
    if (open) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [open, selectedDate]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Đổi hệ 0=CN..6=T7 sang 0=T2..6=CN để khớp lịch Việt Nam.
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ date: Date; inCurrentMonth: boolean }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({ date: new Date(viewYear, viewMonth, -i), inCurrentMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(viewYear, viewMonth, d), inCurrentMonth: true });
    }
    while (cells.length < 42) {
      const nextDay = cells.length - (startOffset + daysInMonth) + 1;
      cells.push({ date: new Date(viewYear, viewMonth + 1, nextDay), inCurrentMonth: false });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const today = new Date();
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const updateDatePart = (d: Date) => {
    const next = new Date(
      d.getFullYear(),
      d.getMonth(),
      d.getDate(),
      selectedDate.getHours(),
      selectedDate.getMinutes()
    );
    onChange(formatToLocalInput(next));
  };

  const updateTimePart = (hour: number, minute: number) => {
    const next = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      Math.max(0, Math.min(23, hour)),
      Math.max(0, Math.min(59, minute))
    );
    onChange(formatToLocalInput(next));
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayText = formatDisplay(value);

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-[8px] border border-[#E2E8F0] dark:border-[#362666] bg-white dark:bg-[#1A1033] px-3 text-left text-[13.5px] transition-colors',
          'hover:border-[#A78BFA] focus:outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/15',
          disabled && 'opacity-50 cursor-not-allowed',
          displayText
            ? 'text-[#0F172A] dark:text-[#F8FAFC] tabular-nums'
            : 'text-[#94A3B8]'
        )}
      >
        <span className="truncate">{displayText || placeholder}</span>
        <CalendarClock className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-[310px] rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-3 shadow-xl">
          {/* Header tháng/năm */}
          <div className="flex items-center justify-between pb-2.5">
            <button
              type="button"
              onClick={prevMonth}
              className="rounded-[6px] p-1.5 text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F5F3FF] dark:hover:bg-[#362666] transition-colors cursor-pointer"
              aria-label="Tháng trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-[13.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Tháng {viewMonth + 1}, {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="rounded-[6px] p-1.5 text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F5F3FF] dark:hover:bg-[#362666] transition-colors cursor-pointer"
              aria-label="Tháng sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Thứ trong tuần */}
          <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          {/* Lưới ngày */}
          <div className="grid grid-cols-7 gap-1 text-center text-[12.5px] tabular-nums">
            {calendarDays.map(({ date, inCurrentMonth }) => {
              const selected = value ? isSameDay(date, selectedDate) : false;
              const isToday = isSameDay(date, today);
              return (
                <button
                  key={date.toISOString()}
                  type="button"
                  onClick={() => updateDatePart(date)}
                  className={cn(
                    'h-8 w-full rounded-[6px] font-medium transition-colors cursor-pointer',
                    selected
                      ? 'bg-[#6D28D9] text-white font-semibold shadow-xs'
                      : isToday
                        ? 'border border-[#6D28D9] text-[#6D28D9] dark:text-[#C4B5FD]'
                        : inCurrentMonth
                          ? 'text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] dark:hover:bg-[#362666]'
                          : 'text-[#94A3B8]/60 hover:bg-[#F8FAFC] dark:hover:bg-[#1A1033]'
                  )}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          {/* Chọn giờ (24h) */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F1F5F9] dark:border-[#362666] pt-2.5">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1]">
              <Clock className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
              Giờ (24h)
            </span>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Giờ"
                value={selectedDate.getHours()}
                onChange={(e) => updateTimePart(Number(e.target.value), selectedDate.getMinutes())}
                className="h-8 rounded-[6px] border border-[#E2E8F0] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:border-[#6D28D9] focus:outline-none"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {pad2(h)}
                  </option>
                ))}
              </select>
              <span className="font-bold text-[#64748B]">:</span>
              <select
                aria-label="Phút"
                value={selectedDate.getMinutes()}
                onChange={(e) => updateTimePart(selectedDate.getHours(), Number(e.target.value))}
                className="h-8 rounded-[6px] border border-[#E2E8F0] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-2 text-[12.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:border-[#6D28D9] focus:outline-none"
              >
                {Array.from({ length: 60 }, (_, m) => (
                  <option key={m} value={m}>
                    {pad2(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Hành động nhanh */}
          <div className="mt-2.5 flex items-center justify-between border-t border-[#F1F5F9] dark:border-[#362666] pt-2 text-[12px]">
            <button
              type="button"
              onClick={() => onChange(formatToLocalInput(new Date()))}
              className="font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:underline cursor-pointer"
            >
              Ngay bây giờ
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-[6px] bg-[#6D28D9] px-3 py-1 font-medium text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
            >
              Xong
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
