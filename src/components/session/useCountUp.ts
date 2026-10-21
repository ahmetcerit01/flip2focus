import { useEffect, useState } from 'react';

/**
 * Eases an integer from 0 to `target` (easeOutCubic) after `delayMs`.
 * Frame-driven on the JS thread; fine for a single short-lived number.
 */
export function useCountUp(target: number, { durationMs = 1100, delayMs = 400 } = {}): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (target <= 0) return;
    let raf = 0;
    let start = 0;
    const timer = setTimeout(() => {
      const step = (now: number) => {
        if (!start) start = now;
        const t = Math.min(1, (now - start) / durationMs);
        setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delayMs);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [target, durationMs, delayMs]);

  // A non-positive target reads as 0 immediately, without a state update inside the effect.
  return target <= 0 ? 0 : value;
}
