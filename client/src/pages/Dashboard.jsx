import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ErrorNote, Spinner, scoreColor } from '../components/ui';

const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Dashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/interviews').then((d) => setItems(d.interviews)).catch((e) => setError(e.message));
  }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this interview? This cannot be undone.')) return;
    try {
      await api(`/interviews/${id}`, { method: 'DELETE' });
      setItems((list) => list.filter((i) => i._id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  const done = (items || []).filter((i) => i.status === 'completed');
  const stats = [
    ['Interviews finished', done.length],
    ['Average score', done.length ? Math.round(done.reduce((s, i) => s + i.score, 0) / done.length) : '–'],
    ['Best score', done.length ? Math.max(...done.map((i) => i.score)) : '–'],
  ];
  const trend = done.slice(0, 12).reverse();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Hello, {user.name.split(' ')[0]}</h1>
        <Link to="/new" className="btn-primary"><Plus size={18} /> New interview</Link>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {!items && !error && <Spinner />}

      {items?.length === 0 && (
        <div className="card text-center">
          <h2 className="text-xl font-bold">No interviews yet</h2>
          <p className="mt-2 text-muted">Pick a role and answer your first question. Three questions take about ten minutes.</p>
          <Link to="/new" className="btn-primary mt-5">Start your first interview</Link>
        </div>
      )}

      {items?.length > 0 && (
        <>
          <section className="card grid gap-6 md:grid-cols-[1fr_1.2fr]">
            <dl className="space-y-3">
              {stats.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between border-b border-line pb-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-display text-2xl font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <h2 className="mb-3 font-semibold">Your recent scores (out of 100)</h2>
              {trend.length ? (
                <div className="flex h-32 items-end gap-2">
                  {trend.map((i) => (
                    <Link key={i._id} to={`/interview/${i._id}`} title={`${i.role}: ${i.score}`}
                      className="flex h-full max-w-12 flex-1 flex-col items-center justify-end gap-1 text-xs">
                      <span>{i.score}</span>
                      <span className="w-full rounded-t-md" style={{ height: `${Math.max(i.score, 3) * 0.8}%`, background: scoreColor(i.score) }} />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">Finish an interview to see your progress here.</p>
              )}
            </div>
          </section>

          <ul className="space-y-3">
            {items.map((i) => (
              <li key={i._id} className="card flex items-center gap-3 !p-4">
                <Link to={`/interview/${i._id}`} className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-bold">{i.role}</p>
                  <p className="text-sm text-muted">{i.level}, {i.type}, {date(i.createdAt)}</p>
                </Link>
                <Link to={`/interview/${i._id}`} className="shrink-0 rounded-full border border-line px-3 py-1 text-sm font-semibold">
                  {i.status === 'completed' ? `${i.score}/100` : `Resume ${i.answered}/${i.total}`}
                </Link>
                <button onClick={() => remove(i._id)} className="p-2 text-muted hover:text-bad" aria-label={`Delete ${i.role} interview`}>
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
