import { useEffect, useState } from 'react';
import { Check, Loader2, Terminal } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

type LangKey = 'csharp' | 'typescript' | 'python';

const LANG_ORDER: LangKey[] = ['csharp', 'typescript', 'python'];

interface CodeToken {
  text: string;
  color: string;
}

const SNIPPETS: Record<
  LangKey,
  {
    label: string;
    file: string;
    runtime: string;
    lines: CodeToken[][];
  }
> = {
  csharp: {
    label: 'C# .NET',
    file: 'Solution.cs',
    runtime: '12 ms · 4.1 MB',
    lines: [
      [
        { text: 'public class ', color: '#C084FC' },
        { text: 'Solution ', color: '#F8FAFC' },
        { text: '{', color: '#9E95B8' },
      ],
      [
        { text: '  public int[] ', color: '#C084FC' },
        { text: 'TwoSum', color: '#F8FAFC' },
        { text: '(int[] nums, int target) {', color: '#D8D2E8' },
      ],
      [
        { text: '    var ', color: '#C084FC' },
        { text: 'seen = ', color: '#E9D5FF' },
        { text: 'new ', color: '#C084FC' },
        { text: 'Dictionary<int, int>();', color: '#9E95B8' },
      ],
      [
        { text: '    for ', color: '#C084FC' },
        { text: '(int i = 0; i < nums.Length; i++) {', color: '#D8D2E8' },
      ],
      [
        { text: '      int ', color: '#C084FC' },
        { text: 'need = target - nums[i];', color: '#D8D2E8' },
      ],
      [
        { text: '      if ', color: '#C084FC' },
        { text: '(seen.TryGetValue(need, out var j))', color: '#D8D2E8' },
      ],
      [
        { text: '        return ', color: '#C084FC' },
        { text: 'new[] { j, i };', color: '#F3E8FF' },
      ],
      [
        { text: '      seen[nums[i]] = i;', color: '#D8D2E8' },
      ],
      [
        { text: '    }', color: '#9E95B8' },
      ],
      [
        { text: '    return ', color: '#C084FC' },
        { text: 'Array.Empty<int>();', color: '#9E95B8' },
      ],
      [
        { text: '  }', color: '#9E95B8' },
      ],
      [
        { text: '}', color: '#9E95B8' },
      ],
    ],
  },
  typescript: {
    label: 'TypeScript',
    file: 'solution.ts',
    runtime: '14 ms · O(n)',
    lines: [
      [
        { text: 'export function ', color: '#C084FC' },
        { text: 'twoSum', color: '#F8FAFC' },
        { text: '(nums: ', color: '#9E95B8' },
        { text: 'number[]', color: '#A855F7' },
        { text: ', target: ', color: '#9E95B8' },
        { text: 'number', color: '#A855F7' },
        { text: ') {', color: '#9E95B8' },
      ],
      [
        { text: '  const ', color: '#C084FC' },
        { text: 'seen = ', color: '#E9D5FF' },
        { text: 'new ', color: '#C084FC' },
        { text: 'Map<number, number>();', color: '#9E95B8' },
      ],
      [
        { text: '  for ', color: '#C084FC' },
        { text: '(let i = 0; i < nums.length; i++) {', color: '#D8D2E8' },
      ],
      [
        { text: '    const ', color: '#C084FC' },
        { text: 'need = target - nums[i];', color: '#D8D2E8' },
      ],
      [
        { text: '    if ', color: '#C084FC' },
        { text: '(seen.has(need)) {', color: '#D8D2E8' },
      ],
      [
        { text: '      return ', color: '#C084FC' },
        { text: '[seen.get(need)!, i];', color: '#F3E8FF' },
      ],
      [
        { text: '    }', color: '#9E95B8' },
      ],
      [
        { text: '    seen.set(nums[i], i);', color: '#D8D2E8' },
      ],
      [
        { text: '  }', color: '#9E95B8' },
      ],
      [
        { text: '  return ', color: '#C084FC' },
        { text: '[];', color: '#9E95B8' },
      ],
      [
        { text: '}', color: '#9E95B8' },
      ],
    ],
  },
  python: {
    label: 'Python',
    file: 'solution.py',
    runtime: '18 ms · 3.8 MB',
    lines: [
      [
        { text: 'def ', color: '#C084FC' },
        { text: 'two_sum', color: '#F8FAFC' },
        { text: '(nums: list[int], target: int) -> list[int]:', color: '#D8D2E8' },
      ],
      [
        { text: '  seen: dict[int, int] = {}', color: '#E9D5FF' },
      ],
      [
        { text: '  for ', color: '#C084FC' },
        { text: 'i, num ', color: '#D8D2E8' },
        { text: 'in ', color: '#C084FC' },
        { text: 'enumerate(nums):', color: '#D8D2E8' },
      ],
      [
        { text: '    need = target - num', color: '#D8D2E8' },
      ],
      [
        { text: '    if ', color: '#C084FC' },
        { text: 'need ', color: '#D8D2E8' },
        { text: 'in ', color: '#C084FC' },
        { text: 'seen:', color: '#D8D2E8' },
      ],
      [
        { text: '      return ', color: '#C084FC' },
        { text: '[seen[need], i]', color: '#F3E8FF' },
      ],
      [
        { text: '    seen[num] = i', color: '#D8D2E8' },
      ],
      [
        { text: '  return ', color: '#C084FC' },
        { text: '[]', color: '#9E95B8' },
      ],
    ],
  },
};

