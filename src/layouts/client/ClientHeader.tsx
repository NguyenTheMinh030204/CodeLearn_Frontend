import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Bell,
  BookOpen,
  ChevronDown,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { useNotifications } from '@/app/providers/NotificationProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { Avatar } from '@/shared/components/ui/Avatar';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { Button } from '@/shared/components/ui/Button';
import { IconButton } from '@/shared/components/ui/IconButton';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { cn } from '@/shared/utils/cn';
import { formatRelativeTime } from '@/shared/utils/format';
import {
  HeaderCategoryMenu,
  MobileCategoryMenu,
  useHeaderCategories,
} from '@/layouts/client/HeaderCategoryMenu';

const MAIN_NAV = [
  { to: ROUTES.CLIENT.PROBLEMS, label: 'Luyện tập' },
  { to: ROUTES.CLIENT.LEADERBOARD, label: 'Bảng xếp hạng' },
];

export function ClientHeader() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();
  const {
    categories,
    coursesByCategory,
    loading: categoriesLoading,
  } = useHeaderCategories(user?.id ?? '');

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const recentNotifications = [...notifications]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setMobileOpen(false);
    navigate(`${ROUTES.CLIENT.COURSES}?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#241747]/95 backdrop-blur-sm border-b border-[#E5E1EF] dark:border-[#362666] shadow-xs print:hidden">
      <div className="w-full max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Logo + Main Nav */}
        <div className="flex items-center gap-2 xl:gap-6 min-w-0">
          <Link
            to={ROUTES.CLIENT.HOME}
            className="inline-flex items-center text-[#171329] dark:text-[#F8FAFC] shrink-0"
          >
            <BrandLogo size="md" textClassName="text-[17px] xl:text-[18px]" />
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-0.5 xl:gap-1">
            <HeaderCategoryMenu
              categories={categories}
              coursesByCategory={coursesByCategory}
              loading={categoriesLoading}
            />
            {MAIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
'px-2 xl:px-3 py-1.5 rounded-[6px] text-[13px] xl:text-[14px] font-medium transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-[#F3E8FF] text-[#6D28D9] dark:bg-[#6D28D9]/20 dark:text-[#E9D5FF]'
                      : 'text-[#625B75] hover:text-[#171329] hover:bg-[#F5F3FF] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] dark:hover:bg-[#211B3D]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right: Search, Notifications, User Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
            <Search className="h-4 w-4 text-[#888888] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm khóa học..."
              aria-label="Tìm kiếm khóa học"
              className="h-10 w-64 lg:w-80 xl:w-96 pl-10 pr-3.5 rounded-[10px] border border-[#E5E1EF] bg-[#F8FAFC] text-[14px] text-[#171329] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#6D28D9] focus:outline-none transition-colors dark:border-[#362666] dark:bg-[#1A1033] dark:text-[#F8FAFC] dark:focus:border-[#A855F7]"
            />
          </form>

          <ThemeToggle size="md" />

          {/* Notifications (Authenticated only) */}
          {user && (
            <div className="relative" ref={notifRef}>
              <IconButton
                label="Thông báo học tập"
                variant="outline"
                size="md"
                onClick={() => setNotifOpen((p) => !p)}
                className="relative"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6D28D9] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount > 9 ? '9+ ' : unreadCount}
                  </span>
                )}
              </IconButton>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-white border border-[#E5E5E5] rounded-[10px] shadow-lg overflow-hidden z-40 animate-dropdown-in ">
                  <div className="px-4 py-2.5 border-b border-[#EDEDED] flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#0A0A0A]">
                      Thông báo {unreadCount > 0 ? `(${unreadCount})` : ''}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-[11.5px] font-medium text-[#6D28D9] hover:underline"
                      >
                        Đánh dấu tất cả đã đọc
                      </button>
                    )}
                  </div>

                  {recentNotifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-[#888888]">
                      Bạn chưa có thông báo nào.
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#EDEDED] max-h-80 overflow-y-auto">
                      {recentNotifications.map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (!n.isRead) markAsRead(n.id);
                              setNotifOpen(false);
                              if (n.to) navigate(n.to);
                            }}
                            className={cn(
'w-full text-left px-4 py-2.5 hover:bg-[#F5F3FF] dark:hover:bg-[#2E1F59] transition-colors flex items-start gap-2.5',
                              !n.isRead && 'bg-[#FAF8FF]'
                            )}
                          >
                            <span
                              className={cn(
'mt-1.5 h-2 w-2 rounded-full shrink-0',
                                !n.isRead ? 'bg-[#6D28D9]' : 'bg-transparent'
                              )}
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
'text-[13px] text-[#1C1C1E] leading-snug line-clamp-2',
                                  !n.isRead ? 'font-semibold' : 'font-medium'
                                )}
                              >
                                {n.title}
                              </p>
                              <p className="text-[11px] text-[#888888] mt-0.5">
                                {formatRelativeTime(n.createdAt)}
                              </p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="border-t border-[#EDEDED] bg-[#FAFAFC]">
                    <Link
                      to={ROUTES.CLIENT.NOTIFICATIONS}
                      onClick={() => setNotifOpen(false)}
                      className="block w-full px-4 py-2.5 text-center text-[12.5px] font-semibold text-[#6D28D9] hover:bg-[#F5F3FF] transition-colors"
                    >
                      Xem tất cả thông báo
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Guest Auth Actions */}
          {!user && (
            <div className="hidden sm:flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.LOGIN)}>
                Đăng nhập
              </Button>
              <Button size="sm" onClick={() => navigate(ROUTES.REGISTER)}>
                Đăng ký
              </Button>
            </div>
          )}

          {/* Quick return to Admin for Admin previewing Client site */}
          {user?.role === 'Admin' && (
            <Link
              to={ROUTES.ADMIN.DASHBOARD}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[6px] border border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9] hover:bg-[#EDE9FE] dark:bg-[#2E1F59] dark:border-[#5B21B6] dark:text-[#E9D5FF] text-[12.5px] font-semibold transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Quản trị</span>
            </Link>
          )}

          {/* Account Menu */}
          {user && (
            <div className="relative hidden sm:block" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((p) => !p)}
                aria-expanded={menuOpen}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-[8px] border border-[#E5E5E5] bg-white hover:bg-[#FAFAFA] transition-colors"
              >
                <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
                <span className="text-[13px] font-medium text-[#0A0A0A] max-w-[120px] truncate">
                  {user.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A5A5C]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E5E5E5] rounded-[10px] shadow-lg py-1.5 z-40 animate-dropdown-in ">
                  <div className="px-3.5 py-2 border-b border-[#EDEDED]">
                    <p className="text-[13px] font-semibold text-[#0A0A0A] truncate">{user.fullName}</p>
                    <p className="text-[12px] text-[#888888] truncate">{user.email}</p>
                  </div>
                  <div className="py-1">
                    {user.role === 'Admin' ? (
                      <>
                        <Link
                          to={ROUTES.ADMIN.DASHBOARD}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#6D28D9] dark:text-[#E9D5FF] hover:bg-[#F5F3FF] dark:hover:bg-[#2E1F59] transition-colors"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          <span>Bảng điều khiển quản trị</span>
                        </Link>
                        <Link
                          to={ROUTES.ADMIN.COURSES}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <BookOpen className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Quản lý khóa học</span>
                        </Link>
                        <Link
                          to={ROUTES.ADMIN.PROBLEMS}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <LayoutDashboard className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Quản lý bài tập</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to={ROUTES.CLIENT.DASHBOARD}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <LayoutDashboard className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Tổng quan học tập</span>
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.MY_COURSES}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <BookOpen className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Khóa học của tôi</span>
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.SUBMISSIONS}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <History className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Lịch sử nộp bài</span>
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.ACHIEVEMENTS}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <Award className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Thành tích</span>
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.CV_BUILDER}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <FileText className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Tạo CV</span>
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.PROFILE}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <UserIcon className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Hồ sơ cá nhân</span>
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.CHANGE_PASSWORD}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#1C1C1E] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          <KeyRound className="h-4 w-4 text-[#5A5A5C] dark:text-[#94A3B8]" />
                          <span>Đổi mật khẩu</span>
                        </Link>
                      </>
                    )}
                  </div>
                  <div className="pt-1 border-t border-[#EDEDED]">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#D45656] hover:bg-[#FEF2F2]"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <IconButton
            label="Mở menu điều hướng"
            variant="outline"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </IconButton>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
            <div className="fixed inset-0 bg-black/40 animate-backdrop-in " onClick={() => setMobileOpen(false)} />
            <div className="relative z-10 w-80 max-w-[85vw] bg-white h-dvh border-l border-[#E5E5E5] flex flex-col shadow-xl animate-drawer-in ">
              <div className="h-16 px-4 border-b border-[#EDEDED] flex items-center justify-between shrink-0">
                <BrandLogo size="sm" textClassName="text-[17px]" />
                <IconButton label="Đóng menu" onClick={() => setMobileOpen(false)} size="sm">
                  <X className="h-4 w-4" />
                </IconButton>
              </div>

              <div className="p-4 flex-1 overflow-y-auto space-y-5">
                <form onSubmit={handleSearch} className="relative">
                  <Search className="h-4 w-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm kiếm khóa học..."
                    className="w-full h-9 pl-9 pr-3 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] text-[14px]"
                  />
                </form>

                <nav className="space-y-1">
                  <MobileCategoryMenu
                    categories={categories}
                    coursesByCategory={coursesByCategory}
                    onNavigate={() => setMobileOpen(false)}
                  />
                  {MAIN_NAV.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
'block px-3 py-2.5 rounded-[6px] text-[14px] font-medium transition-colors',
                          isActive
                            ? 'bg-[#6D28D9] text-white'
                            : 'text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF]'
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </nav>

                {user && (
                  <div className="pt-4 border-t border-[#EDEDED] dark:border-[#362666] space-y-1">
                    <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#888888] dark:text-[#94A3B8] mb-1">
                      {user.role === 'Admin' ? 'Quản trị' : 'Cá nhân'}
                    </p>
                    {user.role === 'Admin' ? (
                      <>
                        <Link
                          to={ROUTES.ADMIN.DASHBOARD}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] font-medium text-[#6D28D9] dark:text-[#E9D5FF] hover:bg-[#F5F3FF] dark:hover:bg-[#2E1F59] transition-colors"
                        >
                          Bảng điều khiển quản trị
                        </Link>
                        <Link
                          to={ROUTES.ADMIN.COURSES}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Quản lý khóa học
                        </Link>
                        <Link
                          to={ROUTES.ADMIN.PROBLEMS}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Quản lý bài tập
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to={ROUTES.CLIENT.DASHBOARD}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Tổng quan học tập
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.MY_COURSES}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Khóa học của tôi
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.SUBMISSIONS}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Lịch sử nộp bài
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.ACHIEVEMENTS}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Thành tích
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.CV_BUILDER}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Tạo CV
                        </Link>
                        <Link
                          to={ROUTES.CLIENT.PROFILE}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-[6px] text-[14px] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
                        >
                          Hồ sơ cá nhân
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-[#EDEDED] shrink-0">
                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-2.5 rounded-[6px] text-[14px] font-medium text-[#D45656] bg-[#FEF2F2]"
                  >
                    Đăng xuất
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate(ROUTES.LOGIN);
                      }}
                    >
                      Đăng nhập
                    </Button>
                    <Button
                      onClick={() => {
                        setMobileOpen(false);
                        navigate(ROUTES.REGISTER);
                      }}
                    >
                      Đăng ký
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
