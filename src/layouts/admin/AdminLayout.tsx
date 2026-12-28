import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Compass,
  Cpu,
  ExternalLink,
  FileCode2,
  FileText,
  FolderTree,
  HelpCircle,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareText,
  Search,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { AccentSwitcher } from '@/shared/components/ui/AccentSwitcher';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { CommandPalette, type CommandPaletteItem } from '@/shared/components/ui/CommandPalette';
import { IconButton } from '@/shared/components/ui/IconButton';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { cn } from '@/shared/utils/cn';

interface AdminNavGroup {
  label: string;
  items: Array<{ to: string; label: string; icon: ReactNode }>;
}

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: 'Tổng quan',
    items: [
      { to: ROUTES.ADMIN.DASHBOARD, label: 'Tổng quan quản trị', icon: <LayoutDashboard className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Quản lý người học',
    items: [
      { to: ROUTES.ADMIN.USERS, label: 'Người dùng', icon: <Users className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.BADGES, label: 'Thành tích & Huy hiệu', icon: <Award className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Quản lý nội dung học tập',
    items: [
      { to: ROUTES.ADMIN.CATEGORIES, label: 'Danh mục', icon: <FolderTree className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.COURSES, label: 'Khóa học', icon: <BookOpen className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.ROADMAPS, label: 'Lộ trình học tập', icon: <Compass className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.CHAPTERS, label: 'Chương học', icon: <Layers className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.LESSONS, label: 'Bài học', icon: <FileText className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Quản lý thực hành',
    items: [
      { to: ROUTES.ADMIN.PROBLEMS, label: 'Bài tập lập trình', icon: <FileCode2 className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.CONTESTS, label: 'Kỳ thi lập trình', icon: <Trophy className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.PROGRAMMING_LANGUAGES, label: 'Ngôn ngữ lập trình', icon: <Cpu className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.SUBMISSIONS, label: 'Bài nộp & Kết quả chấm', icon: <History className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Quản lý AI',
    items: [
      { to: ROUTES.ADMIN.AI_MONITORING, label: 'Theo dõi AI/RAG', icon: <Activity className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.AI_STATS, label: 'Thống kê sử dụng AI', icon: <BarChart3 className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { to: ROUTES.ADMIN.REVIEWS, label: 'Đánh giá khóa học', icon: <MessageSquareText className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.FAQS, label: 'Câu hỏi FAQ', icon: <HelpCircle className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.NOTIFICATIONS, label: 'Quản lý thông báo', icon: <Bell className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.COMMUNITY_CHAT, label: 'Chat cộng đồng', icon: <MessageCircle className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.AUDIT_LOGS, label: 'Nhật ký hệ thống', icon: <ShieldCheck className="h-4 w-4" /> },
    ],
  },
];

const ADMIN_ROUTE_TITLES: Record<string, string> = {
  [ROUTES.ADMIN.DASHBOARD]: 'Tổng quan quản trị',
  [ROUTES.ADMIN.USERS]: 'Quản lý người dùng',
  [ROUTES.ADMIN.BADGES]: 'Quản lý thành tích & huy hiệu',
  [ROUTES.ADMIN.CATEGORIES]: 'Quản lý danh mục',
  [ROUTES.ADMIN.COURSES]: 'Quản lý khóa học',
  [ROUTES.ADMIN.ROADMAPS]: 'Quản lý lộ trình học tập',
  [ROUTES.ADMIN.CHAPTERS]: 'Quản lý chương học',
  [ROUTES.ADMIN.LESSONS]: 'Quản lý bài học',
  [ROUTES.ADMIN.REVIEWS]: 'Quản lý đánh giá khóa học',
  [ROUTES.ADMIN.FAQS]: 'Quản lý FAQ',
  [ROUTES.ADMIN.PROBLEMS]: 'Quản lý bài tập lập trình',
  [ROUTES.ADMIN.CONTESTS]: 'Quản lý kỳ thi lập trình',
  [ROUTES.ADMIN.PROGRAMMING_LANGUAGES]: 'Quản lý ngôn ngữ lập trình',
  [ROUTES.ADMIN.SUBMISSIONS]: 'Theo dõi bài nộp & kết quả chấm',
  [ROUTES.ADMIN.AI_MONITORING]: 'Theo dõi AI và RAG',
  [ROUTES.ADMIN.AI_STATS]: 'Thống kê sử dụng AI',
  [ROUTES.ADMIN.NOTIFICATIONS]: 'Quản lý thông báo',
  [ROUTES.ADMIN.COMMUNITY_CHAT]: 'Quản lý Chat Cộng Đồng',
  [ROUTES.ADMIN.AUDIT_LOGS]: 'Nhật ký hệ thống',
};

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backendHealth, setBackendHealth] = useState<'checking' | 'healthy' | 'degraded' | 'offline'>(
    env.useMock ? 'healthy' : 'checking'
  );
  const [healthTooltip, setHealthTooltip] = useState(
    env.useMock ? 'Đang chạy chế độ dữ liệu mô phỏng (Mock)' : 'Đang kiểm tra kết nối Backend...'
  );

  const checkBackendHealth = useCallback(async () => {
    if (env.useMock) return;
    const healthUrl = `${env.apiBaseUrl.replace(/\/api\/?$/, '')}/health`;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(healthUrl, { signal: controller.signal });
      const data = (await res.json().catch(() => null)) as
        | { status?: string; postgres?: string; redis?: string }
        | null;

      if (res.ok) {
        setBackendHealth('healthy');
        setHealthTooltip(
          `Kết nối Backend ổn định (PostgreSQL: ${data?.postgres ?? 'Connected'}, Redis: ${data?.redis ?? 'Connected'})`
        );
      } else {
        setBackendHealth('degraded');
        setHealthTooltip(
          `Backend phản hồi ${res.status} (PostgreSQL: ${data?.postgres ?? '?'}, Redis: ${data?.redis ?? '?'})`
        );
      }
    } catch {
      setBackendHealth('offline');
      setHealthTooltip('Không thể kết nối tới Backend API. Nhấn để thử kiểm tra lại.');
    } finally {
      window.clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    if (env.useMock) return;
    void checkBackendHealth();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkBackendHealth();
      }
    }, 25000);
    return () => window.clearInterval(timer);
  }, [checkBackendHealth]);

  const pageTitle = ADMIN_ROUTE_TITLES[location.pathname] ?? 'Quản trị CodeLearn';
  const [commandOpen, setCommandOpen] = useState(false);

  const adminCommandItems = useMemo<CommandPaletteItem[]>(
    () =>
      ADMIN_NAV_GROUPS.flatMap((group) =>
        group.items.map((item) => ({
          id: `adm-${item.to}`,
          label: item.label,
          group: group.label,
          to: item.to,
          keywords: `${group.label} ${item.label}`,
          icon: 'admin' as const,
        }))
      ),
    []
  );

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.CLIENT.HOME, { replace: true });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1A1033] text-white border-r border-[#362666]">
      <div className="h-14 px-4 border-b border-[#362666] flex items-center justify-between shrink-0">
        <NavLink
          to={ROUTES.ADMIN.DASHBOARD}
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2 font-semibold text-white"
        >
          <BrandLogo size="sm" textClassName="text-[16px] text-white" />
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#241747] text-[#E9D5FF] border border-[#4C1D95]">
            Admin
          </span>
        </NavLink>
        <IconButton
          label="Đóng menu"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-[#B4ACC9] hover:text-white hover:bg-[#241747]"
          size="sm"
        >
          <X className="h-4 w-4" />
        </IconButton>
      </div>

      <nav aria-label="Điều hướng quản trị" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9E95B8]">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] font-medium transition-colors',
                        isActive
                          ? 'bg-[#6D28D9]/35 text-white border border-[#9333EA]/50'
                          : 'text-[#D8D2E8] hover:bg-[#241747] hover:text-white border border-transparent'
                      )
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#362666] space-y-2 shrink-0">
        {user && (
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-[8px] bg-[#241747] border border-[#4C1D95]/70">
            <Avatar
              name={user.fullName}
              src={user.avatarUrl}
              size="sm"
              className="ring-1 ring-[#9333EA]/50"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-white truncate">{user.fullName}</p>
              <p className="text-[11.5px] text-[#D8D2E8] truncate" title={user.email}>
                {user.email}
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] font-medium text-[#FCA5A5] hover:bg-[#3B1835] hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 animate-backdrop-in" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-[268px] max-w-[85vw] h-full animate-page-in">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-[var(--color-surface)] border-b border-[var(--color-hairline)] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <IconButton
              label="Mở menu quản trị"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden"
              size="sm"
            >
              <Menu className="h-5 w-5" />
            </IconButton>
            <div className="flex items-center gap-2 text-[13px] text-[var(--color-stone)] truncate">
              <span className="hidden sm:inline">Quản trị</span>
              <span className="hidden sm:inline text-[var(--color-muted)]">/</span>
              <span className="font-medium text-[var(--color-ink)] truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Tìm nhanh trang quản trị (Ctrl + K)"
              className="hidden sm:inline-flex items-center gap-2 h-7 px-2.5 rounded-[6px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] hover:border-[var(--color-brand)]/40 text-[12px] text-[var(--color-stone)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Tìm nhanh</span>
              <kbd className="px-1 py-0.5 rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] font-mono text-[10px] text-[var(--color-muted)]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => void checkBackendHealth()}
              title={healthTooltip}
              className={cn(
                'inline-flex items-center gap-2 h-7 px-2.5 rounded-full border text-[12px] font-medium transition-colors cursor-pointer',
                backendHealth === 'healthy'
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-[#166534] dark:bg-[#052E16]/70 dark:text-[#4ADE80]'
                  : backendHealth === 'degraded'
                    ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-[#92400E] dark:bg-[#451A03]/60 dark:text-[#FBBF24]'
                    : backendHealth === 'offline'
                      ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#991B1B] dark:bg-[#450A0A]/60 dark:text-[#F87171]'
                      : 'border-[var(--color-hairline)] bg-[var(--color-surface-soft)] text-[var(--color-stone)]'
              )}
            >
              <span className="relative flex h-2 w-2 shrink-0">
                {backendHealth === 'healthy' && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                )}
                <span
                  className={cn(
                    'relative inline-flex rounded-full h-2 w-2',
                    backendHealth === 'healthy'
                      ? 'bg-[#16A34A] dark:bg-[#4ADE80]'
                      : backendHealth === 'degraded'
                        ? 'bg-[#F59E0B]'
                        : backendHealth === 'offline'
                          ? 'bg-[#DC2626]'
                          : 'bg-[#94A3B8]'
                  )}
                />
              </span>
              <span className="hidden md:inline">
                {backendHealth === 'healthy'
                  ? 'Realtime'
                  : backendHealth === 'degraded'
                    ? 'Cảnh báo'
                    : backendHealth === 'offline'
                      ? 'Mất kết nối'
                      : 'Đang kiểm tra'}
              </span>
            </button>
            <Link
              to={ROUTES.CLIENT.HOME}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[6px] border border-[#E5E1EF] bg-white hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#6D28D9] text-[12.5px] font-medium text-[#3B3254] dark:border-[#4C3488] dark:bg-[#241747] dark:text-[#E9D5FF] dark:hover:bg-[#2E1F59] dark:hover:border-[#7C3AED] dark:hover:text-white transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trang học viên</span>
            </Link>
            <AccentSwitcher size="sm" />
            <ThemeToggle size="sm" />
            <Badge tone="info" icon={<ShieldCheck className="h-3 w-3" />}>
              Admin
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <div key={location.pathname} className="animate-page-in">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        mode="admin"
        adminItems={adminCommandItems}
      />
    </div>
  );
}
