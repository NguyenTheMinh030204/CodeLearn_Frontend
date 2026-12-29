import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { ACCENT_PRESETS, useTheme, type AccentPreset } from '@/app/providers/ThemeProvider';
import { IconButton } from '@/shared/components/ui/IconButton';
import { cn } from '@/shared/utils/cn';

interface ThemePaletteMeta {
  label: string;
  subtitle: string;
  lightSwatches: [string, string, string];
  darkSwatches: [string, string, string];
}

const THEME_PALETTE_META: Record<AccentPreset, ThemePaletteMeta> = {
  default: {
    label: 'CodeLearn',
    subtitle: 'Mặc định · Violet',
    lightSwatches: ['#F8FAFC', '#FFFFFF', '#6D28D9'],
    darkSwatches: ['#0F0B1E', '#1A1333', '#8B5CF6'],
  },
  github: {
    label: 'GitHub Primer',
    subtitle: 'Chuẩn đọc code',
    lightSwatches: ['#F6F8FA', '#FFFFFF', '#0969DA'],
    darkSwatches: ['#0D1117', '#161B22', '#2F81F7'],
  },
  emerald: {
    label: 'Emerald Code',
    subtitle: 'Luyện thuật toán',
    lightSwatches: ['#F8FAFC', '#FFFFFF', '#059669'],
    darkSwatches: ['#121212', '#1C1C1C', '#10B981'],
  },
  nord: {
    label: 'Nord',
    subtitle: 'Snow / Polar',
    lightSwatches: ['#ECEFF4', '#F8FAFC', '#5E81AC'],
    darkSwatches: ['#242933', '#2E3440', '#88C0D0'],
  },
  flexoki: {
    label: 'Flexoki',
    subtitle: 'Paper / Ink',
    lightSwatches: ['#F2F0E5', '#FFFCF0', '#24837B'],
    darkSwatches: ['#100F0F', '#1C1B1A', '#3AA99F'],
  },
  'rose-pine': {
    label: 'Rosé Pine',
    subtitle: 'Dawn / Main',
    lightSwatches: ['#FAF4ED', '#FFFDF9', '#286983'],
    darkSwatches: ['#191724', '#1F1D2E', '#9CCFD8'],
  },
};

export function AccentSwitcher({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const { theme, accent, setAccent } = useTheme();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={boxRef} className="relative">
      <IconButton
        label="Chọn chủ đề giao diện"
        title="Đổi bộ màu giao diện toàn trang"
        variant="outline"
        size={size}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Palette className="h-4 w-4 text-[var(--color-brand)]" />
      </IconButton>

      {open && (
        <div className="absolute right-0 mt-2 w-60 rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-2 shadow-lg z-50 animate-dropdown-in">
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
            Bộ giao diện ({theme === 'dark' ? 'Tối' : 'Sáng'})
          </p>
          <div className="mt-1 space-y-1">
            {ACCENT_PRESETS.map((preset) => {
              const meta = THEME_PALETTE_META[preset];
              const swatches = theme === 'dark' ? meta.darkSwatches : meta.lightSwatches;
              const isActive = accent === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAccent(preset);
                    setOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-[8px] text-left transition-colors cursor-pointer',
                    isActive
                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-ink)]'
                      : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-soft)]'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center -space-x-1 shrink-0">
                      {swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="h-3.5 w-3.5 rounded-full ring-1 ring-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-tight truncate">
                        {meta.label}
                      </p>
                      <p className="text-[11px] text-[var(--color-muted)] leading-tight">
                        {meta.subtitle}
                      </p>
                    </div>
                  </div>
                  {isActive && <Check className="h-3.5 w-3.5 text-[var(--color-brand)] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
