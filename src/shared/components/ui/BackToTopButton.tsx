import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 400);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      className={cn(
        'fixed bottom-5 left-5 z-30 h-10 w-10 rounded-full border border-[var(--color-hairline)] bg-[var(--color-surface)]/95 text-[var(--color-ink)] shadow-md hover:border-[#6D28D9] hover:text-[#6D28D9] dark:hover:border-[#A78BFA] dark:hover:text-[#C4B5FD] flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 cursor-pointer animate-dropdown-in print:hidden'
      )}
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}
