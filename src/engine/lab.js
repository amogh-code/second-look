// The rules behind the six experiments. The same engine that reads a person's
// own thoughts marks these, so what someone learns here is what they get there.
import { fold, tidy } from './text.js';
import { detectTraps } from './traps.js';
import { classify, theme, EMOTIONS, familyFits } from './thought.js';
import { scan } from './safety.js';

// 1. Which feelings does a thought tend to bring?
export function feelingsFor(thought, among = Object.keys(EMOTIONS)) {
  const c = familyFits(thought);
  return among.filter((n) => EMOTIONS[n] && c(EMOTIONS[n]));
}

// 3. Charge: how hard the wording pushes, 0 to 100.
export function charge(text) {
  const t = detectTraps(text);
  return Math.round(100 * (1 - t.reduce((a, x) => a * (1 - x.score * .75), 1)));
}

const words = (s) => fold(s).replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(/\s+/).filter(Boolean);
// Fewest words added, removed or swapped to get from one sentence to another.
export function wordsChanged(a, b) {
  const A = words(a), B = words(b);
  let row = B.map((_, j) => j + 1); row.unshift(0);
  for (let i = 1; i <= A.length; i++) {
    let diag = row[0]; row[0] = i;
    for (let j = 1; j <= B.length; j++) {
      const up = row[j];
      row[j] = A[i - 1] === B[j - 1] ? diag : 1 + Math.min(diag, up, row[j - 1]);
      diag = up;
    }
  }
  return row[B.length];
}

const ROSY = /\b(everything (is|will be|'s) (fine|perfect|great|ok|okay)|perfect|amazing|the best|definitely|nothing (is|will go) wrong|everyone (loves|likes)|always (succeed|win)|brilliant)\b/;
// Solved means: no trap left, still about the same thing, and not swapped for a cheerful slogan.
export function defused(text, level) {
  const t = tidy(text);
  const s = scan(t);
  if (s.level === 'ask' || s.level === 'danger') return { state: 'safety', kind: s.kind };
  const traps = detectTraps(t);
  if (words(t).length < 3) return { state: 'short', note: 'Keep it a whole sentence.' };
  if (!level.about.test(fold(t))) return { state: 'drifted', traps, note: `Now it’s about something else. Keep it about ${level.keep}.` };
  if (ROSY.test(fold(t))) return { state: 'rosy', traps, note: 'That has swung to the other extreme, which is just as hard to believe. Aim for something plain.' };
  if (/\?\s*$/.test(t) || /^what if\b/.test(fold(t))) return { state: 'question', traps, note: 'A question keeps the worry open. Say what you actually know.' };
  if (traps.length) return { state: 'charged', traps };
  return { state: 'solved', traps };
}

// Free sandbox: everything the engine can say about one sentence.
export function xray(text) {
  const t = tidy(text);
  const s = scan(t);
  if (s.level === 'ask' || s.level === 'danger') return { state: 'safety', kind: s.kind };
  const c = classify(t);
  return { state: 'ok', form: c.form, rewrite: c.rewrite, note: c.note, title: c.title, traps: c.traps, theme: theme(t), feelings: feelingsFor(t), charge: charge(t), soft: s.level === 'soft' ? s.kind : null };
}

// 6. A deliberately simple model of a worry. The starting belief counts like
// five imagined tries, 90% of them bad. Every real try is one more vote.
// Avoiding adds no votes, so nothing changes.
export const START = 90;
const IMAGINED = 5;
export function believe(results) {
  const bad = results.filter((r) => r === 'bad').length, n = results.filter((r) => r === 'bad' || r === 'fine').length;
  return Math.round(100 * (IMAGINED * (START / 100) + bad) / (IMAGINED + n));
}
// Ten days, of which two would go badly. Shuffled so nobody can learn the order.
export function deck(rand = Math.random) {
  const d = ['bad', 'bad', ...Array(8).fill('fine')];
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
