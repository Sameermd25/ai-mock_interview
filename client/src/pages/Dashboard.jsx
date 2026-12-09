import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ErrorNote, Skeleton } from '../components/ui';
import Insights from '../components/Insights';
import { useToast } from '../context/ToastContext';

const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Dashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    api('/interviews').then((d) => setItems(d.interviews)).catch((e) => setError(e.message));
  }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this interview? This cannot be undone.')) return;
    try {
      await api(`/interviews/${id}`, { method: 'DELETE' });
      setItems((list) => list.filter((i) => i._id !== id));
      toast('Interview deleted');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Hello, {user.name.split(' ')[0]}</h1>
        <Link to="/new" className="btn-primary"><Plus size={18} /> New interview</Link>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {!items && !error && <Skeleton />}

      {items?.length === 0 && (
        <div className="card text-center">
          <h2 className="text-xl font-bold">No interviews yet</h2>
          <p className="mt-2 text-muted">Pick a role and answer your first question. Three questions take about ten minutes.</p>
          <Link to="/new" className="btn-primary mt-5">Start your first interview</Link>
        </div>
      )}

      {items?.length > 0 && (
        <>
          <Insights interviews={items} />

          <h2 className="text-xl font-bold">Your interviews</h2>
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
