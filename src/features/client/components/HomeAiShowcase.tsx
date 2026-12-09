import { useEffect, useState } from 'react';
import { Bug, Code2, Lightbulb, MessageSquareText, Sparkles } from 'lucide-react';
import homeAiBgUrl from '@/assets/images/home-ai-bg.webp';
import { cn } from '@/shared/utils/cn';

interface AiScenario {
  id: string;
  icon: typeof Code2;
  title: string;
  description: string;
  modeLabel: string;
  filename: string;
  statusText: string;
  statusClass: string;
  codeLines: { num: number; text: string; highlight?: boolean }[];
  userMessage: string;
  aiTag: string;
  aiReply: string;
  aiTip: string;
}

const AI_SCENARIOS: AiScenario[] = [
  {
    id: 'debug',
    icon: Bug,
    title: 'Phân tích & gỡ lỗi',
    description:
      'Chỉ ra nguyên nhân lỗi biên dịch, lỗi logic hoặc trường hợp biên và gợi ý hướng khắc phục.',
    modeLabel: 'Chế độ: Gỡ lỗi',
    filename: 'binary_search.cpp',
    statusText: 'Wrong Answer • Test 2',
    statusClass: 'text-[#FBBF24]',
    codeLines: [
      { num: 1, text: 'int left = 0, right = n - 1;' },
      { num: 2, text: 'while (left < right) {', highlight: true },
      { num: 3, text: '    int mid = left + (right - left) / 2;' },
      { num: 4, text: '    if (a[mid] == target) return mid;' },
      { num: 5, text: '}' },
    ],
    userMessage: 'Tại sao code của mình bị sai khi mảng chỉ có 1 phần tử?',
    aiTag: 'Phân tích lỗi logic',
    aiReply:
      'Ở dòng 2, điều kiện left < right sẽ bỏ qua trường hợp left == right khi mảng chỉ có 1 phần tử hoặc đáp án nằm ở cuối mảng.',
    aiTip: 'Gợi ý: đổi điều kiện thành while (left <= right) rồi chạy thử lại Test 2.',
  },
  {
    id: 'explain',
    icon: Code2,
    title: 'Giải thích kiến thức',
    description:
      'Phân tích khái niệm, cấu trúc dữ liệu và từng dòng code khó hiểu ngay trong bài học.',
    modeLabel: 'Chế độ: Giải thích mã',
    filename: 'two_sum.cpp',
    statusText: 'C++ 17 • O(n)',
    statusClass: 'text-[#38BDF8]',
    codeLines: [
      { num: 1, text: 'unordered_map<int, int> seen;' },
      { num: 2, text: 'for (int i = 0; i < n; ++i) {' },
      { num: 3, text: '    int need = target - a[i];', highlight: true },
      { num: 4, text: '    if (seen.count(need)) return {seen[need], i};' },
      { num: 5, text: '    seen[a[i]] = i;' },
    ],
    userMessage: 'Dùng unordered_map ở đây giúp giảm độ phức tạp như thế nào?',
    aiTag: 'Giải thích thuật toán',
    aiReply:
      'Thay vì dùng 2 vòng lặp lồng nhau O(n²), bảng băm lưu các phần tử đã duyệt để tra cứu phần bù need trong trung bình O(1).',
    aiTip: 'Gợi ý: tổng thời gian chỉ còn O(n) với 1 lượt duyệt duy nhất qua mảng.',
  },
  {
    id: 'hint',
    icon: Lightbulb,
    title: 'Gợi ý bài tập từng bước',
    description:
      'Định hướng tư duy và đưa ra gợi ý theo mức độ để bạn tự xây dựng lời giải thay vì chép đáp án.',
    modeLabel: 'Chế độ: Gợi ý từng bước',
    filename: 'valid_brackets.py',
    statusText: 'Python 3 • Stack',
    statusClass: 'text-[#C4B5FD]',
    codeLines: [
      { num: 1, text: 'def is_valid(s: str) -> bool:' },
      { num: 2, text: '    stack = []', highlight: true },
      { num: 3, text: '    pairs = {")": "(", "]": "[", "}": "{"}' },
      { num: 4, text: '    for ch in s:' },
      { num: 5, text: '        # Kiểm tra ngoặc mở / ngoặc đóng' },
    ],
    userMessage: 'Cho mình gợi ý bước tiếp theo để kiểm tra chuỗi ngoặc hợp lệ nhé.',
    aiTag: 'Gợi ý bước 2/3',
    aiReply:
      'Khi gặp ngoặc mở, đẩy vào stack. Khi gặp ngoặc đóng, kiểm tra stack có rỗng không và phần tử đỉnh có khớp cặp tương ứng trong pairs không.',
    aiTip: 'Gợi ý: sau vòng lặp, chuỗi hợp lệ khi và chỉ khi stack hoàn toàn rỗng.',
  },
];

