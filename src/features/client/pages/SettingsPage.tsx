import {
  Check,
  KeyRound,
  Moon,
  Palette,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  ACCENT_PRESETS,
  useTheme,
  type AccentPreset,
} from '@/app/providers/ThemeProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { ChangePasswordPage } from '@/features/client/pages/ChangePasswordPage';
import { ProfilePage } from '@/features/client/pages/ProfilePage';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { cn } from '@/shared/utils/cn';

type SettingsTab = 'appearance' | 'profile' | 'security';

interface ThemeCardMeta {
  label: string;
  subtitle: string;
  light: { canvas: string; surface: string; border: string; primary: string; text: string };
  dark: { canvas: string; surface: string; border: string; primary: string; text: string };
}

const THEME_CARDS: Record<AccentPreset, ThemeCardMeta> = {
  default: {
    label: 'CodeLearn',
    subtitle: 'Tím mặc định · Cân bằng, rõ nét',
    light: { canvas: '#F8FAFC', surface: '#FFFFFF', border: '#E5E1EF', primary: '#6D28D9', text: '#171329' },
    dark: { canvas: '#0F0B1E', surface: '#1A1333', border: '#312659', primary: '#8B5CF6', text: '#F8FAFC' },
  },
  github: {
    label: 'GitHub Primer',
    subtitle: 'Xanh kỹ thuật · Chuẩn đọc code',
    light: { canvas: '#F6F8FA', surface: '#FFFFFF', border: '#D0D7DE', primary: '#0969DA', text: '#1F2328' },
    dark: { canvas: '#0D1117', surface: '#161B22', border: '#30363D', primary: '#2F81F7', text: '#F0F6FC' },
  },
  emerald: {
    label: 'Emerald Code',
    subtitle: 'Xanh thực chiến · Luyện thuật toán',
    light: { canvas: '#F8FAFC', surface: '#FFFFFF', border: '#DCE4EC', primary: '#059669', text: '#0F172A' },
    dark: { canvas: '#121212', surface: '#1C1C1C', border: '#2E2E2E', primary: '#10B981', text: '#F3F4F6' },
  },
  nord: {
    label: 'Nord',
    subtitle: 'Snow / Polar · Dịu mắt học đêm',
    light: { canvas: '#ECEFF4', surface: '#F8FAFC', border: '#D8DEE9', primary: '#5E81AC', text: '#2E3440' },
    dark: { canvas: '#242933', surface: '#2E3440', border: '#434C5E', primary: '#88C0D0', text: '#ECEFF4' },
  },
  flexoki: {
    label: 'Flexoki',
    subtitle: 'Giấy & Mực in · Đọc bài giảng dài',
    light: { canvas: '#F2F0E5', surface: '#FFFCF0', border: '#DAD8CE', primary: '#24837B', text: '#100F0F' },
    dark: { canvas: '#100F0F', surface: '#1C1B1A', border: '#343331', primary: '#3AA99F', text: '#CECDC3' },
  },
  'rose-pine': {
    label: 'Rosé Pine',
    subtitle: 'Dawn / Main · Kem ấm & thông xanh',
    light: { canvas: '#FAF4ED', surface: '#FFFDF9', border: '#DFDAD9', primary: '#286983', text: '#575279' },
    dark: { canvas: '#191724', surface: '#1F1D2E', border: '#393552', primary: '#9CCFD8', text: '#E0DEF4' },
  },
};

