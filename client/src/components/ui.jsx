import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';

export const Spinner = ({ label = 'Loading' }) => (
  <div role="status" className="flex items-center justify-center gap-3 py-10 text-muted">
    <LoaderCircle className="animate-spin" /> {label}
  </div>
);

export const Skeleton = ({ rows = 3 }) => (
  <div role="status" aria-label="Loading" className="space-y-3">
    {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-24" />)}
  </div>
);

export const ErrorNote = ({ children }) =>
  children ? (
    <p role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm font-medium text-bad">
      {children}
    </p>
  ) : null;

export const scoreColor = (percent) =>
  percent >= 70 ? 'var(--good)' : percent >= 40 ? 'var(--accent)' : 'var(--bad)';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from 0 up to `target` over about a second. */
function useCountUp(target) {
  const [value, setValue] = useState(() => (reducedMotion() ? target : 0));
  useEffect(() => {
    if (reducedMotion()) return setValue(target);
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / 900);
      setValue(target * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

export function ScoreRing({ value, max = 10, size = 88 }) {
  const shown = useCountUp(value);
  const percent = (shown / max) * 100;
  return (
    <div
      role="img"
      aria-label={`Score ${value} out of ${max}`}
      className="grid shrink-0 place-items-center rounded-full"
      style={{ width: size, height: size, background: `conic-gradient(${scoreColor((value / max) * 100)} ${percent}%, var(--line) 0)` }}
    >
      <div className="grid place-items-center rounded-full bg-surface" style={{ width: size - 16, height: size - 16 }}>
        <span className="font-display font-bold" style={{ fontSize: size / 3.4 }}>{Math.round(shown)}</span>
      </div>
    </div>
  );
}

const COLORS = ['var(--accent)', 'var(--brand)', 'var(--good)', 'var(--bad)'];

export function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 70 }, (_, i) => ({
      left: `${Math.random() * 100}%`,
      background: COLORS[i % COLORS.length],
      animationDelay: `${Math.random() * 0.6}s`,
      animationDuration: `${2 + Math.random() * 1.5}s`,
    })),
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden print:hidden">
      {pieces.map((style, i) => <span key={i} className="confetti" style={style} />)}
    </div>
  );
}
