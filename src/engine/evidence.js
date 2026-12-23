// Sorts what someone writes as evidence into kinds, and gives each a starting
// weight. The person can change any weight; the engine only proposes.
import { fold, tidy, similarity } from './text.js';
import { BAD_LABEL, BAD_TRAIT } from './traps.js';

export const KINDS = {
  observed: { name: 'Something that happened', weight: 3, tip: '' },
  reported: { name: 'Something someone said or did', weight: 3, tip: '' },
  general: { name: 'A general point', weight: 2, tip: 'A specific time or example would make it stronger.' },
  judgement: { name: 'A judgement', weight: 1, tip: 'This is an opinion about you or someone else. What happened that led to it?' },
  guess: { name: 'A guess about someone’s mind', weight: 1, tip: 'What did they say or do? That part is evidence.' },
  prediction: { name: 'A prediction', weight: 1, tip: 'This hasn’t happened yet, so it can’t count as proof either way.' },
  feeling: { name: 'A feeling', weight: 1, tip: 'The feeling is real, but it shows how much this hurts, not whether it is true.' },
};
export const WEIGHTS = { 1: 'Light', 2: 'Medium', 3: 'Heavy' };

const RE = {
  feeling: /\b(i (just |really |always |still )?(feel|felt|sense)|it (just )?feels|i just know|my gut|deep down)\b/,
  reported: /\b(said|told|says|wrote|texted|emailed|messaged|replied|asked me|thanked|praised|complimented|invited|reviewed|feedback|promoted|offered|called me|gave me)\b/,
  guess: /\b(they|he|she|everyone|people|nobody|my \w+) (must |probably |just |all |really |obviously |clearly |secretly )*(think|thinks|hate|hates|believe|believes|judge|judges|wants?|resents?|pit(y|ies)|(is|are|was|were) (annoyed|angry|bored|disappointed|judging|embarrassed)|doesn't (like|care|want)|don't (like|care|want))\b/,
  prediction: /\b(will|'ll|won't|going to|gonna|might|could happen)\b/,
  time: /\b(yesterday|today|last (night|week|month|year|time|summer|winter|spring|term)|this (morning|week|month|year)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|june|july|august|september|october|november|december|ago|in (19|20)\d\d|once|twice|\d+|when i|one time)\b/,
  past: /\b(i|we|he|she|they|my \w+|it) (\w+ly )?(did|didn't|was|were|wasn't|got|went|made|finished|passed|failed|helped|came|left|forgot|missed|won|lost|sent|gave|took|kept|had|saw|heard|met|ran|wrote|spoke|asked|answered|stayed|called|cooked|built|fixed|\w{2,}ed)\b/,
};

export function grade(text) {
  const t = fold(text);
  let kind;
  if (RE.feeling.test(t) && !RE.reported.test(t)) kind = 'feeling';
  else if (RE.guess.test(t) && !/\b(said|told|wrote|texted|emailed)\b/.test(t)) kind = 'guess';
  else if (RE.reported.test(t)) kind = 'reported';
  else if (RE.past.test(t) && !new RegExp(`\\b(i am|i'm|i was) (a |such a |so )?(${BAD_LABEL}|${BAD_TRAIT})\\b`).test(t)) kind = 'observed';
  else if (RE.prediction.test(t)) kind = 'prediction';
  else if (new RegExp(`\\b(i am|i'm|he is|she is|he's|she's|they're|they are|i was)\\b.*\\b(${BAD_LABEL}|${BAD_TRAIT})\\b`).test(t)) kind = 'judgement';
  else kind = RE.time.test(t) ? 'observed' : 'general';
  let weight = KINDS[kind].weight;
  let tip = KINDS[kind].tip;
  const sweeping = /\b(always|never|everyone|nobody|no one|everything|nothing)\b/.test(t);
  if (sweeping && weight > 1) { weight -= 1; tip ||= 'It covers a lot of ground. One specific example would weigh more.'; }
  return { kind, weight, tip, name: KINDS[kind].name };
}

export function repeats(text, list) {
  return list.find((e) => similarity(e.text, text) > .6) || null;
}
export const restates = (text, thought) => similarity(text, thought) > .6;

// A tally of what was written down. It is not a probability.
export function weigh(evidence) {
  const sum = (s) => evidence.filter((e) => e.side === s).reduce((a, e) => a + e.weight, 0);
  const f = sum('for'), a = sum('against'), n = evidence.length;
  const tilt = f + a ? (a - f) / (f + a) : 0;
  let id;
  if (n < 2 || !evidence.some((e) => e.side === 'for') && a < 4) id = 'thin';
  else if (tilt > .45) id = 'against';
  else if (tilt > .12) id = 'leans-against';
  else if (tilt >= -.12) id = 'mixed';
  else if (tilt >= -.45) id = 'leans-for';
  else id = 'supported';
  return { for: f, against: a, tilt, id, ...VERDICTS[id] };
}
const VERDICTS = {
  thin: { title: 'Not enough yet to weigh', body: 'Add at least one fact on each side.' },
  against: { title: 'Most of what you wrote doesn’t fit the thought', body: 'That doesn’t make the feeling wrong. It means the thought is probably saying more than the facts do.' },
  'leans-against': { title: 'What you wrote leans away from the thought', body: 'There is something real in it, and there is more that doesn’t fit.' },
  mixed: { title: 'What you wrote is evenly split', body: 'A fair thought will have to hold both sides.' },
  'leans-for': { title: 'What you wrote leans towards the thought', body: 'It may be partly true. The useful question becomes what it means and what you can do.' },
  supported: { title: 'What you wrote mostly supports the thought', body: 'Some painful thoughts are accurate. If this is one of them, you don’t need to talk yourself out of it. You need support and a next step.' },
};

export const isSupported = (id) => id === 'supported' || id === 'leans-for';
export { tidy };
