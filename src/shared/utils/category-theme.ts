import type { BadgeTone } from '@/shared/components/ui/Badge';

export interface CategoryTheme {
  accentHex: string;
  bgSoft: string;
  border: string;
  text: string;
  badgeTone: BadgeTone;
  shortLabel: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  'cat-programming': {
    accentHex: '#1769D2',
    bgSoft: '#EAF3FF',
    border: '#BFDBFE',
    text: '#123B75',
    badgeTone: 'info',
    shortLabel: 'Nền tảng',
  },
  'cat-dsa': {
    accentHex: '#6842A6',
    bgSoft: '#F1EAFE',
    border: '#D7C2FA',
    text: '#512E8E',
    badgeTone: 'purple',
    shortLabel: 'Giải thuật',
  },
  'cat-languages': {
    accentHex: '#E87524',
    bgSoft: '#FFF0E3',
    border: '#FAD0AD',
    text: '#B85411',
    badgeTone: 'orange',
    shortLabel: 'Ngôn ngữ',
  },
  'cat-frontend': {
    accentHex: '#087F8C',
    bgSoft: '#DFF7F5',
    border: '#99E2DC',
    text: '#065F69',
    badgeTone: 'teal',
    shortLabel: 'Frontend',
  },
  'cat-backend': {
    accentHex: '#123B75',
    bgSoft: '#EAF3FF',
    border: '#BFD4F2',
    text: '#123B75',
    badgeTone: 'brand',
    shortLabel: 'Backend',
  },
  'cat-database': {
    accentHex: '#16834A',
    bgSoft: '#E5F7EC',
    border: '#A7E6BE',
    text: '#126438',
    badgeTone: 'success',
    shortLabel: 'CSDL',
  },
  'cat-devtools': {
    accentHex: '#C73535',
    bgSoft: '#FDECEC',
    border: '#F8C2C2',
    text: '#9B2424',
    badgeTone: 'error',
    shortLabel: 'Công cụ',
  },
};

const DEFAULT_THEME: CategoryTheme = {
  accentHex: '#1769D2',
  bgSoft: '#EAF3FF',
  border: '#BFDBFE',
  text: '#123B75',
  badgeTone: 'info',
  shortLabel: 'Lập trình',
};

export function getCategoryTheme(categoryId?: string | null): CategoryTheme {
  if (!categoryId) return DEFAULT_THEME;
  return CATEGORY_THEMES[categoryId] ?? DEFAULT_THEME;
}
