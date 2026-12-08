import { useEffect, useState } from 'react';
import { Terminal } from 'lucide-react';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';

interface CodeToken {
  text: string;
  color: string;
}

const CODE_LINES: CodeToken[][] = [
  [
    { text: 'function ', color: '#C084FC' },
    { text: 'learnToCode', color: '#67E8F9' },
    { text: '() {', color: '#CBD5E1' },
  ],
  [
    { text: '  const ', color: '#C084FC' },
    { text: 'skills ', color: '#F8FAFC' },
    { text: '= [', color: '#CBD5E1' },
    { text: '"HTML"', color: '#86EFAC' },
    { text: ', ', color: '#CBD5E1' },
    { text: '"CSS"', color: '#86EFAC' },
    { text: ', ', color: '#CBD5E1' },
    { text: '"JavaScript"', color: '#86EFAC' },
    { text: '];', color: '#CBD5E1' },
  ],
  [],
  [
    { text: '  skills.', color: '#F8FAFC' },
    { text: 'forEach', color: '#67E8F9' },
    { text: '(skill => {', color: '#CBD5E1' },
  ],
  [
    { text: '    console.', color: '#F8FAFC' },
    { text: 'log', color: '#67E8F9' },
    { text: '(', color: '#CBD5E1' },
    { text: '`Learning ${', color: '#86EFAC' },
    { text: 'skill', color: '#FDE68A' },
    { text: '}...`', color: '#86EFAC' },
    { text: ');', color: '#CBD5E1' },
  ],
  [{ text: '  });', color: '#CBD5E1' }],
  [],
  [
    { text: '  return ', color: '#C084FC' },
    { text: '"Keep improving!"', color: '#86EFAC' },
    { text: ';', color: '#CBD5E1' },
  ],
  [{ text: '}', color: '#CBD5E1' }],
];

const TERMINAL_LINES = [
  { text: '> npm run learn', color: 'text-[#E2E8F0]' },
  { text: '> Loading learning environment...', color: 'text-[#C4B5FD]' },
  { text: '> Ready to improve your skills.', color: 'text-[#86EFAC]' },
];

const TOTAL_CODE_CHARS = CODE_LINES.reduce(
  (sum, tokens) => sum + tokens.reduce((lineSum, tok) => lineSum + tok.text.length, 0),
  0
);