type ChatPhase = 'user' | 'typing' | 'replied';

export function HomeAiShowcase() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [phase, setPhase] = useState<ChatPhase>('user');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setPhase('replied');
      return;
    }

    setPhase('user');
    const t1 = window.setTimeout(() => setPhase('typing'), 750);
    const t2 = window.setTimeout(() => setPhase('replied'), 1950);
    const t3 = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % AI_SCENARIOS.length);
    }, 6800);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [activeIndex, reducedMotion]);

  const scenario = AI_SCENARIOS[activeIndex];

  return (
    <section
      aria-labelledby="home-ai-heading"
      className="relative overflow-hidden rounded-[16px] border border-[#7655E8]/35 ring-1 ring-white/10 bg-[#0B1020] text-[#F8FAFC] p-6 sm:p-8 lg:p-10 shadow-[0_14px_36px_-12px_rgba(11,16,32,0.55)]"
    >
      {/* Background photograph + balanced blur & navy/indigo overlay */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={homeAiBgUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-center scale-[1.04] blur-[2px] brightness-[0.85]"
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 55% 60% at 88% 18%, rgba(118, 85, 232, 0.2), transparent 68%), radial-gradient(ellipse 40% 45% at 12% 88%, rgba(56, 189, 248, 0.12), transparent 70%), linear-gradient(120deg, rgba(11, 16, 32, 0.80) 0%, rgba(23, 21, 47, 0.66) 52%, rgba(11, 16, 32, 0.76) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Copy + 3 Interactive Scenario Selectors */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <h2
              id="home-ai-heading"
              className="text-[24px] sm:text-[28px] font-bold tracking-tight text-white leading-[1.22] drop-shadow-[0_2px_10px_rgba(11,16,32,0.85)]"
            >
              Học lập trình dễ dàng hơn cùng AI.
            </h2>
            <p className="text-[14.5px] sm:text-[15px] text-[#E2E8F0] leading-relaxed max-w-xl drop-shadow-[0_1px_6px_rgba(11,16,32,0.75)]">
              Nhận giải thích, gợi ý và hỗ trợ phân tích lỗi trong quá trình học và thực hành mà
              không làm gián đoạn luồng viết code của bạn.
            </p>
          </div>

          <div className="space-y-3">
            {AI_SCENARIOS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-pressed={isActive}
                  className={cn(
                    'w-full text-left flex items-start gap-3.5 p-3.5 rounded-[10px] border transition-colors duration-200',
                    isActive
                      ? 'border-[#9B6DFF] bg-[#17152F]'
                      : 'border-white/12 bg-[#0B1020]/80 hover:bg-[#17152F]/90 hover:border-white/25'
                  )}
                >
                  <div
                    className={cn(
                      'h-9 w-9 rounded-[8px] border flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                      isActive
                        ? 'bg-[#7655E8] border-[#9B6DFF] text-white'
                        : 'bg-[#7655E8]/20 border-[#7655E8]/40 text-[#C4B5FD]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="text-[15px] font-semibold text-white">{item.title}</h3>
                    <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-[13px] text-[#CBD5E1] flex items-center gap-2 drop-shadow-[0_1px_4px_rgba(11,16,32,0.75)]">
            <MessageSquareText className="h-4 w-4 text-[#38BDF8] shrink-0" />
            <span>
              Mở nhanh Trợ lý AI bất cứ lúc nào qua nút nổi ở góc dưới bên phải màn hình.
            </span>
          </p>
        </div>

        {/* Right: Live Simulated CodeLearn AI Chat Window */}
        <div className="lg:col-span-6 min-w-0">
          <div className="rounded-[12px] border border-[#9B6DFF]/30 bg-[#0B1020]/95 overflow-hidden shadow-[0_18px_42px_-12px_rgba(0,0,0,0.7)]">
            {/* Chat header */}
            <div className="px-4 py-2.5 bg-[#17152F] border-b border-white/12 flex items-center justify-between gap-2 text-[12px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2 w-2 rounded-full bg-[#4ADE80] shrink-0" />
                <span className="font-semibold text-white truncate">
                  Trợ lý học tập CodeLearn
                </span>
              </div>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30 shrink-0">
                {scenario.modeLabel}
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-4 min-h-[372px] flex flex-col justify-between">
              <div className="space-y-4">
                {/* Code context snippet */}
                <div className="rounded-[8px] border border-white/12 bg-[#070B16] p-3 font-mono text-[12px] leading-[1.6] overflow-x-auto">
                  <div className="flex items-center justify-between text-[11px] text-[#94A3B8] mb-2 pb-1.5 border-b border-white/10">
                    <span className="text-[#E2E8F0]">{scenario.filename}</span>
                    <span className={scenario.statusClass}>{scenario.statusText}</span>
                  </div>
                  <div className="space-y-0.5">
                    {scenario.codeLines.map((line) => (
                      <div key={line.num} className="whitespace-pre">
                        <span className="inline-block w-5 text-[#64748B] select-none">
                          {line.num}
                        </span>
                        <span
                          className={
                            line.highlight
                              ? 'bg-[#7655E8]/25 text-[#F8FAFC] px-1 rounded border-l-2 border-[#9B6DFF]'
                              : 'text-[#E2E8F0]'
                          }
                        >
                          {line.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live chat stream */}
                <div className="space-y-3">
                  {/* Learner message */}
                  <div key={`${scenario.id}-user`} className="flex justify-end animate-page-in">
                    <div className="max-w-[88%] rounded-[10px] rounded-tr-[4px] bg-[#7655E8] text-white px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm">
                      {scenario.userMessage}
                    </div>
                  </div>

                  {/* AI typing indicator */}
                  {phase === 'typing' && (
                    <div className="inline-flex items-center gap-2.5 rounded-[10px] rounded-tl-[4px] border border-[#9B6DFF]/30 bg-[#17152F] px-3.5 py-2.5 text-[12.5px] text-[#CBD5E1] animate-page-in">
                      <Sparkles className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                      <span>AI đang phân tích ngữ cảnh</span>
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#9B6DFF] animate-bounce [animation-delay:0ms]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-[#9B6DFF] animate-bounce [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] animate-bounce [animation-delay:300ms]" />
                      </span>
                    </div>
                  )}

                  {/* AI reply */}
                  {phase === 'replied' && (
                    <div
                      key={`${scenario.id}-reply`}
                      className="rounded-[10px] rounded-tl-[4px] border border-[#9B6DFF]/30 bg-[#17152F] p-3.5 space-y-2 text-[13px] leading-relaxed text-[#F1F5F9] animate-page-in"
                    >
                      <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#C4B5FD]">
                        <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                        <span>{scenario.aiTag}</span>
                      </div>
                      <p>{scenario.aiReply}</p>
                      <p className="text-[#38BDF8] text-[12.5px] font-medium">{scenario.aiTip}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Scenario progress indicators */}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11.5px] text-[#94A3B8]">
                <span>Tự động minh họa 3 chế độ hỗ trợ</span>
                <div className="flex items-center gap-1.5">
                  {AI_SCENARIOS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Xem minh họa: ${s.title}`}
                      className={cn(
                        'h-1.5 rounded-full transition-all',
                        idx === activeIndex ? 'w-5 bg-[#9B6DFF]' : 'w-1.5 bg-white/25 hover:bg-white/45'
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
