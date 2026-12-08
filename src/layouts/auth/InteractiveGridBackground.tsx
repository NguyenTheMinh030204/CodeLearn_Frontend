import { useEffect, useRef } from 'react';

const CELL_SIZE = 40;
const FADE_DURATION_MS = 550;

export function InteractiveGridBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const activeCells = new Map<string, number>();
    let rafId: number | null = null;
    let lastKey = '';

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isDark = document.documentElement.classList.contains('dark');
      const now = performance.now();

      ctx.clearRect(0, 0, w, h);

      // Base hairline square grid
      ctx.strokeStyle = isDark ? 'rgba(168, 85, 247, 0.09)' : 'rgba(109, 40, 217, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += CELL_SIZE) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += CELL_SIZE) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      // Highlighted cells under & trailing cursor
      let hasActive = false;
      for (const [key, startTime] of activeCells.entries()) {
        const elapsed = now - startTime;
        if (elapsed >= FADE_DURATION_MS) {
          activeCells.delete(key);
          continue;
        }
        hasActive = true;
        const alpha = 1 - elapsed / FADE_DURATION_MS;
        const [colStr, rowStr] = key.split(',');
        const x = Number(colStr) * CELL_SIZE;
        const y = Number(rowStr) * CELL_SIZE;

        ctx.fillStyle = isDark
          ? `rgba(168, 85, 247, ${(0.24 * alpha).toFixed(3)})`
          : `rgba(109, 40, 217, ${(0.15 * alpha).toFixed(3)})`;
        ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);

        ctx.strokeStyle = isDark
          ? `rgba(192, 132, 252, ${(0.45 * alpha).toFixed(3)})`
          : `rgba(124, 58, 237, ${(0.32 * alpha).toFixed(3)})`;
        ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
      }

      if (hasActive) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = null;
      }
    };

    const scheduleDraw = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (prefersReducedMotion) return;
      const col = Math.floor(e.clientX / CELL_SIZE);
      const row = Math.floor(e.clientY / CELL_SIZE);
      const key = `${col},${row}`;
      const now = performance.now();
      activeCells.set(key, now);
      if (key !== lastKey) {
        lastKey = key;
      }
      scheduleDraw();
    };

    const observer = new MutationObserver(() => {
      draw();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
