import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Code2,
  Compass,
  FileCode2,
  FileText,
  HelpCircle,
  History,
  Home,
  LayoutDashboard,
  Loader2,
  Search,
  ShieldCheck,
  StickyNote,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import {
  judgeService,
  learningService,
  type CourseListItem,
  type ProblemListItem,
} from '@/services';
import { useDebounce } from '@/shared/hooks/useDebounce';
import type { ProblemDifficulty } from '@/shared/types/judge.types';
import { cn } from '@/shared/utils/cn';

const DIFFICULTY_LABELS: Record<ProblemDifficulty, string> = {
  Easy: 'Dễ',
  Medium: 'Trung bình',
  Hard: 'Khó',
};

export interface CommandPaletteItem {
  id: string;
  label: string;
  description?: string;
  group: string;
  to: string;
  keywords?: string;
  badge?: string;
  icon?: 'home' | 'course' | 'problem' | 'contest' | 'roadmap' | 'leaderboard' | 'bookmark' | 'note' | 'history' | 'award' | 'user' | 'file' | 'help' | 'admin';
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'client' | 'admin';
  /** Cho phép layout truyền thêm các trang quản trị để tránh phụ thuộc vòng */
  adminItems?: CommandPaletteItem[];
}

const CLIENT_STATIC_ITEMS: CommandPaletteItem[] = [
  { id: 'c-home', label: 'Trang chủ', description: 'Bảng tin học tập & gợi ý', group: 'Điều hướng chính', to: ROUTES.CLIENT.HOME, keywords: 'home dashboard', icon: 'home' },
  { id: 'c-courses', label: 'Khóa học', description: 'Danh sách toàn bộ khóa học', group: 'Điều hướng chính', to: ROUTES.CLIENT.COURSES, keywords: 'courses khoa hoc', icon: 'course' },
  { id: 'c-problems', label: 'Luyện tập bài tập', description: 'Ngân hàng bài tập lập trình', group: 'Điều hướng chính', to: ROUTES.CLIENT.PROBLEMS, keywords: 'problems coding practice', icon: 'problem' },
  { id: 'c-contests', label: 'Kỳ thi lập trình', description: 'Tham gia và xem bảng xếp hạng kỳ thi', group: 'Điều hướng chính', to: ROUTES.CLIENT.CONTESTS, keywords: 'contests thi dau', icon: 'contest' },
  { id: 'c-roadmap', label: 'Lộ trình học tập', description: 'Theo dõi tiến độ theo từng lộ trình', group: 'Điều hướng chính', to: ROUTES.CLIENT.ROADMAP, keywords: 'roadmap lo trinh', icon: 'roadmap' },
  { id: 'c-leaderboard', label: 'Bảng xếp hạng', description: 'Top học viên tích cực', group: 'Điều hướng chính', to: ROUTES.CLIENT.LEADERBOARD, keywords: 'leaderboard ranking', icon: 'leaderboard' },
  { id: 'c-my-courses', label: 'Khóa học của tôi', description: 'Các khóa học đã đăng ký', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.MY_COURSES, keywords: 'my courses', icon: 'course' },
  { id: 'c-bookmarks', label: 'Đã lưu (Bookmarks)', description: 'Bài học và bài tập đã đánh dấu', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.BOOKMARKS, keywords: 'bookmarks da luu', icon: 'bookmark' },
  { id: 'c-notes', label: 'Ghi chú bài học', description: 'Tổng hợp ghi chú cá nhân', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.NOTES, keywords: 'notes ghi chu', icon: 'note' },
  { id: 'c-submissions', label: 'Lịch sử nộp bài', description: 'Theo dõi kết quả chấm bài', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.SUBMISSIONS, keywords: 'submissions lich su nop bai', icon: 'history' },
  { id: 'c-achievements', label: 'Thành tích & Huy hiệu', description: 'Danh hiệu và chuỗi ngày học', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.ACHIEVEMENTS, keywords: 'achievements huy hieu', icon: 'award' },
  { id: 'c-profile', label: 'Hồ sơ cá nhân', description: 'Cập nhật thông tin tài khoản', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.PROFILE, keywords: 'profile tai khoan', icon: 'user' },
  { id: 'c-settings', label: 'Cài đặt', description: 'Giao diện, hồ sơ cá nhân, mật khẩu', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.SETTINGS, keywords: 'settings cai dat theme giao dien', icon: 'user' },
  { id: 'c-cv', label: 'Tạo CV lập trình', description: 'Xuất hồ sơ năng lực', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.CV_BUILDER, keywords: 'cv resume', icon: 'file' },
  { id: 'c-faq', label: 'Câu hỏi thường gặp (FAQ)', description: 'Hướng dẫn sử dụng nền tảng', group: 'Cá nhân & Học tập', to: ROUTES.CLIENT.FAQ, keywords: 'faq help ho tro', icon: 'help' },
];