export function SettingsPage() {
  const { theme, setTheme, accent, setAccent } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab');
  const activeTab: SettingsTab =
    rawTab === 'profile' || rawTab === 'security' || rawTab === 'appearance'
      ? rawTab
      : 'appearance';

  const setActiveTab = (tab: SettingsTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const navItems: Array<{ key: SettingsTab; label: string; icon: typeof Palette }> = [
    { key: 'appearance', label: 'Giao diện', icon: Palette },
    { key: 'profile', label: 'Hồ sơ cá nhân', icon: UserIcon },
    { key: 'security', label: 'Đổi mật khẩu', icon: KeyRound },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Cài đặt' },
        ]}
      />

      <PageHeader
        title="Cài đặt"
        description="Tùy chỉnh giao diện hiển thị, quản lý hồ sơ cá nhân và bảo mật tài khoản."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Settings Sidebar */}
        <aside className="lg:col-span-3 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-2.5 space-y-1 lg:sticky lg:top-20">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[8px] text-[13.5px] font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold'
                    : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-ink)]'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right Content Area */}
        <section className="lg:col-span-9 min-w-0">
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Chế độ Sáng / Tối */}
              <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-[var(--color-ink)]">
                    Chế độ hiển thị
                  </h2>
                  <p className="text-[13px] text-[var(--color-stone)] mt-0.5">
                    Chọn nền sáng hoặc nền tối phù hợp với môi trường học tập của bạn.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={cn(
                      'flex items-center justify-between gap-3 p-3.5 rounded-[10px] border text-left transition-all cursor-pointer',
                      theme === 'light'
                        ? 'border-[var(--color-primary)] bg-[var(--color-brand-soft)] ring-2 ring-[var(--color-primary)]/20'
                        : 'border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/50 hover:border-[var(--color-primary)]/50'
                    )}
                  >
                    <span className="inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-[var(--color-ink)]">
                      <Sun className="h-4 w-4 text-[#D97706]" />
                      Chế độ sáng
                    </span>
                    {theme === 'light' && <Check className="h-4 w-4 text-[var(--color-brand)]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={cn(
                      'flex items-center justify-between gap-3 p-3.5 rounded-[10px] border text-left transition-all cursor-pointer',
                      theme === 'dark'
                        ? 'border-[var(--color-primary)] bg-[var(--color-brand-soft)] ring-2 ring-[var(--color-primary)]/20'
                        : 'border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/50 hover:border-[var(--color-primary)]/50'
                    )}
                  >
                    <span className="inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-[var(--color-ink)]">
                      <Moon className="h-4 w-4 text-[#8B5CF6]" />
                      Chế độ tối
                    </span>
                    {theme === 'dark' && <Check className="h-4 w-4 text-[var(--color-brand)]" />}
                  </button>
                </div>
              </div>

              {/* Bộ màu giao diện toàn trang */}
              <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-[var(--color-ink)]">
                    Bộ giao diện (Theme)
                  </h2>
                  <p className="text-[13px] text-[var(--color-stone)] mt-0.5">
                    Áp dụng đồng bộ màu nền, bề mặt thẻ, viền và điểm nhấn trên toàn bộ nền tảng.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {ACCENT_PRESETS.map((preset) => {
                    const meta = THEME_CARDS[preset];
                    const pal = theme === 'dark' ? meta.dark : meta.light;
                    const active = accent === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAccent(preset)}
                        className={cn(
                          'group text-left rounded-[12px] border p-3 transition-all cursor-pointer',
                          active
                            ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/25 bg-[var(--color-brand-soft)]/50'
                            : 'border-[var(--color-hairline)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/50'
                        )}
                      >
                        {/* Mini UI Preview */}
                        <div
                          className="h-24 rounded-[8px] border p-2.5 flex flex-col justify-between mb-3"
                          style={{
                            backgroundColor: pal.canvas,
                            borderColor: pal.border,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full bg-[#EF4444]/80" />
                              <span className="h-2 w-2 rounded-full bg-[#F59E0B]/80" />
                              <span className="h-2 w-2 rounded-full bg-[#22C55E]/80" />
                            </div>
                            <span
                              className="h-2.5 w-10 rounded-full"
                              style={{ backgroundColor: pal.primary }}
                            />
                          </div>
                          <div
                            className="rounded-[6px] border p-2 space-y-1.5"
                            style={{
                              backgroundColor: pal.surface,
                              borderColor: pal.border,
                            }}
                          >
                            <div
                              className="h-2 w-2/3 rounded-full opacity-80"
                              style={{ backgroundColor: pal.text }}
                            />
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-1.5 w-1/3 rounded-full"
                                style={{ backgroundColor: pal.primary }}
                              />
                              <span
                                className="h-1.5 w-1/4 rounded-full opacity-35"
                                style={{ backgroundColor: pal.text }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[var(--color-ink)] truncate">
                              {meta.label}
                            </p>
                            <p className="text-[11.5px] text-[var(--color-muted)] truncate">
                              {meta.subtitle}
                            </p>
                          </div>
                          {active && (
                            <span className="h-5 w-5 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center shrink-0">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && <ProfilePage embedded />}

          {activeTab === 'security' && <ChangePasswordPage embedded />}
        </section>
      </div>
    </div>
  );
}
