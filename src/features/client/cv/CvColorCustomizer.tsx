import { AlertTriangle, Check, RotateCcw } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { cn } from '@/shared/utils/cn';
import {
  CV_COLOR_PRESETS,
  getThemeContrastWarnings,
  isValidHexColor,
  normalizeHexInput,
  themesEqual,
} from './theme';
import type { CvThemeColors } from './types';

export interface CvColorCustomizerProps {
  theme: CvThemeColors;
  defaultTheme: CvThemeColors;
  supportsSectionBackground: boolean;
  onChange: (next: CvThemeColors) => void;
  onReset: () => void;
}

interface ColorFieldConfig {
  key: keyof CvThemeColors;
  label: string;
  hint: string;
}

export function CvColorCustomizer({
  theme,
  defaultTheme,
  supportsSectionBackground,
  onChange,
  onReset,
}: CvColorCustomizerProps) {
  const fields: ColorFieldConfig[] = [
    {
      key: 'primaryColor',
      label: 'Màu chủ đạo',
      hint: 'Họ tên, tiêu đề mục, điểm nhấn',
    },
    {
      key: 'textColor',
      label: 'Màu chữ chính',
      hint: 'Nội dung chính của CV',
    },
    {
      key: 'secondaryTextColor',
      label: 'Màu chữ phụ',
      hint: 'Liên hệ, thời gian, mô tả phụ',
    },
    {
      key: 'pageBackground',
      label: 'Màu nền CV',
      hint: 'Nên giữ màu trắng hoặc rất sáng',
    },
    ...(supportsSectionBackground
      ? [
          {
            key: 'sectionBackground' as const,
            label: 'Màu nền khu vực phụ',
            hint: 'Sidebar, phần đầu trang hoặc thẻ kỹ năng',
          },
        ]
      : []),
  ];

  const isDefault = themesEqual(theme, defaultTheme);
  const warnings = getThemeContrastWarnings(theme, supportsSectionBackground);

  const updateField = (key: keyof CvThemeColors, value: string) => {
    onChange({ ...theme, [key]: value });
  };

  return (
    <div className="space-y-5">
      {/* Header + Reset */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[13.5px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
            Bảng phối màu gợi ý
          </h3>
          <p className="text-[12px] text-[#777789] dark:text-[#94A3B8]">
            Áp dụng tức thì mà không làm thay đổi bố cục hoặc font chữ.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={isDefault}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          onClick={onReset}
        >
          Mặc định
        </Button>
      </div>

      {/* Presets Grid */}
      <div className="grid grid-cols-2 gap-2">
        {CV_COLOR_PRESETS.map((preset) => {
          const active = themesEqual(theme, preset.theme);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange({ ...preset.theme })}
              className={cn(
                'flex items-center justify-between gap-2 rounded-[8px] border px-2.5 py-2 text-left transition-colors cursor-pointer',
                active
                  ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-[#2E1F59]/60 dark:border-[#A855F7]'
                  : 'border-[#E8E7EF] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] hover:border-[#C4B5FD]'
              )}
            >
              <div className="min-w-0">
                <span className="block text-[12px] font-medium text-[#202033] dark:text-[#F1F5F9] truncate">
                  {preset.name}
                </span>
                <div className="mt-1 flex items-center gap-1">
                  {[
                    preset.theme.primaryColor,
                    preset.theme.textColor,
                    preset.theme.secondaryTextColor,
                    preset.theme.sectionBackground,
                  ].map((hex, i) => (
                    <span
                      key={`${preset.id}-${i}`}
                      className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              {active && <Check className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#A855F7] shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Individual Color Controls */}
      <div className="pt-3 border-t border-[#E8E7EF] dark:border-[#1E293B] space-y-3">
        <h3 className="text-[13.5px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
          Tùy chỉnh màu chi tiết
        </h3>

        <div className="space-y-2.5">
          {fields.map((field) => {
            const currentVal = theme[field.key];
            const safeColorPickerVal = isValidHexColor(currentVal)
              ? currentVal
              : defaultTheme[field.key];

            return (
              <div
                key={field.key}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] bg-[#FAFAFD] dark:bg-[#0F172A]/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <label
                    htmlFor={`cv-color-${field.key}`}
                    className="block text-[12.5px] font-medium text-[#202033] dark:text-[#F1F5F9]"
                  >
                    {field.label}
                  </label>
                  <span className="block text-[11px] text-[#777789] dark:text-[#94A3B8] truncate">
                    {field.hint}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    id={`cv-color-${field.key}`}
                    type="color"
                    value={safeColorPickerVal}
                    onChange={(e) => updateField(field.key, e.target.value.toUpperCase())}
                    aria-label={field.label}
                    className="h-8 w-8 rounded-[6px] border border-[#D4D2E0] dark:border-[#334155] bg-transparent cursor-pointer p-0.5"
                  />
                  <Input
                    value={currentVal}
                    onChange={(e) => updateField(field.key, normalizeHexInput(e.target.value))}
                    onBlur={() => {
                      if (!isValidHexColor(currentVal)) {
                        updateField(field.key, defaultTheme[field.key]);
                      }
                    }}
                    maxLength={7}
                    aria-label={`Mã HEX cho ${field.label}`}
                    className="w-[86px] h-8 font-mono text-[12px]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* WCAG Contrast Warnings */}
      {warnings.length > 0 && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] dark:bg-[#451A03]/40 dark:border-[#92400E] p-3 space-y-1.5 text-[12px] text-[#92400E] dark:text-[#FDE68A]"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Cảnh báo độ tương phản (WCAG)</span>
          </div>
          <ul className="list-disc pl-4 space-y-0.5">
            {warnings.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
