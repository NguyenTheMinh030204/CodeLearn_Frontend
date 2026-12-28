import { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface CelebrationBurstProps {
  active: boolean;
  onComplete?: () => void;
}

const PARTICLES = [
  { dx: '-120px', dy: '-90px', rot: '220deg', color: '#6D28D9', delay: '0ms' },
  { dx: '-85px', dy: '-125px', rot: '160deg', color: '#22C55E', delay: '20ms' },
  { dx: '-45px', dy: '-140px', rot: '310deg', color: '#F59E0B', delay: '40ms' },
  { dx: '0px', dy: '-145px', rot: '190deg', color: '#38BDF8', delay: '10ms' },
  { dx: '45px', dy: '-140px', rot: '260deg', color: '#6D28D9', delay: '30ms' },
  { dx: '85px', dy: '-125px', rot: '140deg', color: '#22C55E', delay: '50ms' },
  { dx: '120px', dy: '-90px', rot: '290deg', color: '#F59E0B', delay: '25ms' },
  { dx: '-140px', dy: '-30px', rot: '180deg', color: '#38BDF8', delay: '35ms' },
  { dx: '140px', dy: '-30px', rot: '240deg', color: '#A855F7', delay: '15ms' },
  { dx: '-100px', dy: '-50px', rot: '340deg', color: '#4ADE80', delay: '45ms' },
  { dx: '100px', dy: '-50px', rot: '120deg', color: '#FBBF24', delay: '55ms' },
  { dx: '-25px', dy: '-105px', rot: '200deg', color: '#A855F7', delay: '60ms' },
  { dx: '25px', dy: '-105px', rot: '280deg', color: '#38BDF8', delay: '40ms' },
  { dx: '-65px', dy: '-80px', rot: '150deg', color: '#F59E0B', delay: '20ms' },
  { dx: '65px', dy: '-80px', rot: '270deg', color: '#22C55E', delay: '35ms' },
];

export function CelebrationBurst({ active, onComplete }: CelebrationBurstProps) {
  useEffect(() => {
    if (!active) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(
      () => onComplete?.(),
      prefersReduced ? 100 : 1200
    );
    return () => window.clearTimeout(timer);
  }, [active, onComplete]);

  if (!active || typeof document === 'undefined') return null;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center overflow-hidden"
    >
      <div className="relative">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="animate-confetti-particle absolute left-0 top-0 h-2.5 w-2 rounded-[2px]"
            style={
              {
                backgroundColor: p.color,
                '--confetti-dx': p.dx,
                '--confetti-dy': p.dy,
                '--confetti-rot': p.rot,
                animationDelay: p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>,
    document.body
  );
}
