import { Link, useNavigate } from 'react-router-dom';
import { Flame } from 'lucide-react';
import { byTopic, lastSevenDays, streak } from '../lib/stats';
import { scoreColor } from './ui';

function Trend({ points }) {
  const navigate = useNavigate();
  const x = (i) => (points.length === 1 ? 300 : 40 + (i * 540) / (points.length - 1));
  const y = (score) => 170 - score * 1.5;
  const line = points.map((p, i) => `${x(i)},${y(p.score)}`).join(' ');
  return (
    <svg viewBox="0 0 600 190" className="w-full text-xs">
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line x1="32" x2="590" y1={y(v)} y2={y(v)} stroke="var(--line)" />
          <text x="0" y={y(v) + 4} fill="var(--muted)">{v}</text>
        </g>
      ))}
      <polyline points={line} fill="none" stroke="var(--brand)" strokeWidth="3" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={p._id} cx={x(i)} cy={y(p.score)} r="6" fill="var(--surface)" stroke="var(--brand)" strokeWidth="3"
          className="cursor-pointer" onClick={() => navigate(`/interview/${p._id}`)}>
          <title>{`${p.role}: ${p.score}/100`}</title>
        </circle>
      ))}
    </svg>
  );
}

export default function Insights({ interviews }) {
  const done = interviews.filter((i) => i.status === 'completed');
  const results = interviews.flatMap((i) => i.results || []);
  const dates = results.map((r) => r.at);
  const days = streak(dates);
  const topics = byTopic(results);
  const average = done.length ? Math.round(done.reduce((s, i) => s + i.score, 0) / done.length) : '–';
  const best = done.length ? Math.max(...done.map((i) => i.score)) : '–';
  const stats = [['Interviews finished', done.length], ['Questions answered', results.length], ['Average score', average], ['Best score', best]];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-display text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="card">
          <h2 className="mb-3 font-bold">Score trend (last 12 finished)</h2>
          {done.length ? <Trend points={done.slice(0, 12).reverse()} /> : <p className="text-sm text-muted">Finish an interview to see your trend.</p>}
        </section>
        <section className="card flex flex-col justify-between gap-4 !border-accent">
          <div>
            <h2 className="font-bold">Practice streak</h2>
            <p className="mt-2 flex items-center gap-2 font-display text-4xl font-bold">
              <Flame className="text-accent" size={36} fill={days ? 'var(--accent)' : 'none'} />
              {days} {days === 1 ? 'day' : 'days'}
            </p>
          </div>
          <ol className="flex justify-between">
            {lastSevenDays(dates).map((d) => (
              <li key={d.key} className="flex flex-col items-center gap-1 text-xs text-muted" title={`${d.key}: ${d.active ? 'practised' : 'no practice'}`}>
                <span className={`size-7 rounded-full ${d.active ? 'bg-accent' : 'bg-line'}`} />
                {d.label}
              </li>
            ))}
          </ol>
        </section>
      </div>

      {topics.length > 0 && (
        <section className="card">
          <h2 className="mb-4 font-bold">Skills by topic (average out of 10)</h2>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {topics.map((t) => (
              <li key={t.name}>
                <div className="mb-1 flex justify-between gap-3 text-sm">
                  <span className="truncate font-semibold">{t.name}</span>
                  <span className="shrink-0 text-muted">{t.average} from {t.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-line">
                  <div className="bar h-full rounded-full" style={{ width: `${t.average * 10}%`, background: scoreColor(t.average * 10) }} />
                </div>
              </li>
            ))}
          </ul>
          <Link to="/new" className="mt-4 inline-block text-sm font-semibold text-brand underline">Practise again</Link>
        </section>
      )}
    </div>
  );
}