export function AuthBrandingPanel() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [typedChars, setTypedChars] = useState(0);
  const [visibleTerminalLines, setVisibleTerminalLines] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setTypedChars(TOTAL_CODE_CHARS);
      setVisibleTerminalLines(TERMINAL_LINES.length);
      return;
    }

    if (typedChars < TOTAL_CODE_CHARS) {
      const timer = window.setTimeout(() => {
        setTypedChars((prev) => prev + 1);
      }, 34);
      return () => window.clearTimeout(timer);
    }

    if (visibleTerminalLines < TERMINAL_LINES.length) {
      const timer = window.setTimeout(() => {
        setVisibleTerminalLines((prev) => prev + 1);
      }, 360);
      return () => window.clearTimeout(timer);
    }

    const restartTimer = window.setTimeout(() => {
      setTypedChars(0);
      setVisibleTerminalLines(0);
    }, 2200);
    return () => window.clearTimeout(restartTimer);
  }, [reducedMotion, typedChars, visibleTerminalLines]);

  const isTypingCode = typedChars < TOTAL_CODE_CHARS;
  const isReady = visibleTerminalLines >= TERMINAL_LINES.length;

  let remainingChars = typedChars;
  let activeLineIdx = 0;
  for (let i = 0; i < CODE_LINES.length; i++) {
    const lineLen = CODE_LINES[i].reduce((sum, tok) => sum + tok.text.length, 0);
    if (remainingChars >= lineLen && i < CODE_LINES.length - 1) {
      remainingChars -= lineLen;
      activeLineIdx = i + 1;
    } else {
      activeLineIdx = i;
      break;
    }
  }

  return (
    <aside
      aria-label="Giới thiệu CodeLearn"
      className="relative w-full h-full bg-[#1A1033] text-[#F8FAFC] overflow-hidden flex flex-col justify-between px-5 sm:px-8 xl:px-12 py-5 lg:py-9 border-b lg:border-b-0 lg:border-r border-[#32225C]"
    >
      {/* Subtle layered radial lighting, tonal depth & fine technical grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 75% 50% at 18% 12%, rgba(109, 40, 217, 0.26), transparent 65%), radial-gradient(ellipse 65% 45% at 78% 78%, rgba(124, 58, 237, 0.14), transparent 70%), linear-gradient(180deg, rgba(26, 16, 51, 0) 0%, rgba(15, 8, 32, 0.42) 100%), linear-gradient(to right, rgba(196, 181, 253, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(196, 181, 253, 0.045) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 100% 100%, 32px 32px, 32px 32px',
        }}
      />

      {/* A. Brand Identity Area (hidden on mobile since header & form already display logo) */}
      <div className="relative z-10 hidden lg:block">
        <BrandLogo size="md" textClassName="text-[#F8FAFC]" />
      </div>

      {/* B. Main Messaging + C. Interactive Coding Environment */}
      <div className="relative z-10 my-auto py-1 lg:py-6 space-y-4 lg:space-y-6 max-w-[440px] w-full mx-auto">
        {/* B. Messaging */}
        <div className="space-y-2 lg:space-y-3">
          <p className="text-[10px] lg:text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[#C4B5FD]">
            LEARN · PRACTICE · IMPROVE
          </p>
          <h2 className="text-[24px] sm:text-[28px] lg:text-[34px] xl:text-[38px] font-bold tracking-[-0.025em] leading-[1.14] text-[#F8FAFC]">
            Learn to Code.
            <br />
            <span className="text-[#C084FC]">Build Your Future.</span>
          </h2>
          <p className="text-[13px] lg:text-[14px] xl:text-[14.5px] leading-[1.55] lg:leading-[1.6] text-[#D8D2E8]">
            Khám phá kiến thức lập trình, thực hành kỹ năng và phát triển tư duy công nghệ cùng
            CodeLearn.
          </p>
        </div>

        {/* C. Interactive Coding Environment */}
        <div className="rounded-[12px] bg-[#140B29]/95 border border-[#32225C] ring-1 ring-white/5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.65)] overflow-hidden">
          {/* Editor Window Bar */}
          <div className="px-3.5 py-2 bg-[#241747]/90 border-b border-[#32225C] flex items-center justify-between">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4C3A7A]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#4C3A7A]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#4C3A7A]" />
            </div>
            <span className="text-[11px] font-mono text-[#C4B5FD]">learn.js</span>
            <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-[4px] bg-[#6D28D9]/25 text-[#E9D5FF] border border-[#6D28D9]/40">
              JavaScript
            </span>
          </div>

          {/* Syntax-Highlighted Code Snippet */}
          <div className="px-3.5 py-2.5 lg:py-3 font-mono text-[11px] lg:text-[12px] leading-[1.58] lg:leading-[1.65] min-h-[164px] lg:min-h-[184px] overflow-x-auto">
            {(() => {
              let budget = typedChars;
              return CODE_LINES.slice(0, activeLineIdx + 1).map((tokens, lineIdx) => {
                const isActiveLine = lineIdx === activeLineIdx;
                return (
                  <div key={lineIdx} className="flex items-center gap-3 whitespace-pre">
                    <span className="w-4 text-right text-[10.5px] text-[#625B75] select-none shrink-0">
                      {lineIdx + 1}
                    </span>
                    <span>
                      {tokens.map((tok, tIdx) => {
                        if (budget <= 0) return null;
                        const sliceLen = Math.min(tok.text.length, budget);
                        budget -= sliceLen;
                        return (
                          <span key={tIdx} style={{ color: tok.color }}>
                            {tok.text.slice(0, sliceLen)}
                          </span>
                        );
                      })}
                      {isActiveLine && isTypingCode && (
                        <span
                          aria-hidden="true"
                          className="inline-block w-[6px] h-[13px] ml-0.5 align-middle bg-[#C084FC] animate-pulse"
                        />
                      )}
                    </span>
                  </div>
                );
              });
            })()}
          </div>

          {/* Small Terminal Panel (hidden on mobile to keep banner height compact) */}
          <div className="hidden lg:block bg-[#0F0820] border-t border-[#32225C] px-3.5 py-2.5 font-mono text-[11px] space-y-1">
            <div className="flex items-center justify-between text-[10.5px] text-[#94A3B8] pb-1 border-b border-[#241747]">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3 w-3 text-[#A855F7]" />
                <span>Terminal</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isReady ? 'bg-[#10B981]' : 'bg-[#C084FC] animate-pulse'
                  }`}
                />
                <span className={isReady ? 'text-[#86EFAC]' : 'text-[#C4B5FD]'}>
                  {isReady ? 'Ready' : 'Loading'}
                </span>
              </span>
            </div>

            <div className="min-h-[48px] space-y-0.5 leading-relaxed">
              {TERMINAL_LINES.slice(0, visibleTerminalLines).map((line, idx) => (
                <p key={idx} className={line.color}>
                  {line.text}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Footer Note */}
      <div className="relative z-10 hidden lg:block text-[12px] text-[#94A3B8]">
        Môi trường học lập trình &amp; luyện tập thuật toán trực tuyến
      </div>
    </aside>
  );
}
