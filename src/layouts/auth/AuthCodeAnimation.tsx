import { useEffect, useState } from 'react';
import { CheckCircle2, FileCode2, Play, Terminal } from 'lucide-react';

const CODE_LINES = [
  'public class Solution {',
  '    public static int[] TwoSum(int[] nums, int target) {',
  '        var seen = new Dictionary<int, int>();',
  '        for (int i = 0; i < nums.Length; i++) {',
  '            int need = target - nums[i];',
  '            if (seen.ContainsKey(need))',
  '                return new[] { seen[need], i };',
  '            seen[nums[i]] = i;',
  '        }',
  '        return Array.Empty<int>();',
  '    }',
  '}',
];

export function AuthCodeAnimation() {
  const [visibleLines, setVisibleLines] = useState(4);
  const [judgePhase, setJudgePhase] = useState<'typing' | 'running' | 'accepted'>('typing');

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleLines(CODE_LINES.length);
      setJudgePhase('accepted');
      return;
    }

    const timer = setInterval(() => {
      setVisibleLines((prev) => {
        if (prev < CODE_LINES.length) {
          setJudgePhase('typing');
          return prev + 1;
        }
        return prev;
      });
    }, 320);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    if (visibleLines < CODE_LINES.length) return;

    setJudgePhase('running');
    const t1 = setTimeout(() => setJudgePhase('accepted'), 850);
    const t2 = setTimeout(() => {
      setVisibleLines(2);
      setJudgePhase('typing');
    }, 4500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [visibleLines]);

  return (
    <div className="space-y-4">
      {/* Animated Code Editor Window */}
      <div className="rounded-[12px] border border-[#1E293B] bg-[#0B1120] overflow-hidden shadow-md">
        {/* Window Topbar */}
        <div className="px-3.5 py-2.5 border-b border-[#1E293B] bg-[#111827] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]/80" />
            <span className="ml-2 inline-flex items-center gap-1.5 text-[12px] font-mono text-[#CBD5E1]">
              <FileCode2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              TwoSum.cs
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1E293B] text-[11px] font-mono text-[#94A3B8]">
            <Play className="h-2.5 w-2.5 text-[#22C55E]" />
            C# .NET
          </span>
        </div>

        {/* Animated Code Lines */}
        <div className="p-3.5 sm:p-4 font-mono text-[11px] sm:text-[12px] leading-[1.65] min-h-[210px] sm:min-h-[245px] text-[#E2E8F0] overflow-x-auto">
          {CODE_LINES.slice(0, visibleLines).map((line, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <span className="w-4 text-right text-[#475569] select-none shrink-0">{idx + 1}</span>
              <span className="whitespace-pre">{line}</span>
            </div>
          ))}
          {judgePhase === 'typing' && (
            <div className="flex items-center gap-3 mt-0.5">
              <span className="w-4 text-right text-[#475569] select-none">{visibleLines + 1}</span>
              <span className="inline-block h-4 w-2 bg-[#38BDF8] animate-pulse" />
            </div>
          )}
        </div>

        {/* Animated Judge Output Bar */}
        <div className="px-4 py-3 border-t border-[#1E293B] bg-[#111827] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[12px] font-mono">
            <Terminal className="h-3.5 w-3.5 text-[#94A3B8]" />
            {judgePhase === 'typing' && (
              <span className="text-[#94A3B8]">Đang soạn thảo giải thuật O(n)...</span>
            )}
            {judgePhase === 'running' && (
              <span className="text-[#FBBF24] animate-pulse">Đang chấm 3/3 test mẫu...</span>
            )}
            {judgePhase === 'accepted' && (
              <span className="inline-flex items-center gap-1.5 text-[#4ADE80] font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Accepted • 18 ms • 4.2 MB
              </span>
            )}
          </div>
          <span className="text-[11px] font-mono text-[#64748B]">CL-012</span>
        </div>
      </div>

      {/* Animated Learning Progress Strip */}
      <div className="p-3.5 rounded-[10px] border border-[#1E293B] bg-[#111827] flex items-center justify-between gap-4">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-[#E2E8F0] truncate">
              Lộ trình: Cấu trúc dữ liệu & Giải thuật
            </span>
            <span className="font-mono text-[#38BDF8]">
              {judgePhase === 'accepted' ? '85%' : '75%'}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#2563EB] transition-all duration-700"
              style={{ width: judgePhase === 'accepted' ? '85%' : '75%' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
