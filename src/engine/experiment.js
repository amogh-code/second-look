// Next steps. If the thought makes a claim about the world, the best test is
// in the world: write down the prediction, do the thing, compare.
import { stripEnd } from './text.js';
import { person } from './thought.js';
import { isSupported } from './evidence.js';

const who = (r) => { const p = person(r.thought); return p && !/^(they|he|she)$/.test(p.label) ? p.label : 'one person involved'; };

const PLANS = {
  mindread: (r) => [
    { title: 'Ask', how: `Ask ${who(r)} one plain question, such as “How did you think that went?” Write down their actual words.`, predict: 'What do you expect them to say?' },
    { title: 'Collect what they do', how: `For three days, note what ${who(r)} actually says and does around you. Only things a camera would catch.`, predict: 'What do you expect to see?' },
  ],
  fortune: () => [
    { title: 'Put a date on it', how: 'Write the prediction as something that can be checked, carry on as planned, and come back on the day to compare.', predict: 'What exactly do you predict will happen?' },
    { title: 'Try the small version', how: 'Do a smaller, safer version of the thing you are predicting about, and see what happens.', predict: 'What do you expect to happen in the small version?' },
  ],
  catastrophe: () => [
    { title: 'Plan for it once', how: 'Write three lines: the worst case, what you would do first, and who you would call. Then leave the worry with the plan.', predict: 'How likely is the worst case, and what would it look like?' },
    { title: 'Put a date on it', how: 'Name the bad outcome in a way that can be checked, and come back on the day.', predict: 'What exactly do you predict will happen?' },
  ],
  general: () => [{ title: 'Count it', how: 'For one week, tally how often it happens and how often it doesn’t. Two columns are enough.', predict: 'How many times out of ten will it happen?' }],
  absolute: () => [{ title: 'Aim for 7 out of 10', how: 'Do one thing this week to a “good enough” level on purpose, and see what follows.', predict: 'What do you expect will happen if it is only good enough?' }],
  should: () => [{ title: 'Bend the rule once', how: 'Pick one low-stakes moment to break this rule on purpose, and notice what follows.', predict: 'What do you expect will happen if you break it?' }],
  label: () => [{ title: 'Look for exceptions', how: 'Each evening for a week, write one thing you did that doesn’t fit the label. Small ones count.', predict: 'How many days out of seven will you find one?' }],
  personal: (r) => [{ title: 'Check the shares', how: `List everyone and everything that played a part and give each a share out of 100. Then ask ${who(r)} how they see it.`, predict: 'What share do you expect to land on you?' }],
  filter: () => [{ title: 'Ask someone who was there', how: 'Ask someone else who was there what they remember about it. Don’t mention your worry first.', predict: 'What do you expect them to mention?' }],
  discount: () => [{ title: 'Take the compliment', how: 'Next time someone says something good, answer only “Thank you” and write it down.', predict: 'What do you expect will happen if you accept it?' }],
  compare: () => [{ title: 'Ask how it was for them', how: 'Ask someone you compare yourself with what has been hard about it. Listen for what you couldn’t see.', predict: 'What do you expect them to say?' }],
  emotional: () => [{ title: 'Check again when calm', how: 'Set a time tomorrow. Rate how true the thought feels then, before reading today’s record.', predict: 'How true do you expect it to feel tomorrow, from 0 to 100?' }],
};
const SOLVE = [
  { title: 'Make the problem smaller', how: 'Write the problem in one sentence. List three things you could do, even poor ones. Pick the one you could start in ten minutes.', predict: 'What do you expect will happen when you try it?', solve: true },
  { title: 'Bring someone in', how: 'Tell one person what is going on and ask for one specific thing: advice, company or practical help.', predict: 'How do you expect them to respond?', solve: true },
];
const KIND = { title: 'Do one kind, ordinary thing', how: 'A walk, a meal, a message to someone you like. Not as a reward, just because today was hard.', predict: '' };

export function suggest(rec, verdictId) {
  const out = [];
  if (isSupported(verdictId)) out.push(...SOLVE);
  for (const t of rec.traps || []) if (PLANS[t]) out.push(...PLANS[t](rec).slice(0, out.length ? 1 : 2));
  if (!out.length) out.push(...PLANS.fortune(rec));
  out.push(KIND);
  const seen = new Set();
  return out.filter((p) => !seen.has(p.title) && seen.add(p.title)).slice(0, 4).map((p, i) => ({ id: 'p' + i, ...p }));
}

export const defaultPrediction = (rec) => ((rec.traps || []).some((t) => t === 'fortune' || t === 'catastrophe') ? stripEnd(rec.thought) : '');
