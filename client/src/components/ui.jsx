import { LoaderCircle } from 'lucide-react';

export const Spinner = ({ label = 'Loading' }) => (
  <div role="status" className="flex items-center justify-center gap-3 py-10 text-muted">
    <LoaderCircle className="animate-spin" /> {label}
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

export function ScoreRing({ value, max = 10, size = 88 }) {
  const percent = (value / max) * 100;
  return (
    <div
      role="img"
      aria-label={`Score ${value} out of ${max}`}
      className="grid shrink-0 place-items-center rounded-full"
      style={{ width: size, height: size, background: `conic-gradient(${scoreColor(percent)} ${percent}%, var(--line) 0)` }}
    >
      <div className="grid place-items-center rounded-full bg-surface" style={{ width: size - 16, height: size - 16 }}>
        <span className="font-display font-bold" style={{ fontSize: size / 3.4 }}>{value}</span>
      </div>
    </div>
  );
}
