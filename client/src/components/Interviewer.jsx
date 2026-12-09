/** The on-screen interviewer. `mood` is idle, speaking, listening or thinking. */
export default function Interviewer({ mood }) {
  const labels = { idle: 'Waiting for your answer', speaking: 'Asking the question', listening: 'Listening to you', thinking: 'Reviewing your answer' };
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className={`avatar avatar-${mood}`}>
        <svg viewBox="0 0 100 100" aria-hidden className="relative size-full">
          <circle cx="50" cy="50" r="46" fill="var(--brand)" />
          <g fill="var(--on-brand)">
            <ellipse className="eye" cx="35" cy="42" rx="5" ry="7" />
            <ellipse className="eye" cx="65" cy="42" rx="5" ry="7" />
            <rect className="mouth" x="36" y="63" width="28" height="6" rx="3" />
          </g>
        </svg>
      </div>
      <p aria-live="polite" className="text-sm font-semibold text-muted">
        {labels[mood]}
        {mood === 'thinking' && <span className="dots" aria-hidden><i>.</i><i>.</i><i>.</i></span>}
      </p>
    </div>
  );
}
