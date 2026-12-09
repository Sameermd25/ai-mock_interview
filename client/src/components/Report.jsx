import { Link } from 'react-router-dom';
import Feedback from './Feedback';
import { Confetti, ScoreRing } from './ui';

export default function Report({ interview, celebrate }) {
  const { report, questions } = interview;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {celebrate && report.score >= 60 && <Confetti />}
      <section className="card rise flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <ScoreRing value={report.score} max={100} size={140} />
        <div>
          <h1 className="text-3xl font-bold">{report.verdict}</h1>
          <p className="mb-2 text-sm text-muted">{interview.role}, {interview.level}, {interview.type}</p>
          <p>{report.summary}</p>
        </div>
      </section>

      {report.nextSteps?.length > 0 && (
        <section className="card border-2 !border-accent">
          <h2 className="mb-3 text-xl font-bold">Practise next</h2>
          <ul className="list-disc space-y-1.5 pl-5">{report.nextSteps.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </section>
      )}

      <h2 className="text-xl font-bold">Question by question</h2>
      {questions.map((q, i) => (
        <details key={q._id} className="card">
          <summary className="cursor-pointer font-semibold">
            {i + 1}. {q.text} <span className="text-muted">({q.feedback ? `${q.feedback.score}/10` : 'skipped'})</span>
          </summary>
          {q.feedback && (
            <div className="mt-4 space-y-4">
              <p className="whitespace-pre-wrap border-l-4 border-line pl-4 text-muted">{q.answer}</p>
              <Feedback feedback={q.feedback} />
            </div>
          )}
        </details>
      ))}

      <div className="flex flex-wrap gap-3 print:hidden">
        <Link to="/new" className="btn-primary">New interview</Link>
        <Link to="/dashboard" className="btn-ghost">Back to dashboard</Link>
        <button className="btn-ghost" onClick={() => window.print()}>Print report</button>
      </div>
    </div>
  );
}
