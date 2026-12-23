// Looks across saved records. Everything here is a count or an average of what
// the person entered; there are no scores, diagnoses or norms.
import { similarity } from './text.js';
import { TRAPS } from './traps.js';
import { domain } from './thought.js';

const DAY = 864e5;
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

// Testing the same thought again and again can turn into checking. After three
// close repeats in a week the engine says so and points elsewhere.
export function looping(thought, records, now = Date.now()) {
  const near = records.filter((r) => r.done && now - r.done < 7 * DAY && similarity(r.thought, thought) >= .5);
  return near.length >= 2 ? { count: near.length, last: near.sort((a, b) => b.done - a.done)[0] } : null;
}
// Same idea met before: offer the balanced thought that worked.
export function seenBefore(thought, records) {
  return records.filter((r) => r.done && r.balanced && similarity(r.thought, thought) >= .45)
    .sort((a, b) => (b.beliefBalanced || 0) - (a.beliefBalanced || 0))[0] || null;
}

const AREA = { work: 'work', study: 'studying', partner: 'your relationship', friends: 'friends', family: 'family', health: 'health', money: 'money' };

export function insights(records) {
  const done = records.filter((r) => r.done);
  const checks = done.filter((r) => r.plan?.result);
  const out = { n: done.length, enough: done.length >= 3, traps: [], notes: [] };
  if (!done.length) return out;
  const count = {};
  for (const r of done) for (const t of r.traps || []) count[t] = (count[t] || 0) + 1;
  out.traps = Object.entries(count).map(([id, n]) => ({ id, name: TRAPS[id]?.name || id, n })).sort((a, b) => b.n - a.n);
  const withAfter = done.filter((r) => r.beliefAfter != null);
  out.beliefBefore = Math.round(mean(withAfter.map((r) => r.beliefBefore)));
  out.beliefAfter = Math.round(mean(withAfter.map((r) => r.beliefAfter)));
  out.predictions = { checked: checks.length, happened: checks.filter((r) => r.plan.result === 'yes').length, partly: checks.filter((r) => r.plan.result === 'partly').length, not: checks.filter((r) => r.plan.result === 'no').length };
  if (!out.enough) return out;

  if (out.traps[0]?.n >= 2) out.notes.push(`${out.traps[0].name} shows up in ${out.traps[0].n} of your ${done.length} records. ${TRAPS[out.traps[0].id].ask}`);
  const areas = {};
  for (const r of done) { const d = domain(r.situation || '', r.thought || ''); if (d) areas[d] = (areas[d] || 0) + 1; }
  const a = Object.entries(areas).sort((x, y) => y[1] - x[1])[0];
  if (a && a[1] >= 3) out.notes.push(`${a[1]} of ${done.length} records are about ${AREA[a[0]]}. That may be worth a conversation, not only a worksheet.`);
  if (checks.length >= 3) out.notes.push(`You checked ${checks.length} predictions. ${out.predictions.happened} came true as you wrote them.`);
  const tough = done.slice().sort((x, y) => y.done - x.done).slice(0, 5).filter((r) => (r.emotions || []).some((e) => (e.after ?? e.before) >= 80));
  out.reachOut = tough.length >= 3;
  if (out.reachOut) out.notes.push('Feelings have stayed very strong in most of your recent records. That is a good reason to talk to a doctor or therapist, and you could bring these with you.');
  return out;
}

export const due = (records, now = Date.now()) => records.filter((r) => r.plan && r.plan.when && !r.plan.result && r.plan.prediction && new Date(r.plan.when + 'T00:00').getTime() <= now);
