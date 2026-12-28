import { Award, Bookmark, BookOpen, History, LayoutDashboard, StickyNote } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { cn } from '@/shared/utils/cn';

interface HubTabItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const LEARNING_SPACE_ITEMS: HubTabItem[] = [
  { to: ROUTES.CLIENT.DASHBOARD, label: 'Tổng quan', icon: LayoutDashboard },
  { to: ROUTES.CLIENT.MY_COURSES, label: 'Khóa học của tôi', icon: BookOpen },
  { to: ROUTES.CLIENT.SUBMISSIONS, label: 'Lịch sử nộp bài', icon: History },
  { to: ROUTES.CLIENT.ACHIEVEMENTS, label: 'Thành tích', icon: Award },
];

const MY_LIBRARY_ITEMS: HubTabItem[] = [
  { to: ROUTES.CLIENT.BOOKMARKS, label: 'Đã lưu', icon: Bookmark },
  { to: ROUTES.CLIENT.NOTES, label: 'Ghi chú bài học', icon: StickyNote },
];

function HubNavBar({ items, label }: { items: HubTabItem[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="flex items-center gap-1.5 overflow-x-auto overflow-y-hidden scrollbar-none p-1 rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] w-full sm:w-fit"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[13px] font-medium whitespace-nowrap transition-all',
                isActive
                  ? 'bg-[var(--color-surface)] text-[var(--color-brand)] font-semibold shadow-2xs'
                  : 'text-[var(--color-stone)] hover:text-[var(--color-ink)]'
              )
            }
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export function LearningSpaceTabs() {
  return <HubNavBar items={LEARNING_SPACE_ITEMS} label="Điều hướng không gian học tập" />;
}

export function MyLibraryTabs() {
  return <HubNavBar items={MY_LIBRARY_ITEMS} label="Điều hướng thư viện của tôi" />;
}
