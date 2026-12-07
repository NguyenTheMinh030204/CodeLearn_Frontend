import { useEffect, useState } from 'react';

interface CodeToken {
  text: string;
  color: string;
}

const CODE_LINES: CodeToken[][] = [
  [
    { text: 'public ', color: '#C084FC' },
    { text: 'class ', color: '#C084FC' },
    { text: 'Solution ', color: '#38BDF8' },
    { text: '{', color: '#E2E8F0' },
  ],
  [
    { text: '  int[] ', color: '#38BDF8' },
    { text: 'TwoSum', color: '#60A5FA' },
    { text: '(', color: '#E2E8F0' },
    { text: 'int[] ', color: '#38BDF8' },
    { text: 'a, ', color: '#E2E8F0' },
    { text: 'int ', color: '#38BDF8' },
    { text: 't) {', color: '#E2E8F0' },
  ],
  [
    { text: '    var ', color: '#C084FC' },
    { text: 'map = ', color: '#E2E8F0' },
    { text: 'new ', color: '#C084FC' },
    { text: 'Dictionary', color: '#38BDF8' },
    { text: '<int,int>();', color: '#94A3B8' },
  ],
  [
    { text: '    for ', color: '#C084FC' },
    { text: '(int i=0; i<a.Length; i++) {', color: '#E2E8F0' },
  ],
  [
    { text: '      int ', color: '#38BDF8' },
    { text: 'need = t - a[i];', color: '#E2E8F0' },
  ],
  [
    { text: '      if ', color: '#C084FC' },
    { text: '(map.ContainsKey(need))', color: '#E2E8F0' },
  ],
  [
    { text: '        return ', color: '#C084FC' },
    { text: 'new[] { map[need], i };', color: '#E2E8F0' },
  ],
  [{ text: '      map[a[i]] = i;', color: '#E2E8F0' }],
  [{ text: '    }', color: '#E2E8F0' }],
  [
    { text: '    return ', color: '#C084FC' },
    { text: 'Array.Empty<int>();', color: '#94A3B8' },
  ],
  [{ text: '  }', color: '#E2E8F0' }],
  [{ text: '}', color: '#E2E8F0' }],
];

