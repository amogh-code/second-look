// Builds balanced thoughts out of the person's own words. Nothing is invented:
// each candidate is a frame filled with their thought and their evidence, and
// where the engine has nothing to put in, it leaves a [blank] to fill.
import { fold, tidy, upperFirst, lowerFirst, stripEnd, sentence, similarity, toFirstPerson } from './text.js';
import { detectTraps, TRAPS, BAD_LABEL, BAD_TRAIT } from './traps.js';
import { person } from './thought.js';
import { weigh, isSupported } from './evidence.js';

const ALL_BLANKS = /\[[^\]]*\]/g;
export const blanks = (s) => s.match(ALL_BLANKS) || [];
const top = (rec, side) => (rec.evidence || []).filter((e) => e.side === side).sort((a, b) => b.weight - a.weight);

const PAST = { say: 'said', do: 'done', go: 'gone', be: 'been', know: 'known', see: 'seen', get: 'got', make: 'made', take: 'taken' };

// "I should have called her" -> "I wish I had called her"
export function softenShould(text) {
  const s = stripEnd(text);
  const f = fold(s);
  const SUBJ = '(i|he|she|they|we|you|people|everyone|my \\w+|it)';
  let m;
  const cut = (n) => tidy(s.slice(s.length - n.length));
  if ((m = f.match(new RegExp(`^${SUBJ} (?:shouldn't|should not) have (.+)$`)))) return `I wish ${subj(m[1])} hadn’t ${fixPast(cut(m[2]))}.`;
  if ((m = f.match(new RegExp(`^${SUBJ} (?:should have|should've|ought to have) (.+)$`)))) return `I wish ${subj(m[1])} had ${fixPast(cut(m[2]))}.`;
  if ((m = f.match(new RegExp(`^${SUBJ} (?:shouldn't|should not|mustn't|must not) (.+)$`)))) return m[1] === 'i' ? `I’d rather not ${cut(m[2])}.` : `I’d like it if ${subj(m[1])} didn’t ${cut(m[2])}.`;
  if ((m = f.match(new RegExp(`^${SUBJ} (?:should|must|ought to|(?:have|has|need|needs) to|(?:am|are|is|was) supposed to|(?:have|has) got to) (.+)$`)))) return m[1] === 'i' ? `I would like to ${cut(m[2])}.` : `I would like ${obj(m[1])} to ${cut(m[2])}.`;
  return null;
}
const subj = (x) => (x === 'i' ? 'I' : x);
const obj = (x) => ({ he: 'him', she: 'her', they: 'them', we: 'us' }[x] || x);
const fixPast = (rest) => { const [v, ...r] = rest.split(' '); return [PAST[v] || v, ...r].join(' '); };

const WHO = (rec) => {
  const p = person(rec.thought);
  if (!p) return 'other people';
  if (p.self === 'he') return 'he'; if (p.self === 'she') return 'she';
  return p.self;
};

// One frame per trap. {a} is the strongest evidence against, as a sentence.
const FRAMES = {
  mindread: (r) => { const w = WHO(r); return `I don’t actually know what ${w} ${/^(he|she)$|^my (?!friends|parents|kids|colleagues)/.test(w) ? 'thinks' : 'think'}. What I do know is this: ${r.l}`; },
  fortune: (r) => `${upperFirst(noFuture(r.thought))} is one way this could go, and I can’t know yet. ${r.a}`,
  general: (r) => { const abs = (fold(r.thought).match(/\b(always|never|everyone|everybody|nobody|no one|everything|nothing|every time|all the time)\b/) || ['always'])[0]; return `“${upperFirst(abs)}” is bigger than the facts. It happens sometimes, and sometimes it doesn’t: ${r.l}`; },
  catastrophe: (r) => `This could go badly, and I would hate that. It is not the only way it could go: ${r.l} If it does go badly, the first thing I would do is [your first step].`,
  absolute: (r) => `This wasn’t all good or all bad. ${r.a}`,
  label: (r) => { const l = labelOf(r.thought); return `${l ? `“${upperFirst(l)}” describes a moment, not all of me.` : 'One moment doesn’t describe all of me.'} ${r.a}`; },
  should: (r) => { const s = softenShould(r.thought); return `${s || 'I would like this to be different.'} It matters to me, and falling short of it is disappointing rather than a verdict on who I am. ${r.a}`; },
  personal: (r) => `I had a part in this, and I wasn’t the only cause. ${r.a}`,
  filter: (r) => `That part happened, and it was one part. ${r.a}`,
  discount: (r) => `Some of this was down to me, and it counts. ${r.a}`,
  compare: (r) => `I’m comparing what I know about myself with what I can see of others. Measured against my own path: ${r.l}`,
  emotional: (r) => `It feels true right now, and the feeling is real. It isn’t the same as proof: ${r.l}`,
};
export function labelOf(text) {
  const m = fold(text).match(new RegExp(`\\b((?:(?:complete|total|terrible|bad|awful) )?${BAD_LABEL}|${BAD_TRAIT})\\b`));
  return m ? tidy(m[1]) : null;
}
function noFuture(t) {
  const s = stripEnd(t);
  return `“${s}”`;
}