function renderItemIcon(icon?: CommandPaletteItem['icon']) {
  const cls = 'h-4 w-4 shrink-0 text-[var(--color-stone)]';
  switch (icon) {
    case 'home':
      return <Home className={cls} />;
    case 'course':
      return <BookOpen className={cls} />;
    case 'problem':
      return <Code2 className={cls} />;
    case 'contest':
      return <Trophy className={cls} />;
    case 'roadmap':
      return <Compass className={cls} />;
    case 'leaderboard':
      return <Award className={cls} />;
    case 'bookmark':
      return <Bookmark className={cls} />;
    case 'note':
      return <StickyNote className={cls} />;
    case 'history':
      return <History className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'user':
      return <UserIcon className={cls} />;
    case 'file':
      return <FileText className={cls} />;
    case 'help':
      return <HelpCircle className={cls} />;
    case 'admin':
      return <LayoutDashboard className={cls} />;
    default:
      return <FileCode2 className={cls} />;
  }
}

export function CommandPalette({ open, onOpenChange, mode, adminItems = [] }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [problems, setProblems] = useState<ProblemListItem[]>([]);

  const debouncedQuery = useDebounce(query.trim(), 220);

  // Đăng ký phím tắt Ctrl+K / Cmd+K toàn cục
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setCourses([]);
      setProblems([]);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Tìm nhanh khóa học & bài tập khi ở phân hệ Client
  useEffect(() => {
    if (!open || mode !== 'client' || debouncedQuery.length < 2) {
      setCourses([]);
      setProblems([]);
      setLoading(false);
      return;
    }

    let active = true;
    const controller = new AbortController();
    setLoading(true);

    Promise.allSettled([
      learningService.getCourses(user?.id ?? '', {
        search: debouncedQuery,
        page: 1,
        pageSize: 5,
        signal: controller.signal,
      }),
      judgeService.getProblems(user?.id ?? '', {
        search: debouncedQuery,
      }),
    ])
      .then(([courseRes, problemRes]) => {
        if (!active) return;
        setCourses(courseRes.status === 'fulfilled' ? courseRes.value.slice(0, 5) : []);
        setProblems(problemRes.status === 'fulfilled' ? problemRes.value.slice(0, 5) : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [open, mode, debouncedQuery, user?.id]);

  const staticItems = useMemo<CommandPaletteItem[]>(() => {
    if (mode === 'admin') {
      return [
        ...adminItems,
        {
          id: 'a-to-client',
          label: 'Chuyển sang trang học viên',
          description: 'Mở giao diện Client',
          group: 'Lối tắt hệ thống',
          to: ROUTES.CLIENT.HOME,
          keywords: 'client hoc vien home',
          icon: 'home',
        },
      ];
    }

    const base = [...CLIENT_STATIC_ITEMS];
    if (user?.role === 'Admin') {
      base.push({
        id: 'c-to-admin',
        label: 'Mở trang Quản trị (Admin)',
        description: 'Chuyển sang bảng điều khiển Admin',
        group: 'Quản trị',
        to: ROUTES.ADMIN.DASHBOARD,
        keywords: 'admin quan tri dashboard',
        icon: 'admin',
      });
    }
    return base;
  }, [mode, adminItems, user?.role]);

  const filteredItems = useMemo<CommandPaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    const matchedStatic = q
      ? staticItems.filter((item) => {
          const haystack = `${item.label} ${item.description ?? ''} ${item.group} ${item.keywords ?? ''}`.toLowerCase();
          return haystack.includes(q);
        })
      : staticItems;

    const dynamicCourses: CommandPaletteItem[] = courses.map((course) => ({
      id: `dyn-course-${course.id}`,
      label: course.title,
      description: `${course.categoryName} • ${course.lessonCount} bài học`,
      badge: course.code,
      group: 'Khóa học phù hợp',
      to: ROUTES.CLIENT.COURSE_DETAIL(course.id),
      icon: 'course',
    }));

    const dynamicProblems: CommandPaletteItem[] = problems.map((prob) => ({
      id: `dyn-prob-${prob.id}`,
      label: prob.title,
      description: `${prob.code} • ${prob.categoryName} • ${prob.isSolved ? 'Đã giải' : 'Chưa giải'}`,
      badge: DIFFICULTY_LABELS[prob.difficulty] ?? prob.difficulty,
      group: 'Bài tập phù hợp',
      to: ROUTES.CLIENT.PROBLEM_WORKSPACE(prob.id),
      icon: 'problem',
    }));

    return [...dynamicCourses, ...dynamicProblems, ...matchedStatic];
  }, [query, staticItems, courses, problems]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filteredItems.length, query]);

  // Cuộn mượt mục đang chọn vào tầm nhìn
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(`[data-cmd-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const handleSelect = (item: CommandPaletteItem) => {
    onOpenChange(false);
    navigate(item.to);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredItems[activeIndex];
      if (target) handleSelect(target);
    }
  };

  if (!open) return null;

  // Gom nhóm theo thứ tự xuất hiện để render gọn gàng
  const grouped = filteredItems.reduce<Array<{ group: string; items: Array<{ item: CommandPaletteItem; flatIdx: number }> }>>(
    (acc, item, idx) => {
      const last = acc[acc.length - 1];
      if (last && last.group === item.group) {
        last.items.push({ item, flatIdx: idx });
      } else {
        acc.push({ group: item.group, items: [{ item, flatIdx: idx }] });
      }
      return acc;
    },
    []
  );

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bảng lệnh điều hướng nhanh"
    >
      <div
        className="fixed inset-0 bg-black/45 animate-backdrop-in"
        onClick={() => onOpenChange(false)}
      />
      <div className="relative z-10 w-full max-w-[600px] bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-[12px] shadow-2xl overflow-hidden animate-modal-in">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[var(--color-hairline)]">
          <Search className="h-4 w-4 text-[var(--color-stone)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={
              mode === 'admin'
                ? 'Tìm nhanh trang quản trị...'
                : 'Tìm trang, khóa học hoặc bài tập lập trình...'
            }
            className="flex-1 bg-transparent text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-[var(--color-brand)] shrink-0" />}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Đóng bảng lệnh"
            className="p-1 rounded-[6px] text-[var(--color-stone)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={listRef} className="max-h-[58vh] overflow-y-auto py-2">
          {grouped.length === 0 ? (
            <div className="px-4 py-10 text-center text-[13px] text-[var(--color-stone)]">
              Không tìm thấy kết quả phù hợp với &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            grouped.map((section) => (
              <div key={section.group} className="mb-2 last:mb-0">
                <div className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--color-muted)]">
                  {section.group}
                </div>
                <div className="px-2 space-y-0.5">
                  {section.items.map(({ item, flatIdx }) => {
                    const isActive = flatIdx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-cmd-idx={flatIdx}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onClick={() => handleSelect(item)}
                        className={cn(
                          'w-full flex items-center justify-between gap-3 px-3 py-2 rounded-[8px] text-left transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[var(--color-brand-soft)] text-[var(--color-ink)]'
                            : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-soft)]'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.icon === 'admin' ? (
                            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-brand)]" />
                          ) : (
                            renderItemIcon(item.icon)
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              {item.badge && (
                                <span className="text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--color-surface-soft)] border border-[var(--color-hairline)] text-[var(--color-brand)] shrink-0">
                                  {item.badge}
                                </span>
                              )}
                              <span className="text-[13.5px] font-medium truncate">{item.label}</span>
                            </div>
                            {item.description && (
                              <p className="text-[11.5px] text-[var(--color-stone)] truncate">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <ArrowRight
                          className={cn(
                            'h-3.5 w-3.5 shrink-0 transition-opacity',
                            isActive ? 'opacity-100 text-[var(--color-brand)]' : 'opacity-0'
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--color-hairline)] bg-[var(--color-surface-soft)] flex items-center justify-between text-[11.5px] text-[var(--color-stone)]">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] font-mono text-[10.5px]">
                ↑↓
              </kbd>{' '}
              Di chuyển
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] font-mono text-[10.5px]">
                Enter
              </kbd>{' '}
              Mở
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] font-mono text-[10.5px]">
                Esc
              </kbd>{' '}
              Đóng
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[11px]">Ctrl + K</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
