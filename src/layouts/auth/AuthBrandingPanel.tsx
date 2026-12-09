import { useEffect, useState, type CSSProperties } from 'react';
import { OwlLogoMark } from '@/shared/components/ui/BrandLogo';

const HEADING_TEXT = 'Khám phá thế giới lập trình theo cách của bạn.';
const DESCRIPTION_TEXT =
  'CodeLearn đồng hành cùng bạn trên hành trình học tập, thực hành và chinh phục kiến thức lập trình với sự hỗ trợ của trí tuệ nhân tạo.';

const HEADING_WORDS = HEADING_TEXT.split(' ');
const DESCRIPTION_WORDS = DESCRIPTION_TEXT.split(' ');

const HEADING_START_MS = 280;
const HEADING_WORD_STEP_MS = 160;
const DESC_START_MS = HEADING_START_MS + HEADING_WORDS.length * HEADING_WORD_STEP_MS + 220;
const DESC_WORD_STEP_MS = 100;
const TOTAL_REVEAL_MS = DESC_START_MS + DESCRIPTION_WORDS.length * DESC_WORD_STEP_MS + 720;
const HOLD_VISIBLE_MS = 4200;
const FADE_OUT_MS = 1100;
const RESTART_GAP_MS = 350;

function revealStyle(delayMs: number): CSSProperties {
  return { '--reveal-delay': `${delayMs}ms` } as CSSProperties;
}

function wordStyle(delayMs: number): CSSProperties {
  return { '--word-delay': `${delayMs}ms` } as CSSProperties;
}

export function AuthBrandingPanel() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setFadingOut(false);
      return;
    }

    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, TOTAL_REVEAL_MS + HOLD_VISIBLE_MS);

    const restartTimer = window.setTimeout(() => {
      setFadingOut(false);
      setCycle((prev) => prev + 1);
    }, TOTAL_REVEAL_MS + HOLD_VISIBLE_MS + FADE_OUT_MS + RESTART_GAP_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(restartTimer);
    };
  }, [reducedMotion, cycle]);

  return (
    <aside
      aria-label="Giới thiệu CodeLearn"
      className="w-full flex items-center justify-center px-6 sm:px-10 lg:px-12 pt-6 pb-2 lg:py-12 text-[#F8FAFC]"
    >
      <div className="w-full max-w-[580px] xl:max-w-[620px] flex flex-col items-center text-center">
        {/* Section One: Existing CodeLearn logo and brand name horizontally */}
        <div className="inline-flex items-center justify-center gap-4">
          <span className="inline-flex shrink-0 auth-logo-motion">
            <OwlLogoMark className="h-12 w-12 sm:h-14 sm:w-14 rounded-[14px]" />
          </span>
          <span
            className="text-[30px] sm:text-[36px] lg:text-[40px] font-bold tracking-tight leading-none select-none drop-shadow-[0_2px_12px_rgba(11,16,32,0.55)] auth-brand-reveal"
            style={revealStyle(190)}
          >
            <span className="text-[#F8FAFC]">Code</span>
            <span className="auth-brand-name-shimmer">Learn</span>
          </span>
        </div>

        {/* Section Two: Pre-laid-out words reveal smoothly via GPU CSS keyframes with zero horizontal jitter */}
        <div
          key={cycle}
          className={`mt-6 sm:mt-8 w-full space-y-4 sm:space-y-5 transition-opacity duration-[1100ms] ease-in-out ${
            fadingOut ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <h2
            aria-label={HEADING_TEXT}
            className="text-[26px] sm:text-[34px] lg:text-[42px] xl:text-[46px] font-bold tracking-[-0.025em] leading-[1.22] text-[#F8FAFC] drop-shadow-[0_2px_14px_rgba(11,16,32,0.55)]"
          >
            {HEADING_WORDS.map((word, index) => (
              <span key={`${cycle}-h-${index}`}>
                <span
                  aria-hidden="true"
                  className={reducedMotion ? '' : 'auth-word-reveal'}
                  style={
                    reducedMotion
                      ? undefined
                      : wordStyle(HEADING_START_MS + index * HEADING_WORD_STEP_MS)
                  }
                >
                  {word}
                </span>
                {index < HEADING_WORDS.length - 1 ? ' ' : ''}
              </span>
            ))}
          </h2>

          <p
            aria-label={DESCRIPTION_TEXT}
            className="text-[15px] sm:text-[17px] lg:text-[18.5px] leading-[1.7] text-[#E2E8F0]/90 max-w-[540px] mx-auto drop-shadow-[0_1px_8px_rgba(11,16,32,0.5)]"
          >
            {DESCRIPTION_WORDS.map((word, index) => (
              <span key={`${cycle}-d-${index}`}>
                <span
                  aria-hidden="true"
                  className={reducedMotion ? '' : 'auth-word-reveal'}
                  style={
                    reducedMotion
                      ? undefined
                      : wordStyle(DESC_START_MS + index * DESC_WORD_STEP_MS)
                  }
                >
                  {word}
                </span>
                {index < DESCRIPTION_WORDS.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
        </div>
      </div>
    </aside>
  );
}
