import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  FileCode2,
  FileText,
  FlaskConical,
  FolderTree,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Paperclip,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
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
    ],
  },
  {
    label: 'Quản lý nội dung học tập',
    items: [
      { to: ROUTES.ADMIN.CATEGORIES, label: 'Danh mục', icon: <FolderTree className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.COURSES, label: 'Khóa học', icon: <BookOpen className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.CHAPTERS, label: 'Chương học', icon: <Layers className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.LESSONS, label: 'Bài học', icon: <FileText className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.LEARNING_RESOURCES, label: 'Tài nguyên học tập', icon: <Paperclip className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Quản lý thực hành',
    items: [
      { to: ROUTES.ADMIN.PROBLEMS, label: 'Bài tập lập trình', icon: <FileCode2 className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.PROGRAMMING_LANGUAGES, label: 'Ngôn ngữ lập trình', icon: <Cpu className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.TEST_CASES, label: 'Bộ kiểm thử', icon: <FlaskConical className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.SUBMISSIONS, label: 'Bài nộp & Kết quả chấm', icon: <History className="h-4 w-4" /> },
    ],
  },
  {
    label: 'AI và hệ thống',
    items: [
      { to: ROUTES.ADMIN.AI_MONITORING, label: 'Theo dõi AI/RAG', icon: <Activity className="h-4 w-4" /> },
      { to: ROUTES.ADMIN.AI_STATS, label: 'Thống kê sử dụng AI', icon: <BarChart3 className="h-4 w-4" /> },
    ],
  },
];

const ADMIN_ROUTE_TITLES: Record<string, string> = {
  [ROUTES.ADMIN.DASHBOARD]: 'Tổng quan quản trị',
  [ROUTES.ADMIN.USERS]: 'Quản lý người dùng',
  [ROUTES.ADMIN.CATEGORIES]: 'Quản lý danh mục',
  [ROUTES.ADMIN.COURSES]: 'Quản lý khóa học',
  [ROUTES.ADMIN.CHAPTERS]: 'Quản lý chương học',
  [ROUTES.ADMIN.LESSONS]: 'Quản lý bài học',
  [ROUTES.ADMIN.LEARNING_RESOURCES]: 'Quản lý tài nguyên học tập',
  [ROUTES.ADMIN.PROBLEMS]: 'Quản lý bài tập lập trình',
  [ROUTES.ADMIN.PROGRAMMING_LANGUAGES]: 'Quản lý ngôn ngữ lập trình',
  [ROUTES.ADMIN.TEST_CASES]: 'Quản lý bộ kiểm thử',
  [ROUTES.ADMIN.SUBMISSIONS]: 'Theo dõi bài nộp & kết quả chấm',
  [ROUTES.ADMIN.AI_MONITORING]: 'Theo dõi AI và RAG',
  [ROUTES.ADMIN.AI_STATS]: 'Thống kê sử dụng AI',
};

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = ADMIN_ROUTE_TITLES[location.pathname] ?? 'Quản trị CodeLearn';

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-white border-r border-[#1E293B]">
      <div className="h-14 px-4 border-b border-[#1E293B] flex items-center justify-between shrink-0">
        <NavLink
          to={ROUTES.ADMIN.DASHBOARD}
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2 font-semibold text-white"
        >
          <BrandLogo size="sm" textClassName="text-[16px] text-white" />
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#1E293B] text-[#94A3B8] border border-[#334155]">
            Admin
          </span>
        </NavLink>
        <IconButton
          label="Đóng menu"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-[#B3B3B3] hover:text-white hover:bg-[#1C1C1E]"
          size="sm"
        >
          <X className="h-4 w-4" />
        </IconButton>
      </div>

      <nav aria-label="Điều hướng quản trị" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#888888]">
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
                          ? 'bg-[#1C1C1E] text-[#00D4A4] border border-[#2C2C2E]'
                          : 'text-[#B3B3B3] hover:bg-[#141416] hover:text-white border border-transparent'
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

      <div className="p-3 border-t border-[#1F1F1F] space-y-2 shrink-0">
        {user && (
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] bg-[#141416] border border-[#1F1F1F]">
            <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-white truncate">{user.fullName}</p>
              <p className="text-[11px] text-[#888888] truncate">{user.email}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] font-medium text-[#FCA5A5] hover:bg-[#2A1515] transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-[268px] max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-[#E5E5E5] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <IconButton
              label="Mở menu quản trị"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden"
              size="sm"
            >
              <Menu className="h-5 w-5" />
            </IconButton>
            <div className="flex items-center gap-2 text-[13px] text-[#5A5A5C] truncate">
              <span className="hidden sm:inline">Quản trị</span>
              <span className="hidden sm:inline text-[#A8A8AA]">/</span>
              <span className="font-medium text-[#0A0A0A] truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle size="sm" />
            {env.useMock && <Badge tone="neutral">Demo Store</Badge>}
            <Badge tone="info" icon={<ShieldCheck className="h-3 w-3" />}>
              Admin
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