type RunPhase = 'typing' | 'running' | 'accepted';

export function AuthHeroShowcase() {
  const [activeLang, setActiveLang] = useState<LangKey>('csharp');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visibleLines, setVisibleLines] = useState(1);
  const [phase, setPhase] = useState<RunPhase>('typing');

  const current = SNIPPETS[activeLang];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setVisibleLines(current.lines.length);
      setPhase('accepted');
      return;
    }

    if (visibleLines < current.lines.length) {
      const t = setTimeout(() => {
        setVisibleLines((prev) => prev + 1);
      }, 210);
      return () => clearTimeout(t);
    }

    setPhase('running');
    const tRun = setTimeout(() => setPhase('accepted'), 650);
    const tNext = setTimeout(() => {
      const nextIdx = (LANG_ORDER.indexOf(activeLang) + 1) % LANG_ORDER.length;
      setActiveLang(LANG_ORDER[nextIdx]);
      setVisibleLines(1);
      setPhase('typing');
    }, 3400);

    return () => {
      clearTimeout(tRun);
      clearTimeout(tNext);
    };
  }, [activeLang, current.lines.length, visibleLines, reducedMotion]);

  const handleSelectLang = (lang: LangKey) => {
    setActiveLang(lang);
    setVisibleLines(reducedMotion ? SNIPPETS[lang].lines.length : 1);
    setPhase(reducedMotion ? 'accepted' : 'typing');
  };

  return (
    <div className="w-full max-w-[580px] space-y-8 font-sans">
      {/* Centered Editorial Brand Header */}
      <div className="flex flex-col items-center text-center space-y-3.5">
        <div className="inline-flex items-center gap-2.5">
          <span className="h-[2px] w-5 bg-[#6D28D9] dark:bg-[#A855F7]" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6D28D9] dark:text-[#C084FC]">
            YOUR JOURNEY STARTS HERE
          </span>
          <span className="h-[2px] w-5 bg-[#6D28D9] dark:bg-[#A855F7]" />
        </div>

        <h2 className="text-[30px] sm:text-[34px] xl:text-[42px] font-bold tracking-[-0.03em] leading-[1.12] text-[#171329] dark:text-[#F8FAFC]">
          Học lập trình.
          <br />
          <span className="text-[#6D28D9] dark:text-[#A855F7]">Tạo nên tương lai.</span>
        </h2>

        <p className="text-[14.5px] leading-[1.6] text-[#625B75] dark:text-[#B4ACC9] max-w-[500px]">
          Từ những dòng code đầu tiên đến những sản phẩm thực tế. CodeLearn đồng hành cùng bạn trên hành trình chinh phục công nghệ.
        </p>
      </div>

      {/* Auto-Running Code Workspace Preview (Sized to match/exceed form height) */}
      <div className="rounded-[12px] bg-[#1A1033] border border-[#362666] shadow-xl overflow-hidden">
        {/* Top Bar with Language Switcher */}
        <div className="px-4 py-3 bg-[#241747] border-b border-[#362666] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {LANG_ORDER.map((key) => {
              const active = key === activeLang;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectLang(key)}
                  className={cn(
                    'px-2.5 py-1 rounded-[6px] text-[12px] font-medium transition-colors',
                    active
                      ? 'bg-[#6D28D9] text-white'
                      : 'text-[#C4B5FD] hover:text-white hover:bg-white/5'
                  )}
                >
                  {SNIPPETS[key].label}
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#C4B5FD]">
            <Terminal className="h-3.5 w-3.5 text-[#A855F7]" />
            {current.file}
          </span>
        </div>

        {/* Code Screen */}
        <div className="px-3.5 py-5 font-mono text-[11.5px] xl:text-[13px] leading-[1.9] h-[340px] overflow-x-auto overflow-y-hidden">
          {current.lines.slice(0, visibleLines).map((tokens, idx) => (
            <div key={idx} className="flex items-start gap-4 whitespace-pre">
              <span className="w-4 text-right text-[11px] text-[#625B75] select-none shrink-0">
                {idx + 1}
              </span>
              <span className="whitespace-pre">
                {tokens.map((tok, tIdx) => (
                  <span key={tIdx} style={{ color: tok.color }}>
                    {tok.text}
                  </span>
                ))}
              </span>
            </div>
          ))}
        </div>

        {/* Execution Status Bar */}
        <div className="px-4 py-3 bg-[#140C29] border-t border-[#2E1F59] flex items-center justify-between text-[12px]">
          {phase === 'typing' && (
            <span className="font-medium text-[#C4B5FD]">
              Đang viết mã nguồn...
            </span>
          )}
          {phase === 'running' && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#F59E0B]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Judge0 · Đang chạy 12 test cases...
            </span>
          )}
          {phase === 'accepted' && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#22C55E]">
              <Check className="h-3.5 w-3.5" />
              Judge0 · Accepted (12/12 test cases)
            </span>
          )}
          <span className="text-[#9E95B8] font-medium">
            {phase === 'accepted' ? current.runtime : current.label}
          </span>
        </div>
      </div>
    </div>
  );
}
