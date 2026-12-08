import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ScoreRing } from '../components/ui';

export default function Landing() {
  const { user } = useAuth();
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <section className="grid items-center gap-12 py-8 lg:grid-cols-2 lg:py-16">
      <div>
        <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl">Say it here before you say it there.</h1>
        <p className="mt-5 max-w-md text-lg text-muted">
          Practise interviews for the job you want. An AI interviewer asks the questions, scores each answer and shows
          you how to make it stronger.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/register" className="btn-primary">Create free account</Link>
          <Link to="/login" className="btn-ghost">Sign in</Link>
        </div>
      </div>

      <figure className="rise space-y-3">
        <figcaption className="text-sm text-muted">Example exchange</figcaption>
        <p className="max-w-[85%] rounded-3xl rounded-bl-md bg-brand p-5 font-display text-xl text-on-brand">
          How would you speed up a slow MongoDB query?
        </p>
        <p className="ml-auto max-w-[85%] rounded-3xl rounded-br-md border border-line bg-surface p-5">
          I would run explain() to check whether it scans the whole collection, then add an index that matches the filter
          and sort.
        </p>
        <div className="flex items-center gap-4 rounded-3xl border-2 border-accent bg-surface p-5">
          <ScoreRing value={8} />
          <p className="text-sm">
            Clear method, and you measured before changing anything. Next, mention returning only the fields you need.
          </p>
        </div>
      </figure>
    </section>
  );
}
