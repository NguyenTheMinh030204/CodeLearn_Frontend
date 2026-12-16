import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { ROUTES } from '@/app/routes/route-paths';
import { learningService, type FaqItem } from '@/services';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { cn } from '@/shared/utils/cn';

export function FaqPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const loadFaqs = async () => {
    setLoading(true);
    setError('');
    try {
      const items = await learningService.getFaqs();
      setFaqs(items);
      if (items.length > 0) {
        setOpenIds({ [items[0].id]: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách câu hỏi thường gặp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFaqs();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(faqs.map((f) => f.category).filter(Boolean))),
    [faqs]
  );

  const filteredFaqs = useMemo(() => {
    const term = search.trim().toLowerCase();
    return faqs.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (!term) return true;
      return (
        item.question.toLowerCase().includes(term) ||
        item.answer.toLowerCase().includes(term) ||
        item.category.toLowerCase().includes(term)
      );
    });
  }, [faqs, search, selectedCategory]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Câu hỏi thường gặp (FAQ)' },
        ]}
      />

      <header className="space-y-2 pb-5 border-b border-[#E5E1EF] dark:border-[#362666]">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#A78BFA]">
          <HelpCircle className="h-3.5 w-3.5" />
          Trung tâm trợ giúp
        </span>
        <h1 className="text-[26px] sm:text-[32px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] uppercase">
          Câu hỏi thường gặp (FAQ)
        </h1>
        <p className="text-[14.5px] text-[#475569] dark:text-[#94A3B8]">
          Giải đáp nhanh các thắc mắc về khóa học, luyện tập lập trình, chấm bài và tài khoản trên CodeLearn.
        </p>
      </header>

      <div className="space-y-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Tìm kiếm câu hỏi hoặc nội dung..."
          aria-label="Tìm kiếm FAQ"
        />

        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={cn(
                'px-3 py-1.5 rounded-full text-[13px] font-medium border transition-colors',
                selectedCategory === ''
                  ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                  : 'bg-[#F8FAFC] dark:bg-[#1D133A] text-[#334155] dark:text-[#CBD5E1] border-[#E5E7EB] dark:border-[#362666] hover:border-[#6D28D9]'
              )}
            >
              Tất cả ({faqs.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-[13px] font-medium border transition-colors',
                  selectedCategory === cat
                    ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                    : 'bg-[#F8FAFC] dark:bg-[#1D133A] text-[#334155] dark:text-[#CBD5E1] border-[#E5E7EB] dark:border-[#362666] hover:border-[#6D28D9]'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadFaqs} />
      ) : filteredFaqs.length === 0 ? (
        <EmptyState
          title="Chưa có câu hỏi phù hợp"
          description={
            search.trim() || selectedCategory
              ? 'Không tìm thấy câu hỏi nào khớp với từ khóa hoặc nhóm bạn đã chọn.'
              : 'Danh sách câu hỏi thường gặp hiện đang được cập nhật.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredFaqs.map((item) => {
            const isOpen = Boolean(openIds[item.id]);
            return (
              <div
                key={item.id}
                className={cn(
                  'rounded-[12px] border bg-white dark:bg-[#241747] overflow-hidden transition-colors',
                  isOpen
                    ? 'border-[#DDD6FE] dark:border-[#5B21B6]'
                    : 'border-[#E5E1EF] dark:border-[#362666]'
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8FF] dark:hover:bg-[#2E1F59]/60 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#A78BFA]">
                      {item.category}
                    </span>
                    <h2 className="text-[15.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {item.question}
                    </h2>
                  </div>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150',
                      isOpen && 'rotate-180 text-[#6D28D9]'
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-2 border-t border-[#F1F5F9] dark:border-[#362666] text-[14px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