export function compose(rec) {
  const v = weigh(rec.evidence || []);
  const F = top(rec, 'for'), A = top(rec, 'against');
  const a = A.length ? sentence(A[0].text) : '[a fact that doesn’t fit the thought].';
  const f = F.length ? sentence(F[0].text) : '';
  const r = { thought: rec.thought, a, l: lowerFirst(a) };
  const traps = rec.traps?.length ? rec.traps : detectTraps(rec.thought).map((t) => t.id);
  const out = [];
  const add = (id, name, text, from) => { const t = tidy(text); if (!out.some((o) => similarity(o.text, t) > .92)) out.push({ id, name, text: t, from }); };

  if (isSupported(v.id)) {
    add('true-part', 'What is true, and what isn’t settled', `${f ? 'This part is true: ' + lowerFirst(f) : 'Part of this is true.'} ${A.length ? 'This is true too: ' + lowerFirst(a) + ' ' : ''}What it doesn’t settle is how things go from here. What I can do next is [one small step].`, 'Your evidence leans towards the thought, so this keeps the true part and looks at what comes next.');
    add('carry', 'Carrying it kindly', `This is hard, and it would be hard for anyone. ${f ? f + ' ' : ''}I can ask for help with it, starting with [one person].`, 'For thoughts that are accurate and painful.');
  }
  if (f && A.length) add('both', 'Both sides', `Part of this is real: ${lowerFirst(f)} It isn’t the whole picture: ${lowerFirst(a)}${A[1] && !isSupported(v.id) ? ' ' + sentence(A[1].text) : ''}`, 'Your heaviest evidence from each side.');
  for (const id of traps.slice(0, 2)) if (FRAMES[id]) add('trap-' + id, `Undoing “${TRAPS[id].name.toLowerCase()}”`, FRAMES[id](r), 'Built around the trap you confirmed.');
  if (rec.friend) add('friend', 'What you would tell a friend', sentence(toFirstPerson(rec.friend)), 'Your words to a friend, turned round to face you.');
  if (!out.length) add('open', 'Start here', `What I know for sure is ${f ? lowerFirst(f) : '[a fact].'} What I don’t know yet is [what is still open].`, 'A plain starting point.');
  return out.slice(0, 4);
}

// Checks a balanced thought before it is accepted. These are advice, not gates,
// except for unfilled blanks.
export function review(text, rec) {
  const t = fold(text), notes = [];
  const add = (id, note, block = false) => notes.push({ id, note, block });
  if (blanks(text).length) add('blank', 'Fill in the part in [brackets], or delete it.', true);
  if (/\b(everything (will|is going to) be (fine|perfect|ok|okay|great)|nothing (will|can) go wrong|i('m| am) (the best|perfect|amazing)|always succeed|everyone (loves|likes) me|will definitely)\b/.test(t)) add('rosy', 'This may be too bright to believe on a bad day. A thought you half-trust and can defend works better than a perfect one.');
  const v = weigh(rec.evidence || []);
  const F = top(rec, 'for');
  if (F.length && v.for >= 3 && !F.some((e) => overlap(e.text, text)) && !/\b(part|true|although|even though|yes|and i wasn|could go badly|disappoint|hard|sometimes)\b/.test(t)) add('one-sided', 'It leaves out what supports the thought. Naming it makes the rest easier to believe.');
  const strip = text.replace(/[“"][^”"]*[”"]/g, ' '); // quoting the old thought is fine
  const left = detectTraps(strip).filter((x) => ['general', 'label', 'mindread', 'absolute', 'catastrophe'].includes(x.id) && x.score >= .55 && !(rec.evidence || []).some((e) => detectTraps(e.text).some((y) => y.id === x.id)));
  if (left.length) add('trap', `“${left[0].hits[0].text}” may be the same kind of wording as before (${left[0].name.toLowerCase()}).`);
  if (similarity(text, rec.thought) > .75) add('same', 'This is very close to the original thought. What did the evidence change?');
  if (tidy(text).split(' ').length > 75) add('long', 'Shorter is easier to remember when you need it. Which sentence matters most?');
  return notes;
}
const overlap = (a, b) => { const A = fold(a).split(/\W+/).filter((w) => w.length > 3), B = fold(b); return A.length ? A.filter((w) => B.includes(w)).length / A.length > .5 : false; };

export function beliefAdvice(belief) {
  if (belief < 30) return 'You don’t believe this one much yet. Try making it smaller and more factual until it feels at least half true.';
  if (belief < 50) return 'Getting there. Is there one word you would change to make it easier to believe?';
  return null;
}

// What moved, said plainly, including when nothing did.
export function outcome(rec) {
  const drops = (rec.emotions || []).filter((e) => e.after != null).map((e) => ({ name: e.name, d: e.before - e.after, before: e.before, after: e.after }));
  const avg = drops.length ? drops.reduce((a, d) => a + d.d, 0) / drops.length : 0;
  const db = (rec.beliefBefore ?? 0) - (rec.beliefAfter ?? rec.beliefBefore ?? 0);
  const high = drops.some((d) => d.after >= 85);
  let title, body;
  if (avg >= 10 || db >= 15) { title = 'It got lighter'; body = 'A shift of 10 to 50 points is what usually happens when this goes well. The feeling doesn’t have to reach zero.'; }
  else if (avg <= -10) { title = 'It feels heavier right now'; body = 'That can happen when you look closely at something painful. You have done enough for today. Do something ordinary, and be near someone if you can.'; }
  else { title = 'It hasn’t moved much'; body = 'That is information, not failure. Often it means a different thought is doing the hurting, or that this one needs testing in real life and not on paper.'; }
  return { title, body, avg, db, high };
}
