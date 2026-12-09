const dayKey = (date) => new Date(date).toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

/** Consecutive days with at least one answer, ending today or yesterday. */
export function streak(dates, now = new Date()) {
  const days = new Set(dates.map(dayKey));
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (days.has(dayKey(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export function lastSevenDays(dates, now = new Date()) {
  const days = new Set(dates.map(dayKey));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    return { key: dayKey(d), label: d.toLocaleDateString('en-IN', { weekday: 'narrow' }), active: days.has(dayKey(d)) };
  });
}

/** Average score out of 10 per topic, most practised first. */
export function byTopic(results, limit = 6) {
  const topics = new Map();
  for (const { topic, score } of results) {
    const name = (topic || 'General').trim();
    const entry = topics.get(name.toLowerCase()) || { name, total: 0, count: 0 };
    entry.total += score;
    entry.count += 1;
    topics.set(name.toLowerCase(), entry);
  }
  return [...topics.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((t) => ({ name: t.name, count: t.count, average: Math.round((t.total / t.count) * 10) / 10 }));
}
