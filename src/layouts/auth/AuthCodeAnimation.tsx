import { useEffect, useState } from 'react';

interface CodeToken {
  text: string;
  color: string;
}

const CODE_LINES: CodeToken[][] = [
  [
    { text: 'public class ', color: '#C084FC' },
    { text: 'Solution ', color: '#FFFFFF' },
    { text: '{', color: '#9E95B8' },
  ],
  [
    { text: '  int[] ', color: '#A855F7' },
    { text: 'TwoSum', color: '#E9D5FF' },
    { text: '(int[] nums, int target) {', color: '#D8D2E8' },
  ],
  [
    { text: '    var ', color: '#C084FC' },
    { text: 'seen = ', color: '#D8D2E8' },
    { text: 'new ', color: '#C084FC' },
    { text: 'Dictionary<int, int>();', color: '#9E95B8' },
  ],
  [
    { text: '    for ', color: '#C084FC' },
    { text: '(int i = 0; i < nums.Length; i++) {', color: '#D8D2E8' },
  ],
  [
    { text: '      int diff = target - nums[i];', color: '#D8D2E8' },
  ],
  [
    { text: '      if (seen.TryGetValue(diff, out var idx))', color: '#D8D2E8' },
  ],
  [
    { text: '        return ', color: '#C084FC' },
    { text: 'new[] { idx, i };', color: '#F3E8FF' },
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
];

type JudgePhase = 'typing' | 'running' | 'accepted';

export function AuthCodeAnimation() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visibleLines, setVisibleLines] = useState(1);
  const [judgePhase, setJudgePhase] = useState<JudgePhase>('typing');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setVisibleLines(CODE_LINES.length);
      setJudgePhase('accepted');
      return;
    }

    if (visibleLines < CODE_LINES.length) {
      const t = setTimeout(() => {
        setVisibleLines((prev) => prev + 1);
      }, 240);
      return () => clearTimeout(t);
    }

    setJudgePhase('running');
    const t1 = setTimeout(() => setJudgePhase('accepted'), 700);
    const t2 = setTimeout(() => {
      setVisibleLines(1);
      setJudgePhase('typing');
    }, 4500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [visibleLines, reducedMotion]);

  const isTyping = judgePhase === 'typing' && !reducedMotion;

  return (
    <div className="w-full aspect-[5/4] bg-transparent overflow-visible select-none">
      <svg
        viewBox="0 0 560 448"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Minh họa linh vật cú mèo CodeLearn lập trình trên không gian làm việc hiện đại"
        className="w-full h-full block overflow-visible"
      >
        <defs>
          <clipPath id="monitorCodeClip">
            <rect x="194" y="92" width="318" height="202" rx="6" />
          </clipPath>
          <linearGradient id="softBackdropAura" x1="120" y1="40" x2="460" y2="390" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F3E8FF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#EDE9FE" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="deskSurfaceGrad" x1="36" y1="360" x2="524" y2="360" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E5E1EF" stopOpacity="0.3" />
            <stop offset="15%" stopColor="#E5E1EF" stopOpacity="0.9" />
            <stop offset="85%" stopColor="#E5E1EF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#E5E1EF" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        <style>
          {`
            @keyframes owlSubtleFloat {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-2px); }
            }
            @keyframes owlBlink {
              0%, 92%, 100% { transform: scaleY(1); }
              96% { transform: scaleY(0.1); }
            }
            @keyframes handPulseLeft {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(1.8px); }
            }
            @keyframes handPulseRight {
              0%, 100% { transform: translateY(1.8px); }
              50% { transform: translateY(0px); }
            }
            .owl-idle { animation: owlSubtleFloat 4.2s ease-in-out infinite; }
            .owl-eyes { transform-origin: 108px 206px; animation: owlBlink 5s ease-in-out infinite; }
            .wing-l-typing { animation: handPulseLeft 0.34s ease-in-out infinite; }
            .wing-r-typing { animation: handPulseRight 0.34s ease-in-out infinite; }
            @media (prefers-reduced-motion: reduce) {
              .owl-idle, .owl-eyes, .wing-l-typing, .wing-r-typing { animation: none !important; }
            }
          `}
        </style>

        {/* Subtle organic editorial backdrop shape (no boxed border) */}
        <ellipse cx="290" cy="236" rx="228" ry="158" fill="url(#softBackdropAura)" />
        <circle cx="482" cy="78" r="28" fill="#F3E8FF" />
        <circle cx="88" cy="112" r="18" fill="#F3E8FF" />

        {/* Subtle floating shelf with plant & books */}
        <g transform="translate(362, 34)">
          <line x1="0" y1="36" x2="132" y2="36" stroke="#1A1033" strokeWidth="2" strokeLinecap="round" />
          {/* Plant pot */}
          <path d="M18 18H38L35 35H21L18 18Z" fill="#FFFFFF" stroke="#1A1033" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M28 18C28 8 20 3 16 7C14 11 21 17 28 18Z" fill="#16A34A" stroke="#1A1033" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M28 18C28 7 37 2 41 6C43 11 35 17 28 18Z" fill="#22C55E" stroke="#1A1033" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Books */}
          <rect x="64" y="8" width="14" height="27" rx="2" fill="#4C1D95" stroke="#1A1033" strokeWidth="1.8" />
          <rect x="80" y="13" width="13" height="22" rx="2" fill="#6D28D9" stroke="#1A1033" strokeWidth="1.8" />
          <rect x="95" y="10" width="14" height="25" rx="2" fill="#9333EA" stroke="#1A1033" strokeWidth="1.8" />
        </g>

        {/* Minimalist Desk Lamp (Left) */}
        <g>
          <path d="M36 358C36 350 70 350 70 358H36Z" fill="#4C1D95" stroke="#1A1033" strokeWidth="2" strokeLinejoin="round" />
          <path d="M53 352L44 236L78 176" stroke="#1A1033" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="44" cy="236" r="4" fill="#FFFFFF" stroke="#1A1033" strokeWidth="2" />
          <path d="M65 166L95 156L106 178L71 183L65 166Z" fill="#6D28D9" stroke="#1A1033" strokeWidth="2" strokeLinejoin="round" />
        </g>

        {/* Monitor Stand & Shadow */}
        <rect x="334" y="308" width="38" height="46" fill="#DDD6FE" stroke="#1A1033" strokeWidth="2" />
        <path d="M300 354H406L398 360H308L300 354Z" fill="#9E95B8" stroke="#1A1033" strokeWidth="2" strokeLinejoin="round" />

        {/* Main Code Monitor */}
        <rect x="180" y="80" width="346" height="244" rx="14" fill="#FFFFFF" stroke="#1A1033" strokeWidth="2.4" />
        <rect x="194" y="92" width="318" height="202" rx="6" fill="#1A1033" stroke="#1A1033" strokeWidth="1.5" />

        {/* Editor Top Bar */}
        <g clipPath="url(#monitorCodeClip)">
          <rect x="194" y="92" width="318" height="26" fill="#241747" />
          <circle cx="208" cy="105" r="3.4" fill="#EF4444" />
          <circle cx="220" cy="105" r="3.4" fill="#F59E0B" />
          <circle cx="232" cy="105" r="3.4" fill="#16A34A" />
          <rect x="246" y="97" width="88" height="21" rx="4" fill="#1A1033" />
          <text
            x="290"
            y="110"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8.8"
            fill="#F3E8FF"
            fontWeight="600"
          >
            TwoSum.cs
          </text>
          <rect x="448" y="97" width="52" height="16" rx="4" fill="#4C1D95" />
          <text
            x="474"
            y="108"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8"
            fill="#F3E8FF"
            fontWeight="600"
          >
            C# .NET
          </text>

          {/* Code Lines */}
          {CODE_LINES.slice(0, visibleLines).map((tokens, lineIdx) => {
            const y = 132 + lineIdx * 11.8;
            let cursorX = 218;
            return (
              <g key={lineIdx}>
                <text
                  x="208"
                  y={y}
                  textAnchor="end"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="7.8"
                  fill="#625B75"
                >
                  {lineIdx + 1}
                </text>
                {tokens.map((tok, tokIdx) => {
                  const x = cursorX;
                  cursorX += tok.text.length * 5.05;
                  return (
                    <text
                      key={tokIdx}
                      x={x}
                      y={y}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="8.3"
                      fill={tok.color}
                    >
                      {tok.text}
                    </text>
                  );
                })}
              </g>
            );
          })}

          {/* Bottom Judge0 Status Bar */}
          <rect x="194" y="270" width="318" height="24" fill="#241747" />
          {judgePhase === 'typing' && (
            <text x="206" y="285" fontFamily="Inter, sans-serif" fontSize="8.5" fill="#C4B5FD">
              Đang soạn thảo giải thuật...
            </text>
          )}
          {judgePhase === 'running' && (
            <text x="206" y="285" fontFamily="Inter, sans-serif" fontSize="8.5" fill="#F59E0B" fontWeight="600">
              Judge0: Đang chạy test cases...
            </text>
          )}
          {judgePhase === 'accepted' && (
            <text x="206" y="285" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#22C55E" fontWeight="600">
              ✓ Accepted • 18 ms • 4.2 MB
            </text>
          )}
        </g>

        {/* Monitor Chin Indicator */}
        <circle cx="353" cy="309" r="3" fill="#6D28D9" />

        {/* Subtle AI Hint Pill (Top-Right of Monitor) */}
        <g transform="translate(422, 62)">
          <rect x="0" y="0" width="114" height="28" rx="14" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="1.5" />
          <circle cx="15" cy="14" r="7" fill="#6D28D9" />
          <path d="M15 10.5L15.9 13.1L18.5 14L15.9 14.9L15 17.5L14.1 14.9L11.5 14L14.1 13.1L15 10.5Z" fill="#FFFFFF" />
          <text x="28" y="17.5" fontFamily="Inter, sans-serif" fontSize="9.5" fontWeight="600" fill="#1A1033">
            AI Trợ giảng 24/7
          </text>
        </g>

        {/* Desk Surface */}
        <rect x="28" y="358" width="504" height="6" rx="3" fill="url(#deskSurfaceGrad)" />
        <line x1="28" y1="358" x2="532" y2="358" stroke="#1A1033" strokeWidth="2.2" strokeLinecap="round" />

        {/* Desk Props (Right) */}
        <rect x="412" y="338" width="60" height="20" rx="4" fill="#4C1D95" stroke="#1A1033" strokeWidth="1.8" />
        <rect x="418" y="322" width="48" height="16" rx="3" fill="#7C3AED" stroke="#1A1033" strokeWidth="1.8" />
        <path d="M507 336C514 336 516 349 507 351" stroke="#1A1033" strokeWidth="2" strokeLinecap="round" />
        <rect x="482" y="328" width="25" height="30" rx="4" fill="#FFFFFF" stroke="#1A1033" strokeWidth="1.8" />

        {/* Keyboard */}
        <path d="M222 358L234 344H354L364 358H222Z" fill="#FFFFFF" stroke="#1A1033" strokeWidth="2" strokeLinejoin="round" />
        <line x1="242" y1="350" x2="344" y2="350" stroke="#9E95B8" strokeWidth="2" strokeLinecap="round" />

        {/* CodeLearn Owl Mascot (Refined Proportions, Deep Violet Hoodie) */}
        <g className="owl-idle" transform="translate(46, 134)">
          {/* Chair back */}
          <rect x="18" y="98" width="96" height="120" rx="16" fill="#E5E1EF" stroke="#1A1033" strokeWidth="2" />

          {/* Hoodie Body */}
          <path
            d="M16 170C16 126 38 104 68 104C98 104 120 126 120 170V224H16V170Z"
            fill="#6D28D9"
            stroke="#1A1033"
            strokeWidth="2.2"
          />
          {/* Hoodie Collar */}
          <path
            d="M38 110C49 124 87 124 98 110C88 102 48 102 38 110Z"
            fill="#5B21B6"
            stroke="#1A1033"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="59" y1="122" x2="57" y2="146" stroke="#F3E8FF" strokeWidth="2" strokeLinecap="round" />
          <line x1="77" y1="122" x2="79" y2="146" stroke="#F3E8FF" strokeWidth="2" strokeLinecap="round" />

          {/* Owl Head */}
          <path
            d="M24 30L42 40C50 36 59 34 69 34C79 34 88 36 96 40L114 30L110 54C116 63 119 74 119 84C119 108 97 122 69 122C41 122 19 108 19 84C19 74 22 63 28 54L24 30Z"
            fill="#241747"
            stroke="#1A1033"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Facial Disc */}
          <path
            d="M33 79C33 63 46 53 61 57C65 58 67 61 69 63C71 61 73 58 77 57C92 53 105 63 105 79C105 95 92 106 69 106C46 106 33 95 33 79Z"
            fill="#F3E8FF"
            stroke="#1A1033"
            strokeWidth="1.8"
          />
          {/* Brow */}
          <path
            d="M38 56C47 50 59 52 69 60C79 52 91 50 100 56"
            stroke="#1A1033"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Friendly Eyes + Glasses */}
          <g className="owl-eyes">
            <circle cx="54" cy="76" r="9.2" fill="#FFFFFF" stroke="#1A1033" strokeWidth="1.6" />
            <circle cx="84" cy="76" r="9.2" fill="#FFFFFF" stroke="#1A1033" strokeWidth="1.6" />
            <circle cx="56.5" cy="75.5" r="4.4" fill="#1A1033" />
            <circle cx="86.5" cy="75.5" r="4.4" fill="#1A1033" />
            <circle cx="58" cy="73.6" r="1.5" fill="#FFFFFF" />
            <circle cx="88" cy="73.6" r="1.5" fill="#FFFFFF" />
          </g>
          <circle cx="54" cy="76" r="12.2" stroke="#1A1033" strokeWidth="2.3" />
          <circle cx="84" cy="76" r="12.2" stroke="#1A1033" strokeWidth="2.3" />
          <path d="M66.2 75H71.8" stroke="#1A1033" strokeWidth="2.3" strokeLinecap="round" />

          {/* Beak */}
          <path
            d="M69 81L74 87L69 93L64 87L69 81Z"
            fill="#F59E0B"
            stroke="#1A1033"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Natural Wing-Sleeves (Both Deep Violet, balanced proportions) */}
          <g className={isTyping ? 'wing-l-typing' : undefined}>
            <path
              d="M22 152C14 172 22 198 48 208L166 218C173 219 177 214 175 208C173 202 165 200 156 198L56 186C44 174 38 162 32 150C28 146 24 148 22 152Z"
              fill="#5B21B6"
              stroke="#1A1033"
              strokeWidth="2"
            />
            <ellipse cx="171" cy="213" rx="8" ry="4.8" fill="#4C1D95" stroke="#1A1033" strokeWidth="1.8" />
          </g>
          <g className={isTyping ? 'wing-r-typing' : undefined}>
            <path
              d="M112 146C124 166 144 190 212 212C219 215 224 212 223 206C222 200 214 195 206 192C164 179 138 162 124 144C120 140 115 142 112 146Z"
              fill="#7C3AED"
              stroke="#1A1033"
              strokeWidth="2"
            />
            <ellipse cx="218" cy="209" rx="8" ry="4.8" fill="#4C1D95" stroke="#1A1033" strokeWidth="1.8" />
          </g>
        </g>
      </svg>
    </div>
  );
}
