import type { CvThemeColors } from './types';

export interface CvColorPreset {
  id: string;
  name: string;
  theme: CvThemeColors;
}

export const CV_GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Serif:ital,wght@0,400;0,600;0,700;1,400;1,600&display=swap';

export const CV_FONT_STACKS = {
  classicSerif: "'Noto Serif', 'Times New Roman', Georgia, serif",
  technicalSans: "'Inter', 'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
  modernSans: "'Be Vietnam Pro', 'Inter', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
} as const;

export const CV_COLOR_PRESETS: CvColorPreset[] = [
  {
    id: 'professional-blue',
    name: 'Professional Blue',
    theme: {
      primaryColor: '#1E3A8A',
      textColor: '#1E293B',
      secondaryTextColor: '#526071',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F1F5F9',
    },
  },
  {
    id: 'modern-purple',
    name: 'Modern Purple',
    theme: {
      primaryColor: '#6D28D9',
      textColor: '#202033',
      secondaryTextColor: '#6B6B80',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F5F3FF',
    },
  },
  {
    id: 'elegant-black',
    name: 'Elegant Black',
    theme: {
      primaryColor: '#111827',
      textColor: '#1F2937',
      secondaryTextColor: '#5B6472',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F3F4F6',
    },
  },
  {
    id: 'forest-green',
    name: 'Forest Green',
    theme: {
      primaryColor: '#1F6E5C',
      textColor: '#1F2937',
      secondaryTextColor: '#526660',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F0F7F5',
    },
  },
  {
    id: 'minimal-gray',
    name: 'Minimal Gray',
    theme: {
      primaryColor: '#334155',
      textColor: '#1E293B',
      secondaryTextColor: '#64748B',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F8FAFC',
    },
  },
  {
    id: 'classic-burgundy',
    name: 'Classic Burgundy',
    theme: {
      primaryColor: '#881337',
      textColor: '#1F2937',
      secondaryTextColor: '#646872',
      pageBackground: '#FFFFFF',
      sectionBackground: '#FDF2F4',
    },
  },
];

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{6})$/;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_REGEX.test(value.trim());
}

export function normalizeHexInput(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '#';
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return withHash.slice(0, 7).toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim();
  if (!isValidHexColor(clean)) return null;
  const r = Number.parseInt(clean.slice(1, 3), 16);
  const g = Number.parseInt(clean.slice(3, 5), 16);
  const b = Number.parseInt(clean.slice(5, 7), 16);
  return [r, g, b];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Calculates WCAG 2.1 contrast ratio between two 6-digit hex colors (range 1..21).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 21;
  const lumA = relativeLuminance(...rgbA);
  const lumB = relativeLuminance(...rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getThemeContrastWarnings(
  theme: CvThemeColors,
  supportsSectionBackground: boolean
): string[] {
  const warnings: string[] = [];

  const bodyContrast = getContrastRatio(theme.textColor, theme.pageBackground);
  if (bodyContrast < 4.5) {
    warnings.push(
      `Độ tương phản giữa Màu chữ chính và Màu nền CV đang thấp (${bodyContrast.toFixed(1)}:1, nên ≥ 4.5:1). Hãy chọn chữ đậm hơn hoặc nền sáng hơn.`
    );
  }

  const secondaryContrast = getContrastRatio(theme.secondaryTextColor, theme.pageBackground);
  if (secondaryContrast < 3.0) {
    warnings.push(
      `Màu chữ phụ quá gần với Màu nền CV (${secondaryContrast.toFixed(1)}:1, nên ≥ 3.0:1).`
    );
  }

  const primaryContrast = getContrastRatio(theme.primaryColor, theme.pageBackground);
  if (primaryContrast < 3.0) {
    warnings.push(
      `Màu chủ đạo có độ tương phản thấp trên nền CV (${primaryContrast.toFixed(1)}:1, nên ≥ 3.0:1).`
    );
  }

  if (supportsSectionBackground) {
    const sectionTextContrast = getContrastRatio(theme.textColor, theme.sectionBackground);
    if (sectionTextContrast < 4.5) {
      warnings.push(
        `Chữ chính trên Màu nền khu vực phụ khó đọc (${sectionTextContrast.toFixed(1)}:1, nên ≥ 4.5:1).`
      );
    }
  }

  return warnings;
}

export function themesEqual(a: CvThemeColors, b: CvThemeColors): boolean {
  return (
    a.primaryColor.toUpperCase() === b.primaryColor.toUpperCase() &&
    a.textColor.toUpperCase() === b.textColor.toUpperCase() &&
    a.secondaryTextColor.toUpperCase() === b.secondaryTextColor.toUpperCase() &&
    a.pageBackground.toUpperCase() === b.pageBackground.toUpperCase() &&
    a.sectionBackground.toUpperCase() === b.sectionBackground.toUpperCase()
  );
}

export function hexWithAlpha(hex: string, alphaHex: string): string {
  return isValidHexColor(hex) ? `${hex}${alphaHex}` : hex;
}
