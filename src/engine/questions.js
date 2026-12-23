// The question bank. Each entry says when it is useful (when), what it asks
// (q) and which column its answer belongs in (side). choose() scores every
// unused question against this record and returns the best one with the
// reason it was picked.
import { fold } from './text.js';
import { detectTraps } from './traps.js';
import { theme, domain, person, classify } from './thought.js';

export function context(rec) {
  const thought = rec.thought || '';
  const t = fold(thought);
  const active = (rec.traps?.length ? rec.traps : detectTraps(thought).map((x) => x.id));
  const absolute = (t.match(/\b(always|never|everyone|everybody|nobody|no one|everything|nothing|every time|all the time)\b/) || [])[0];
  return {
    thought, t, traps: active, has: (id) => active.includes(id), absolute,
    theme: theme(thought)?.id || null,
    domain: domain(rec.situation || '', thought),
    who: person(thought) || person(rec.situation || ''),
    form: classify(thought).form,
    belief: rec.beliefBefore ?? 50,
    feels: (rec.emotions || []).filter((e) => e.before >= 40).map((e) => e.name),
    evidence: rec.evidence || [], asked: rec.asked || [],
  };
}

const T = (id, bonus = 6) => (c) => (c.has(id) ? bonus : 0);
const D = (...ids) => (c) => (ids.includes(c.domain) ? 4 : 0);
const F = (...names) => (c) => (c.feels.some((f) => names.includes(f)) ? 3 : 0);
const H = (...ids) => (c) => (ids.includes(c.theme) ? 3 : 0);
const name = (c, fallback) => (c.who && !/^(they|he|she)$/.test(c.who.label) ? c.who.label : fallback);

const TRAP_WHY = {
  absolute: 'the thought leaves no middle ground', general: 'the thought covers every occasion', catastrophe: 'the thought goes to the worst case',
  mindread: 'the thought is about someone else’s mind', fortune: 'the thought is a prediction', emotional: 'the thought leans on a feeling',
  should: 'the thought contains a rule', label: 'the thought uses a label', personal: 'the thought puts the cause on you',
  filter: 'the thought zooms in on one detail', discount: 'the thought explains away something good', compare: 'the thought compares you with others',
};

