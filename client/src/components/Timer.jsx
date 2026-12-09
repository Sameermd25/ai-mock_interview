import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

/** Countdown for one question. The deadline survives page reloads in the same tab. */
export default function Timer({ id, seconds, onExpire }) {
  const [deadline] = useState(() => {
    const key = `deadline:${id}`;
    const saved = Number(sessionStorage.getItem(key));
    if (saved) return saved;
    const next = Date.now() + seconds * 1000;
    sessionStorage.setItem(key, String(next));
    return next;
  });
  const remaining = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const [left, setLeft] = useState(remaining);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useEffect(() => {
    const tick = () => {
      const now = remaining();
      setLeft(now);
      if (now === 0) {
        clearInterval(timer);
        expire.current();
      }
    };
    const timer = setInterval(tick, 250);
    tick();
    return () => clearInterval(timer);
  }, [deadline]);

  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <div className="space-y-1">
      <p role="timer" className={`flex items-center gap-1.5 font-display font-bold ${left <= 15 ? 'text-bad' : ''}`}>
        <Clock size={18} /> {left ? clock : "Time's up"}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${left <= 15 ? 'bg-bad' : 'bg-accent'}`} style={{ width: `${(left / seconds) * 100}%` }} />
      </div>
    </div>
  );
}