export function AuthCodeAnimation() {
  const [visibleLines, setVisibleLines] = useState(5);
  const [judgePhase, setJudgePhase] = useState<'typing' | 'running' | 'accepted'>('typing');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    setReducedMotion(prefersReduced);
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
    }, 480);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (reducedMotion || visibleLines < CODE_LINES.length) return;

    setJudgePhase('running');
    const t1 = setTimeout(() => setJudgePhase('accepted'), 1100);
    const t2 = setTimeout(() => {
      setVisibleLines(3);
      setJudgePhase('typing');
    }, 5200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [visibleLines, reducedMotion]);

  const isTyping = judgePhase === 'typing' && !reducedMotion;

  return (
    <div className="w-full aspect-[10/11] rounded-[12px] border border-[#CBD5E1] dark:border-[#1E293B] bg-[#F1F5F9] overflow-hidden shadow-xs">
      <svg
        viewBox="0 0 500 550"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Minh họa cú mèo lập trình viên đang viết mã trên bàn làm việc"
        className="w-full h-full block"
      >
        <defs>
          <clipPath id="editorClipPortrait">
            <rect x="172" y="136" width="290" height="218" rx="6" />
          </clipPath>
        </defs>

        <style>{`
          @keyframes owlBlink {
            0%, 92%, 100% { transform: scaleY(1); }
            96% { transform: scaleY(0.08); }
          }
          @keyframes owlBreathe {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-1.5px); }
          }
          @keyframes owlHeadTilt {
            0%, 100% { transform: rotate(0deg); }
            40% { transform: rotate(1.1deg); }
            75% { transform: rotate(-0.7deg); }
          }
          @keyframes wingTypeLeft {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-2.5px); }
          }
          @keyframes wingTypeRight {
            0%, 100% { transform: translateY(-2px); }
            50% { transform: translateY(0.5px); }
          }
          @keyframes cursorBlink {
            0%, 49% { opacity: 1; }
            50%, 100% { opacity: 0; }
          }
          .owl-eye-group {
            transform-box: fill-box;
            transform-origin: center;
            animation: ${reducedMotion ? 'none' : 'owlBlink 4.8s ease-in-out infinite'};
          }
          .owl-body {
            transform-box: fill-box;
            transform-origin: center bottom;
            animation: ${reducedMotion ? 'none' : 'owlBreathe 4.2s ease-in-out infinite'};
          }
          .owl-head {
            transform-box: fill-box;
            transform-origin: 50% 80%;
            animation: ${reducedMotion ? 'none' : 'owlHeadTilt 7s ease-in-out infinite'};
          }
          .owl-wing-l {
            transform-box: fill-box;
            transform-origin: top center;
            animation: ${isTyping ? 'wingTypeLeft 0.44s ease-in-out infinite' : 'none'};
          }
          .owl-wing-r {
            transform-box: fill-box;
            transform-origin: top center;
            animation: ${isTyping ? 'wingTypeRight 0.44s ease-in-out infinite' : 'none'};
          }
          .editor-cursor {
            animation: ${reducedMotion ? 'none' : 'cursorBlink 1s steps(1) infinite'};
          }
        `}</style>

        {/* Clean Flat Daylight Studio Wall */}
        <rect width="500" height="550" fill="#F1F5F9" />

        {/* Daylight Window (Top Left) */}
        <rect x="34" y="34" width="124" height="82" rx="6" fill="#DBEAFE" stroke="#1E293B" strokeWidth="2" />
        <line x1="96" y1="34" x2="96" y2="116" stroke="#1E293B" strokeWidth="2" />
        <line x1="34" y1="75" x2="158" y2="75" stroke="#1E293B" strokeWidth="2" />

        {/* Wall Shelf with Potted Plant (Top Right) */}
        <line x1="298" y1="92" x2="454" y2="92" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M324 70H352L348 90H328L324 70Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M338 70C338 56 328 50 324 54C322 60 330 68 338 70Z" fill="#10B981" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M338 70C338 54 348 46 354 52C356 58 346 68 338 70Z" fill="#34D399" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Small books on wall shelf */}
        <rect x="382" y="56" width="16" height="34" rx="2" fill="#2563EB" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="400" y="62" width="14" height="28" rx="2" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="416" y="58" width="15" height="32" rx="2" fill="#8B5CF6" stroke="#1E293B" strokeWidth="1.8" />

        {/* Natural Desk */}
        <rect x="0" y="458" width="500" height="92" fill="#E2E8F0" />
        <line x1="0" y1="458" x2="500" y2="458" stroke="#1E293B" strokeWidth="2.5" />

        {/* Desk Lamp (Left edge) */}
        <path d="M22 458C22 450 56 450 56 458H22Z" fill="#2563EB" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M39 452L30 332L66 268" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="30" cy="332" r="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <path d="M52 258L82 248L94 270L58 275L52 258Z" fill="#2563EB" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />

        {/* Monitor Stand */}
        <rect x="302" y="388" width="30" height="62" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2" />
        <path d="M268 450H366L358 458H276L268 450Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />

        {/* Monitor Frame */}
        <rect x="160" y="124" width="314" height="266" rx="12" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
        {/* Monitor Screen */}
        <rect x="172" y="136" width="290" height="218" rx="6" fill="#0F172A" stroke="#1E293B" strokeWidth="1.5" />

        {/* Code Editor inside Monitor */}
        <g clipPath="url(#editorClipPortrait)">
          <rect x="172" y="136" width="290" height="24" fill="#1E293B" />
          <circle cx="185" cy="148" r="3" fill="#EF4444" />
          <circle cx="195" cy="148" r="3" fill="#F59E0B" />
          <circle cx="205" cy="148" r="3" fill="#22C55E" />
          <rect x="218" y="140" width="84" height="20" rx="4" fill="#0F172A" />
          <text
            x="228"
            y="153"
            fill="#E2E8F0"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
            fontSize="9"
            fontWeight="500"
          >
            TwoSum.cs
          </text>
          <rect x="408" y="140" width="44" height="16" rx="4" fill="#0F172A" />
          <text
            x="414"
            y="151"
            fill="#38BDF8"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
            fontSize="8"
          >
            C# .NET
          </text>
        </g>

        {/* Code Lines inside Monitor */}
        <g fontFamily="JetBrains Mono, ui-monospace, monospace" fontSize="8.6">
          {CODE_LINES.slice(0, visibleLines).map((tokens, lineIdx) => {
            const y = 175 + lineIdx * 12.5;
            return (
              <g key={lineIdx}>
                <text x="184" y={y} fill="#64748B" textAnchor="end" fontSize="8">
                  {lineIdx + 1}
                </text>
                <text x="193" y={y}>
                  {tokens.map((tok, tIdx) => (
                    <tspan key={tIdx} fill={tok.color}>
                      {tok.text}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}

          {isTyping && (
            <rect
              className="editor-cursor"
              x="193"
              y={166 + visibleLines * 12.5}
              width="5"
              height="9.5"
              rx="1"
              fill="#38BDF8"
            />
          )}
        </g>

        {/* Terminal Output Bar inside Monitor */}
        <rect x="172" y="328" width="290" height="26" fill="#1E293B" />
        <text
          x="182"
          y="344"
          fontFamily="JetBrains Mono, ui-monospace, monospace"
          fontSize="8.8"
          fill={
            judgePhase === 'accepted'
              ? '#4ADE80'
              : judgePhase === 'running'
                ? '#FBBF24'
                : '#CBD5E1'
          }
        >
          {judgePhase === 'typing' && '> Đang viết giải thuật O(n)...'}
          {judgePhase === 'running' && '> Running 3/3 sample tests...'}
          {judgePhase === 'accepted' && '✓ Accepted • 18 ms • 4.2 MB'}
        </text>

        {/* Mug & Desk Books (Bottom Right) */}
        <path d="M460 434C467 434 469 448 460 450" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="434" y="426" width="26" height="32" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />

        <rect x="364" y="438" width="60" height="20" rx="3" fill="#2563EB" stroke="#1E293B" strokeWidth="2" />
        <rect x="370" y="420" width="48" height="18" rx="3" fill="#38BDF8" stroke="#1E293B" strokeWidth="2" />

        {/* Keyboard on Desk */}
        <path d="M204 458L216 444H336L346 458H204Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <line x1="222" y1="449" x2="328" y2="449" stroke="#64748B" strokeWidth="2" strokeDasharray="6 3" />
        <line x1="218" y1="454" x2="332" y2="454" stroke="#64748B" strokeWidth="2" strokeDasharray="8 3" />

        {/* === EDITORIAL OWL PROGRAMMER (Foreground Left) === */}
        <g transform="translate(52, 232)">
          {/* Chair back */}
          <rect x="18" y="96" width="104" height="126" rx="18" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2.2" />

          {/* Owl Body */}
          <g className="owl-body">
            {/* Hoodie */}
            <path
              d="M16 174C16 128 40 104 72 104C104 104 128 128 128 174V226H16V174Z"
              fill="#2563EB"
              stroke="#1E293B"
              strokeWidth="2.2"
            />
            {/* Collar trim */}
            <path
              d="M42 110C52 126 92 126 102 110C92 102 52 102 42 110Z"
              fill="#6D28D9"
              stroke="#1E293B"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Drawstrings */}
            <line x1="63" y1="124" x2="61" y2="148" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="81" y1="124" x2="83" y2="148" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />

            {/* Owl Head */}
            <g className="owl-head">
              <path
                d="M26 28L44 38C53 34 63 32 74 32C85 32 95 34 104 38L120 26L116 52C123 62 126 74 126 85C126 111 103 126 74 126C45 126 22 111 22 85C22 74 25 62 32 52L26 28Z"
                fill="#334155"
                stroke="#1E293B"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Facial disc */}
              <path
                d="M36 80C36 62 50 51 66 55C70 56 72 59 74 62C76 59 78 56 82 55C98 51 113 62 113 80C113 98 98 110 74 110C50 110 36 98 36 80Z"
                fill="#F8FAFC"
                stroke="#1E293B"
                strokeWidth="1.8"
              />
              {/* Brow */}
              <path
                d="M40 54C50 48 63 50 74 59C85 50 98 48 108 54"
                stroke="#1E293B"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Eyes */}
              <g className="owl-eye-group">
                <circle cx="58" cy="76" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.6" />
                <circle cx="92" cy="76" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.6" />
                <circle cx="61.5" cy="75.5" r="4.8" fill="#0F172A" />
                <circle cx="95.5" cy="75.5" r="4.8" fill="#0F172A" />
                <circle cx="63.2" cy="73.4" r="1.7" fill="#FFFFFF" />
                <circle cx="97.2" cy="73.4" r="1.7" fill="#FFFFFF" />
              </g>

              {/* Glasses */}
              <circle cx="58" cy="76" r="13.5" stroke="#0F172A" strokeWidth="2.6" />
              <circle cx="92" cy="76" r="13.5" stroke="#0F172A" strokeWidth="2.6" />
              <path d="M71.5 75H78.5" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="37" y1="73" x2="44.5" y2="75" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />

              {/* Beak */}
              <path
                d="M74 82L79.5 88.5L74 95L68.5 88.5L74 82Z"
                fill="#F59E0B"
                stroke="#1E293B"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </g>

            {/* Wings / Hands typing */}
            <g className="owl-wing-l">
              <path
                d="M22 154C12 174 16 202 38 214L154 226C160 227 164 222 162 216C160 210 152 208 144 206L48 192C42 178 38 164 32 152C28 148 24 150 22 154Z"
                fill="#1D4ED8"
                stroke="#1E293B"
                strokeWidth="2"
              />
              <ellipse cx="158" cy="220" rx="8.5" ry="5" fill="#475569" stroke="#1E293B" strokeWidth="1.8" />
            </g>
            <g className="owl-wing-r">
              <path
                d="M118 148C132 166 150 192 214 214C220 217 226 215 225 209C224 203 216 198 208 195C168 182 142 164 130 146C126 141 121 143 118 148Z"
                fill="#2563EB"
                stroke="#1E293B"
                strokeWidth="2"
              />
              <ellipse cx="220" cy="212" rx="8.5" ry="5" fill="#475569" stroke="#1E293B" strokeWidth="1.8" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