export const BANK = [
  // For the thought. Always asked first: skipping it makes the rest feel like a trick.
  { id: 'for-1', side: 'for', when: () => 5, q: () => 'What makes this thought feel true? List what you saw or heard.', why: 'every thought starts from something real' },
  { id: 'for-2', side: 'for', when: () => 2, q: () => 'Is there anything else that supports it?', why: 'a fair test needs the whole case' },
  { id: 'for-hard', side: 'for', when: (c) => (c.belief >= 80 ? 3 : 0), q: () => 'What is the single strongest piece of evidence for it?', why: 'you believe this thought strongly' },
  { id: 'for-mind', side: 'for', trap: 'mindread', when: T('mindread', 3), q: (c) => `What has ${name(c, 'the other person')} actually said or done that points this way?` },
  { id: 'for-past', side: 'for', trap: 'fortune', when: T('fortune', 3), q: () => 'Has this happened before? What happened, exactly?' },

  // Mind reading
  { id: 'mr-said', side: 'against', trap: 'mindread', when: T('mindread', 7), q: (c) => `What has ${name(c, 'anyone involved')} said or done that doesn’t fit this thought?` },
  { id: 'mr-other', side: 'against', trap: 'mindread', when: T('mindread', 6), q: (c) => `What else could explain how ${name(c, 'they')} acted? Think about their day, not only about you.` },
  { id: 'mr-flip', side: 'against', trap: 'mindread', when: T('mindread', 4), q: () => 'When you have acted that way towards someone, what was usually the reason?' },
  { id: 'mr-asked', side: 'against', trap: 'mindread', when: T('mindread', 4), q: () => 'Has anyone told you this directly? If not, what do you know for certain?' },

  // Prediction
  { id: 'ft-rate', side: 'against', trap: 'fortune', when: T('fortune', 7), q: () => 'Think of earlier times you predicted something like this. How did they turn out?' },
  { id: 'ft-likely', side: 'against', trap: 'fortune', when: T('fortune', 6), q: () => 'What is the most ordinary, likely way this goes?' },
  { id: 'ft-prep', side: 'against', trap: 'fortune', when: T('fortune', 5), q: () => 'What have you already done that makes the bad outcome less likely?' },

  // Worst case
  { id: 'ct-cope', side: 'against', trap: 'catastrophe', when: T('catastrophe', 7), q: () => 'If it did happen, what would you do the next day? Who would help?' },
  { id: 'ct-steps', side: 'against', trap: 'catastrophe', when: T('catastrophe', 6), q: () => 'What would have to go wrong, one step after another, for the worst to happen? Which step is least likely?' },
  { id: 'ct-past', side: 'against', trap: 'catastrophe', when: T('catastrophe', 5), q: () => 'What is something hard you have already got through? What got you through it?' },
  { id: 'ct-year', side: 'against', trap: 'catastrophe', when: T('catastrophe', 4), q: () => 'How much will this matter in a year? What will probably have happened since?' },

  // Always and never
  { id: 'gn-exc', side: 'against', trap: 'general', when: T('general', 7), q: (c) => (c.absolute ? `You wrote “${c.absolute}”. What is one time, however small, when it wasn’t like that?` : 'What is one time, however small, when it wasn’t like that?') },
  { id: 'gn-count', side: 'against', trap: 'general', when: T('general', 5), q: () => 'Of the last ten times, how many went this way? What happened in the others?' },
  { id: 'gn-who', side: 'against', trap: 'general', when: (c) => (/\b(everyone|everybody|nobody|no one)\b/.test(c.t) ? 6 : 0), q: () => 'Name one person who doesn’t fit this. What have they done?' },

  // All or nothing
  { id: 'ab-scale', side: 'against', trap: 'absolute', when: T('absolute', 7), q: () => 'Put it on a scale from 0 (total failure) to 10 (perfect). What keeps it from being a 0?' },
  { id: 'ab-part', side: 'against', trap: 'absolute', when: T('absolute', 5), q: () => 'Which parts went fine, or fine enough?' },
  { id: 'ab-std', side: 'against', trap: 'absolute', when: T('absolute', 4), q: () => 'What would “good enough” have looked like here? How close was it?' },

  // Labels
  { id: 'lb-did', side: 'against', trap: 'label', when: T('label', 7), q: () => 'If the label were true all the time, what would you never have done? What have you done that doesn’t fit it?' },
  { id: 'lb-who', side: 'against', trap: 'label', when: T('label', 5), q: () => 'What would someone who knows you well say if they heard you use that word?' },
  { id: 'lb-act', side: 'against', trap: 'label', when: T('label', 4), q: () => 'What did you actually do, in one plain sentence? Is that the same size as the label?' },

  // Shoulds
  { id: 'sh-friend', side: 'against', trap: 'should', when: T('should', 6), q: () => 'Would you hold someone you care about to this rule? What would you allow them that you don’t allow yourself?' },
  { id: 'sh-real', side: 'against', trap: 'should', when: T('should', 6), q: () => 'What was going on that made the “should” hard to meet? Time, money, health, what you knew then?' },
  { id: 'sh-origin', side: 'against', trap: 'should', when: T('should', 3), q: () => 'Where did this rule come from? What does following it cost you?' },

  // Blame
  { id: 'ps-pie', side: 'against', trap: 'personal', when: T('personal', 7), q: () => 'List everything else that played a part: other people, timing, luck, the situation.' },
  { id: 'ps-knew', side: 'against', trap: 'personal', when: T('personal', 6), q: () => 'What did you know at the time, as opposed to what you know now?' },
  { id: 'ps-meant', side: 'against', trap: 'personal', when: T('personal', 4), q: () => 'What were you trying to do? What did you do to help?' },

  // Filter, discount, compare, feelings
  { id: 'fl-rest', side: 'against', trap: 'filter', when: T('filter', 7), q: () => 'Replay it from start to finish. What happened that you haven’t mentioned?' },
  { id: 'fl-other', side: 'against', trap: 'filter', when: T('filter', 5), q: () => 'What would someone else who was there remember about it?' },
  { id: 'dc-count', side: 'against', trap: 'discount', when: T('discount', 7), q: () => 'What did you do that made the good thing possible?' },
  { id: 'dc-friend', side: 'against', trap: 'discount', when: T('discount', 5), q: () => 'If a friend had done the same thing, what credit would you give them?' },
  { id: 'cp-hidden', side: 'against', trap: 'compare', when: T('compare', 7), q: () => 'What don’t you know about the people you are comparing yourself with? What have they struggled with or been given?' },
  { id: 'cp-self', side: 'against', trap: 'compare', when: T('compare', 6), q: () => 'Compare yourself with you, two years ago. What has moved?' },
  { id: 'em-calm', side: 'against', trap: 'emotional', when: T('emotional', 7), q: () => 'On a day when you feel steadier, what do you know about this that is hard to see now?' },
  { id: 'em-wrong', side: 'against', trap: 'emotional', when: T('emotional', 5), q: () => 'When has a feeling this strong turned out to be wrong about the facts?' },

  // By area of life
  { id: 'wk-feed', side: 'against', when: D('work'), q: () => 'What feedback, results or requests at work don’t fit this thought?', why: 'this is about work' },
  { id: 'st-marks', side: 'against', when: D('study'), q: () => 'What marks, comments or things you have learned don’t fit this thought?', why: 'this is about studying' },
  { id: 'fr-reach', side: 'against', when: D('friends'), q: () => 'When did a friend last reach out, include you or stay in touch? What happened?', why: 'this is about friends' },
  { id: 'pt-care', side: 'against', when: D('partner'), q: () => 'What has been said or done between you that doesn’t fit this thought?', why: 'this is about a relationship' },
  { id: 'fm-care', side: 'against', when: D('family'), q: () => 'What have you done for your family lately, including the unseen things?', why: 'this is about family' },
  { id: 'hl-told', side: 'against', when: D('health'), q: () => 'What has a doctor or test actually told you? When did you last feel this and what happened?', why: 'this is about health' },
  { id: 'mn-num', side: 'against', when: D('money'), q: () => 'What are the actual numbers and dates? What options exist, even ones you don’t like?', why: 'this is about money' },

  // By theme and feeling
  { id: 'th-able', side: 'against', when: H('competence'), q: () => 'What have you learned, finished or fixed that once seemed out of reach?', why: 'the thought is about being capable' },
  { id: 'th-liked', side: 'against', when: H('lovability'), q: () => 'Who is glad when you turn up? How do you know?', why: 'the thought is about being liked' },
  { id: 'th-worth', side: 'against', when: H('worth'), q: () => 'What have you done, even once, that mattered to someone?', why: 'the thought is about your worth' },
  { id: 'th-ctrl', side: 'against', when: H('control', 'safety'), q: () => 'Which parts of this can you influence, and what have you already handled?', why: 'the thought is about control or safety' },
  { id: 'fe-guilt', side: 'against', when: F('Guilty'), q: () => 'What did you do that showed you cared about doing right?', why: 'you feel guilty' },
  { id: 'fe-angry', side: 'against', when: F('Angry', 'Frustrated'), q: () => 'What might the other side of this look like, even if you still disagree with it?', why: 'you feel angry' },

  // Always useful
  { id: 'gen-friend', side: 'friend', when: (c) => 3.5 + (c.has('label') || c.has('should') ? 2 : 0), q: () => 'A friend tells you they have this exact thought, in this exact situation. What do you say to them?', why: 'people are often fairer to friends than to themselves' },
  { id: 'gen-against', side: 'against', when: () => 3, q: () => 'What facts don’t fit the thought, even small ones?', why: 'the thought has only had one side heard' },
  { id: 'gen-year', side: 'against', when: () => 1.5, q: () => 'What will you think about this in five years?', why: 'distance changes the size of things' },
  { id: 'gen-miss', side: 'against', when: () => 1.5, q: () => 'If someone who loves you argued against this thought, what would they point to?', why: 'other people see things you skip' },
];

