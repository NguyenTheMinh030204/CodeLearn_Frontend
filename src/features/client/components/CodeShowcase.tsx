import { useEffect, useState, type ReactNode } from 'react';
import { Check, CheckCircle2, Copy, Loader2, Play, RotateCcw, Terminal, XCircle } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export interface CodeChallengeOption {
  id: string;
  code: string;
  isCorrect: boolean;
  output: string;
}

export interface CodeShowcaseTab {
  id: string;
  label: string;
  filename: string;
  language: string;
  code: string;
  output?: string;
  challenge?: {
    prompt: string;
    placeholder: string;
    options: CodeChallengeOption[];
  };
}

interface CodeShowcaseProps {
  filename?: string;
  language?: string;
  code?: string;
  tabs?: CodeShowcaseTab[];
  caption?: string;
  animated?: boolean;
  className?: string;
}

const TOKEN_REGEX =
  /(\/\/.*$|\/\*.*?\*\/|#.*$|"[^"]*"|'[^']*'|\b(?:include|using|namespace|std|public|class|def|return|for|if|in|var|int|void|out|new|const|true|false)\b|\b(?:vector|unordered_map|pair|Dictionary|Array|list|dict|enumerate)\b|\b\d+\b)/g;

const KEYWORDS = new Set([
  'include',
  'using',
  'namespace',
  'std',
  'public',
  'class',
  'def',
  'return',
  'for',
  'if',
  'in',
  'var',
  'int',
  'void',
  'out',
  'new',
  'const',
  'true',
  'false',
]);

const TYPES = new Set([
  'vector',
  'unordered_map',
  'pair',
  'Dictionary',
  'Array',
  'list',
  'dict',
  'enumerate',
]);

function highlightLine(line: string): ReactNode {
  if (!line) return ' ';
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let cls = 'text-[#E2E8F0]';
    if (token.startsWith('/*')) {
      cls = 'text-[#FBBF24] font-semibold';
    } else if (token.startsWith('//') || (token.startsWith('#') && !token.startsWith('#include'))) {
      cls = 'text-[#64748B] italic';
    } else if (token.startsWith('#include')) {
      cls = 'text-[#C084FC]';
    } else if (token.startsWith('"') || token.startsWith("'")) {
      cls = 'text-[#4ADE80]';
    } else if (KEYWORDS.has(token)) {
      cls = 'text-[#C084FC]';
    } else if (TYPES.has(token)) {
      cls = 'text-[#38BDF8]';
    } else if (/^\d+$/.test(token)) {
      cls = 'text-[#FBBF24]';
    }
    parts.push(
      <span key={`${match.index}-${token}`} className={cls}>
        {token}
      </span>
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

export function CodeShowcase({
  filename = 'main.cpp',
  language = 'C++ 17',
  code = '',
  tabs,
  caption,
  animated = true,
  className,
}: CodeShowcaseProps) {
  const [activeTabId, setActiveTabId] = useState(tabs?.[0]?.id ?? '');
  const activeTab = tabs?.find((t) => t.id === activeTabId) ?? tabs?.[0];

  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    activeTab?.challenge?.options[0]?.id ?? ''
  );

  const challenge = activeTab?.challenge;
  const selectedOption = challenge?.options.find((o) => o.id === selectedOptionId);

  const displayFilename = activeTab?.filename ?? filename;
  const displayLanguage = activeTab?.language ?? language;
  const rawCode = activeTab?.code ?? code;
  const displayCode =
    challenge && selectedOption
      ? rawCode.replace(challenge.placeholder, selectedOption.code)
      : rawCode;
  const displayOutput = selectedOption?.output ?? activeTab?.output ?? '[0, 1]';

  const [copied, setCopied] = useState(false);
  const lines = displayCode.trimEnd().split('\n');

  const [visibleLines, setVisibleLines] = useState(animated ? Math.min(3, lines.length) : lines.length);
  const [judgePhase, setJudgePhase] = useState<'idle' | 'typing' | 'running' | 'accepted' | 'wrong'>(
    animated ? 'typing' : 'idle'
  );
  const [passedCases, setPassedCases] = useState(0);

  const sampleCases = [
    { id: 1, input: 'nums = [2, 7, 11, 15], target = 9', expected: '[0, 1]', ms: 4 },
    { id: 2, input: 'nums = [3, 2, 4], target = 6', expected: '[1, 2]', ms: 4 },
    { id: 3, input: 'nums = [3, 3], target = 6', expected: '[0, 1]', ms: 4 },
  ];

  useEffect(() => {
    const firstOpt = activeTab?.challenge?.options[0]?.id ?? '';
    setSelectedOptionId(firstOpt);
  }, [activeTabId, activeTab]);

  useEffect(() => {
    if (!animated) {
      setVisibleLines(lines.length);
      setJudgePhase('accepted');
      setPassedCases(3);
      return;
    }

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleLines(lines.length);
      const isOk = selectedOption?.isCorrect !== false;
      setJudgePhase(isOk ? 'accepted' : 'wrong');
      setPassedCases(isOk ? 3 : 1);
      return;
    }

    setVisibleLines(Math.min(3, lines.length));
    setJudgePhase('typing');
    setPassedCases(0);

    const timer = setInterval(() => {
      setVisibleLines((prev) => {
        if (prev < lines.length) {
          setJudgePhase('typing');
          return prev + 1;
        }
        return prev;
      });
    }, 170);

    return () => clearInterval(timer);
    // Chỉ chạy lại hiệu ứng gõ khi đổi tab ngôn ngữ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animated, activeTabId]);

  const runSequentialTests = (isCorrect: boolean) => {
    setJudgePhase('running');
    setPassedCases(0);
    window.setTimeout(() => setPassedCases(1), 150);
    window.setTimeout(() => setPassedCases(isCorrect ? 2 : 1), 320);
    window.setTimeout(() => {
      setPassedCases(isCorrect ? 3 : 1);
      setJudgePhase(isCorrect ? 'accepted' : 'wrong');
    }, 520);
  };

  useEffect(() => {
    if (!animated || judgePhase !== 'typing' || visibleLines < lines.length) return;
    runSequentialTests(selectedOption?.isCorrect !== false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animated, visibleLines, lines.length, judgePhase, selectedOption?.isCorrect]);

  const handleSelectOption = (opt: CodeChallengeOption) => {
    setSelectedOptionId(opt.id);
    setVisibleLines(lines.length);
    runSequentialTests(opt.isCorrect);
  };

  const handleRunSample = () => {
    setVisibleLines(lines.length);
    runSequentialTests(selectedOption?.isCorrect !== false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Trình duyệt không hỗ trợ Clipboard API
    }
  };

  return (
    <div
      className={cn(
        'rounded-[12px] border border-white/15 bg-[#0D1117] text-white overflow-hidden shadow-[0_20px_48px_-18px_rgba(0,0,0,0.75)] ring-1 ring-white/5',
        className
      )}
    >
      {/* Top IDE Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#161B22] border-b border-white/10 text-[12px]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
          </div>
          {tabs && tabs.length > 0 ? (
            <div className="flex items-center gap-1 bg-black/25 p-0.5 rounded-[7px] border border-white/10">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTabId(tab.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-[5px] text-[11.5px] font-medium transition-colors cursor-pointer',
                    tab.id === activeTab?.id
                      ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                      : 'text-[#8B949E] hover:text-white'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#E2E8F0] truncate font-mono">{displayFilename}</span>
              <span className="text-[#8B949E] text-[11px] uppercase">{displayLanguage}</span>
            </div>
          )}
          <span className="hidden md:inline-block font-mono text-[11px] text-[#8B949E] truncate">
            {displayFilename}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunSample}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#238636] hover:bg-[#2EA043] text-white text-[11.5px] font-semibold transition-colors cursor-pointer shadow-2xs"
          >
            {judgePhase === 'running' ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : judgePhase === 'wrong' ? (
              <RotateCcw className="h-3 w-3" />
            ) : (
              <Play className="h-3 w-3 fill-current" />
            )}
            <span>Chạy kiểm tra</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Sao chép đoạn mã"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[#8B949E] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#3FB950]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Đã chép' : 'Chép'}</span>
          </button>
        </div>
      </div>

      {/* Code Lines */}
      <div className="p-4 overflow-x-auto font-mono text-[12px] leading-[1.65] min-h-[224px] bg-[#0D1117]">
        <table className="w-full border-collapse">
          <tbody>
            {lines.slice(0, visibleLines).map((line, idx) => {
              const isHighlighted =
                selectedOption && line.includes(selectedOption.code);
              return (
                <tr
                  key={idx}
                  className={isHighlighted ? 'bg-white/[0.06] border-l-2 border-[var(--color-primary)]' : undefined}
                >
                  <td className="pr-3.5 text-right select-none text-[#484F58] w-7 align-top tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="text-[#E6EDF3] whitespace-pre">{highlightLine(line)}</td>
                </tr>
              );
            })}
            {animated && judgePhase === 'typing' && (
              <tr>
                <td className="pr-3.5 text-right select-none text-[#484F58] w-7 tabular-nums">
                  {visibleLines + 1}
                </td>
                <td>
                  <span className="inline-block h-4 w-2 bg-[var(--color-brand)] animate-pulse align-middle" />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Interactive Challenge Picker */}
      {challenge && (
        <div className="px-3.5 py-2.5 bg-[#12161E] border-t border-white/10 space-y-2">
          <p className="text-[11.5px] font-medium text-[#C9D1D9]">{challenge.prompt}</p>
          <div className="flex flex-wrap gap-1.5">
            {challenge.options.map((opt) => {
              const active = opt.id === selectedOptionId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className={cn(
                    'px-2.5 py-1 rounded-[6px] border font-mono text-[11.5px] transition-all cursor-pointer',
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/25 text-white ring-1 ring-[var(--color-primary)]/40'
                      : 'border-white/15 bg-white/5 text-[#C9D1D9] hover:border-white/30 hover:text-white'
                  )}
                >
                  {opt.code}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sequential Testcase Strip + Output Verdict Footer */}
      <div className="px-3.5 py-2.5 bg-[#161B22] border-t border-white/10 space-y-2 text-[12px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-[#8B949E] shrink-0" />
            {judgePhase === 'typing' && (
              <span className="text-[#8B949E]">Đang soạn thảo mã nguồn...</span>
            )}
            {judgePhase === 'running' && (
              <span className="text-[#D29922]">Đang thực thi trên sandbox...</span>
            )}
            {judgePhase === 'accepted' && (
              <span className="inline-flex items-center gap-1.5 text-[#3FB950] font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Accepted • 3/3 tests • 12 ms • 8.4 MB</span>
              </span>
            )}
            {judgePhase === 'wrong' && (
              <span className="inline-flex items-center gap-1.5 text-[#F85149] font-semibold">
                <XCircle className="h-3.5 w-3.5" />
                <span>Wrong Answer ở Test #1 • Output: {displayOutput}</span>
              </span>
            )}
            {judgePhase === 'idle' && (
              <span className="text-[#8B949E]">Chọn biểu thức đúng rồi bấm Chạy kiểm tra</span>
            )}
          </div>
          {caption && (
            <span className="text-[#8B949E] font-mono text-[11px] truncate">{caption}</span>
          )}
        </div>

        {/* Visual Testcase Pills */}
        <div className="grid grid-cols-3 gap-1.5">
          {sampleCases.map((tc) => {
            const isFailed = judgePhase === 'wrong' && tc.id === 1;
            const isPassed =
              judgePhase === 'accepted' || (judgePhase === 'running' && passedCases >= tc.id);
            return (
              <div
                key={tc.id}
                title={`${tc.input} → ${tc.expected}`}
                className={cn(
                  'px-2 py-1 rounded-[5px] border font-mono text-[11px] flex items-center justify-between transition-colors',
                  isFailed
                    ? 'border-[#F85149]/50 bg-[#F85149]/10 text-[#FFA198]'
                    : isPassed
                      ? 'border-[#3FB950]/40 bg-[#238636]/15 text-[#7EE787]'
                      : 'border-white/10 bg-white/[0.03] text-[#8B949E]'
                )}
              >
                <span>Test #{tc.id}</span>
                <span className="tabular-nums">
                  {isFailed ? 'FAIL' : isPassed ? `${tc.ms}ms` : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
