import { useEffect, useState, type ReactNode } from 'react';
import { Check, CheckCircle2, Copy, Play, Terminal, XCircle } from 'lucide-react';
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

  useEffect(() => {
    const firstOpt = activeTab?.challenge?.options[0]?.id ?? '';
    setSelectedOptionId(firstOpt);
  }, [activeTabId, activeTab]);

  useEffect(() => {
    if (!animated) {
      setVisibleLines(lines.length);
      setJudgePhase('accepted');
      return;
    }

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleLines(lines.length);
      setJudgePhase(selectedOption?.isCorrect === false ? 'wrong' : 'accepted');
      return;
    }

    setVisibleLines(Math.min(3, lines.length));
    setJudgePhase('typing');

    const timer = setInterval(() => {
      setVisibleLines((prev) => {
        if (prev < lines.length) {
          setJudgePhase('typing');
          return prev + 1;
        }
        return prev;
      });
    }, 210);

    return () => clearInterval(timer);
    // Chỉ chạy lại hiệu ứng gõ khi đổi tab ngôn ngữ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animated, activeTabId]);

  useEffect(() => {
    if (!animated || judgePhase !== 'typing' || visibleLines < lines.length) return;
    setJudgePhase('running');
    const t = setTimeout(() => {
      setJudgePhase(selectedOption?.isCorrect === false ? 'wrong' : 'accepted');
    }, 550);
    return () => clearTimeout(t);
  }, [animated, visibleLines, lines.length, judgePhase, selectedOption?.isCorrect]);

  const handleSelectOption = (opt: CodeChallengeOption) => {
    setSelectedOptionId(opt.id);
    setVisibleLines(lines.length);
    setJudgePhase('running');
    window.setTimeout(() => {
      setJudgePhase(opt.isCorrect ? 'accepted' : 'wrong');
    }, 350);
  };

  const handleRunSample = () => {
    setVisibleLines(lines.length);
    setJudgePhase('running');
    window.setTimeout(() => {
      setJudgePhase(selectedOption?.isCorrect === false ? 'wrong' : 'accepted');
    }, 400);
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
        'rounded-[12px] border border-[#2E2656] bg-[#0B0F1A] text-white overflow-hidden shadow-[0_18px_40px_-16px_rgba(0,0,0,0.65)]',
        className
      )}
    >
      {/* Top IDE Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#161329] border-b border-white/10 text-[12px]">
        <div className="flex items-center gap-2 min-w-0">
          {tabs && tabs.length > 0 ? (
            <div className="flex items-center gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTabId(tab.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-[5px] text-[11.5px] font-medium transition-colors cursor-pointer',
                    tab.id === activeTab?.id
                      ? 'bg-[#6D28D9] text-white'
                      : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/80 shrink-0" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/80 shrink-0" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]/80 shrink-0" />
              <span className="ml-1 text-[#E2E8F0] truncate font-mono">{displayFilename}</span>
              <span className="text-[#64748B] text-[11px] uppercase">{displayLanguage}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunSample}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] bg-[#16A34A]/20 hover:bg-[#16A34A]/30 border border-[#22C55E]/30 text-[#4ADE80] text-[11.5px] font-medium transition-colors cursor-pointer"
          >
            <Play className="h-3 w-3" />
            <span>Chạy kiểm tra</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Sao chép đoạn mã"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[5px] text-[#94A3B8] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Đã chép' : 'Chép'}</span>
          </button>
        </div>
      </div>

      {/* Code Lines */}
      <div className="p-4 overflow-x-auto font-mono text-[12px] leading-[1.65] min-h-[228px]">
        <table className="w-full border-collapse">
          <tbody>
            {lines.slice(0, visibleLines).map((line, idx) => {
              const isHighlighted =
                selectedOption && line.includes(selectedOption.code);
              return (
                <tr key={idx} className={isHighlighted ? 'bg-[#6D28D9]/20' : undefined}>
                  <td className="pr-3.5 text-right select-none text-[#475569] w-7 align-top">
                    {idx + 1}
                  </td>
                  <td className="text-[#E2E8F0] whitespace-pre">{highlightLine(line)}</td>
                </tr>
              );
            })}
            {animated && judgePhase === 'typing' && (
              <tr>
                <td className="pr-3.5 text-right select-none text-[#475569] w-7">
                  {visibleLines + 1}
                </td>
                <td>
                  <span className="inline-block h-4 w-2 bg-[#A78BFA] animate-pulse align-middle" />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Interactive Challenge Picker */}
      {challenge && (
        <div className="px-3.5 py-2.5 bg-[#110E22] border-t border-white/10 space-y-2">
          <p className="text-[11.5px] font-medium text-[#CBD5E1]">{challenge.prompt}</p>
          <div className="flex flex-wrap gap-1.5">
            {challenge.options.map((opt) => {
              const active = opt.id === selectedOptionId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className={cn(
                    'px-2.5 py-1 rounded-[6px] border font-mono text-[11.5px] transition-colors cursor-pointer',
                    active
                      ? 'border-[#A78BFA] bg-[#6D28D9]/35 text-white'
                      : 'border-white/15 bg-white/5 text-[#CBD5E1] hover:border-white/30 hover:text-white'
                  )}
                >
                  {opt.code}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Output & Verdict Footer */}
      <div className="px-3.5 py-2.5 bg-[#161329] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
          {judgePhase === 'typing' && (
            <span className="text-[#94A3B8]">Đang soạn thảo mã nguồn...</span>
          )}
          {judgePhase === 'running' && (
            <span className="text-[#FBBF24] animate-pulse">Đang chấm 3/3 test mẫu...</span>
          )}
          {judgePhase === 'accepted' && (
            <span className="inline-flex items-center gap-1.5 text-[#4ADE80] font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Accepted • Output: {displayOutput} • 12 ms</span>
            </span>
          )}
          {judgePhase === 'wrong' && (
            <span className="inline-flex items-center gap-1.5 text-[#F87171] font-medium">
              <XCircle className="h-3.5 w-3.5" />
              <span>Wrong Answer • Output: {displayOutput} (Kỳ vọng: [0, 1])</span>
            </span>
          )}
          {judgePhase === 'idle' && (
            <span className="text-[#94A3B8]">Chọn phương án và nhấn Chạy kiểm tra</span>
          )}
        </div>
        {caption && (
          <span className="text-[#94A3B8] font-mono text-[11px] truncate">{displayFilename}</span>
        )}
      </div>
    </div>
  );
}