// Before asking about the other side, one answer in favour is needed.
export function choose(rec, side = null) {
  const c = context(rec);
  const n = (s) => c.evidence.filter((e) => e.side === s).length;
  let want = side;
  if (!want) want = n('for') === 0 && !c.asked.includes('for-1') ? 'for' : null;
  const usedTraps = c.asked.map((id) => BANK.find((b) => b.id === id)?.trap).filter(Boolean);
  let best = null;
  for (const b of BANK) {
    if (c.asked.includes(b.id)) continue;
    if (want && b.side !== want && !(want === 'against' && b.side === 'friend')) continue;
    let s = b.when(c);
    if (!s) continue;
    if (!want) {
      if (b.side === 'for') s -= n('for') >= 2 ? 5 : 2;
      if (b.side === 'against' && n('against') < n('for') + 1) s += 2;
      if (b.side === 'friend' && n('against') >= 2 && !rec.friend) s += 5;
      if (b.side === 'friend' && rec.friend) continue;
    }
    // Spread questions across traps instead of drilling one.
    if (b.trap) s -= 2.5 * usedTraps.filter((t) => t === b.trap).length;
    // The first confirmed trap is the strongest match.
    if (b.trap && c.traps[0] === b.trap) s += 1;
    if (!best || s > best.s) best = { s, b };
  }
  if (!best) return null;
  const { b } = best;
  return { id: b.id, side: b.side, text: b.q(c), why: 'Asked because ' + (b.why || TRAP_WHY[b.trap]) + '.' };
}
