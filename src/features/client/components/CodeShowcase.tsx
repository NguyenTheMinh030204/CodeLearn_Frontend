import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Terminal } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

interface CodeShowcaseProps {
  filename: string;
  language: string;
  code: string;
  caption?: string;
  animated?: boolean;
  className?: string;
}

export function CodeShowcase({
  filename,
  language,
  code,
  caption,
  animated = true,
  className,
}: CodeShowcaseProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.trimEnd().split('\n');

  const [visibleLines, setVisibleLines] = useState(animated ? Math.min(3, lines.length) : lines.length);
  const [judgePhase, setJudgePhase] = useState<'typing' | 'running' | 'accepted'>(
    animated ? 'typing' : 'accepted'
  );

  useEffect(() => {
    if (!animated) {
      setVisibleLines(lines.length);
      setJudgePhase('accepted');
      return;
    }

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleLines(lines.length);
      setJudgePhase('accepted');
      return;
    }

    const timer = setInterval(() => {
      setVisibleLines((prev) => {
        if (prev < lines.length) {
          setJudgePhase('typing');
          return prev + 1;
        }
        return prev;
      });
    }, 300);

    return () => clearInterval(timer);
  }, [animated, lines.length]);

  useEffect(() => {
    if (!animated) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || visibleLines < lines.length) return;

    setJudgePhase('running');
    const t1 = setTimeout(() => setJudgePhase('accepted'), 850);
    const t2 = setTimeout(() => {
      setVisibleLines(Math.min(3, lines.length));
      setJudgePhase('typing');
    }, 4500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [animated, visibleLines, lines.length]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={cn(
        'rounded-[12px] border border-[#9B6DFF]/30 bg-[#0B1020]/95 text-white overflow-hidden shadow-[0_18px_42px_-12px_rgba(0,0,0,0.7)]',
        className
      )}
    >
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#17152F] border-b border-white/12 text-[12px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/80 shrink-0" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/80 shrink-0" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]/80 shrink-0" />
          <span className="ml-1 font-mono text-[#E2E8F0] truncate">{filename}</span>
          <span className="text-[#64748B] font-mono text-[11px] uppercase">{language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Sao chép đoạn mã"
          className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-white transition-colors shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
        </button>
      </div>

      <div className="p-4 overflow-x-auto font-mono text-[12px] leading-[1.65] min-h-[260px]">
        <table className="w-full border-collapse">
          <tbody>
            {lines.slice(0, visibleLines).map((line, idx) => (
              <tr key={idx}>
                <td className="pr-3.5 text-right select-none text-[#475569] w-7 align-top">
                  {idx + 1}
                </td>
                <td className="text-[#E2E8F0] whitespace-pre">{line || ' '}</td>
              </tr>
            ))}
            {animated && judgePhase === 'typing' && (
              <tr>
                <td className="pr-3.5 text-right select-none text-[#475569] w-7">
                  {visibleLines + 1}
                </td>
                <td>
                  <span className="inline-block h-4 w-2 bg-[#38BDF8] animate-pulse align-middle" />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2.5 bg-[#17152F] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 font-mono">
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
              Accepted • 14 ms • 3.8 MB
            </span>
          )}
        </div>
        {caption && <span className="text-[#64748B] truncate">{caption}</span>}
      </div>
    </div>
  );
}
