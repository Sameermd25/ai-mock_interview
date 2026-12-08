import { ArrowUpRight, Check } from 'lucide-react';
import { ScoreRing } from './ui';

const Points = ({ title, items, Icon, color }) =>
  items?.length ? (
    <div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm">
            <Icon size={16} className={`mt-0.5 shrink-0 ${color}`} /> {item}
          </li>
        ))}
      </ul>
    </div>
  ) : null;

export default function Feedback({ feedback }) {
  return (
    <div className="rise space-y-5">
      <div className="flex items-center gap-4">
        <ScoreRing value={feedback.score} size={72} />
        <p>{feedback.summary}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Points title="What worked" items={feedback.strengths} Icon={Check} color="text-good" />
        <Points title="What to improve" items={feedback.improvements} Icon={ArrowUpRight} color="text-brand" />
      </div>
      <details className="rounded-xl bg-bg p-4">
        <summary className="cursor-pointer font-semibold">Show a sample answer</summary>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{feedback.sampleAnswer}</p>
      </details>
    </div>
  );
}
