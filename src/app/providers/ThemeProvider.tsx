import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark';
export type AccentPreset = 'default' | 'catppuccin' | 'tokyo-night' | 'nord' | 'gruvbox';

export const ACCENT_PRESETS: readonly AccentPreset[] = [
  'default',
  'catppuccin',
  'tokyo-night',
  'nord',
  'gruvbox',
];

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  accent: AccentPreset;
  setAccent: (accent: AccentPreset) => void;
}

const STORAGE_KEY = 'codelearn_theme';
const ACCENT_STORAGE_KEY = 'codelearn_accent';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialAccent(): AccentPreset {
  if (typeof window === 'undefined') return 'default';
  const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
  if (
    saved === 'default' ||
    saved === 'catppuccin' ||
    saved === 'tokyo-night' ||
    saved === 'nord' ||
    saved === 'gruvbox'
  ) {
    return saved;
  }
  return 'default';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [accent, setAccentState] = useState<AccentPreset>(getInitialAccent);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.accent = accent;
    localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  }, [accent]);

  const setTheme = (mode: ThemeMode) => setThemeState(mode);
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setAccent = (next: AccentPreset) => setAccentState(next);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, accent, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
