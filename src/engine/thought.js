// Works out what kind of sentence a thought is, turns questions into
// statements that can be tested, and follows a thought down to its meaning.
import { fold, tidy, upperFirst, stripEnd, sentence, splitSentences } from './text.js';
import { detectTraps, BAD_LABEL, BAD_TRAIT } from './traps.js';

const FEELINGS = 'sad|down|low|depressed|anxious|nervous|worried|scared|afraid|terrified|panicked|panicky|stressed|overwhelmed|angry|furious|annoyed|irritated|frustrated|guilty|ashamed|embarrassed|humiliated|lonely|alone|empty|numb|hurt|jealous|upset|miserable|tired|exhausted|awful|terrible|bad|rubbish|horrible|heartbroken|disappointed|hopeless|on edge|tense|restless';

// Subjects that a question can be built around, longest first.
const SUBJ = "((?:i|he|she|it|they|we|you|this|that|everyone|everybody|nobody|no one|people|everything|nothing|someone|something(?: \\w+)?)\\b(?: else)?(?: at (?:work|school|home|college))?|(?:my|the|his|her|their|our) \\w+)";
const THIRD = /^(he|she|it|this|that|everyone|everybody|nobody|no one|everything|nothing|someone|something|everyone else)( else)?( bad| terrible| awful)?( at \w+)?$/;
const isThird = (s) => THIRD.test(s) || (/^(my|the|his|her|their|our) \w+$/.test(s) && !/(s|people|children|kids|parents|men|women)$/.test(s));

const STATE = /^(am|is|are|was|were|have|has|had|can|can't|cannot|could|couldn't|will|won't|would|do|does|don't|doesn't|did|didn't|might|must|should|never|always|hate|hates|think|thinks|know|knows|like|likes|love|loves|want|wants|need|needs|believe|believes|notice|really|just|actually|already|secretly|all|'m|'re|'s|'ll|said|made|got|went|gave|lost|broke|left|ruined|messed|missed|forgot)\b/;
const IRREG = { has: 'have', does: 'do', goes: 'go', is: 'be', says: 'say' };
export function baseVerb(v) {
  if (IRREG[v]) return IRREG[v];
  if (/(ss|sh|ch|x|zz)es$/.test(v)) return v.slice(0, -2);
  if (/ies$/.test(v) && v.length > 4) return v.slice(0, -3) + 'y';
  if (/[^s]s$/.test(v)) return v.slice(0, -1);
  return v;
}
export function thirdVerb(v) {
  if (v === 'have') return 'has';
  if (v === 'be') return 'is';
  if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  return v + 's';
}
const beFor = (s, be) => (be === 'are' && s === 'i' ? 'am' : be);
const say = (s) => sentence(upperFirst(tidy(s).replace(/\bi\b/g, 'I').replace(/\bi('m|'ll|'ve|'d)\b/g, 'I$1')));

function conjugate(subj, rest) {
  if (!isThird(subj)) return rest;
  const m = rest.match(/^((?:always|never|ever|really|just|still|all|only|even) )*(\w+)(.*)$/);
  if (!m) return rest;
  const adv = rest.slice(0, rest.length - m[2].length - m[3].length);
  return adv + thirdVerb(m[2]) + m[3];
}

// "What if they all laugh at me?" -> "They will all laugh at me."
// Returns null when no rule fits, and the person rewrites it themselves.
export function toStatement(text) {
  const raw = stripEnd(text);
  const t = fold(raw).replace(/^(but|and|so|like|oh god|god|ugh|then)[, ]+/, '');
  let m;
  if ((m = t.match(/^(?:what if|suppose|imagine if)\s+(.+)$/))) {
    const x = m[1];
    const s = x.match(new RegExp('^' + SUBJ + "\\s*(.+)$"));
    if (!s) return say(x);
    const [, subj, rest] = s;
    const all = rest.match(/^(all|just|suddenly) (\w+)(.*)$/);
    if (all && !STATE.test(all[2])) return say(`${subj} will ${all[1]} ${isThird(subj) ? baseVerb(all[2]) : all[2]}${all[3]}`);
    if (STATE.test(rest) || /^(\w+)ed\b/.test(rest) || /^'/.test(x.slice(subj.length))) return say(x);
    const v = rest.split(' ')[0];
    const tail = rest.slice(v.length);
    return say(`${subj} will ${isThird(subj) || v.endsWith('s') ? baseVerb(v) : v}${tail}`);
  }
  if ((m = t.match(new RegExp(`^(?:how come|why) (am|is|are|was|were) ${SUBJ} (.+)$`)))) return say(`${m[2]} ${beFor(m[2], m[1])} ${m[3]}`);
  if ((m = t.match(new RegExp(`^why (can't|cannot|can not|couldn't) ${SUBJ} (.+)$`)))) {
    const past = m[1] === "couldn't";
    return / ?\bever\b/.test(m[3]) ? say(`${m[2]} ${past ? 'could' : 'can'} never ${m[3].replace(/\bever\b ?/, '')}`) : say(`${m[2]} ${past ? "couldn't" : "can't"} ${m[3]}`);
  }
  if ((m = t.match(new RegExp(`^why (don't|doesn't|didn't|won't|isn't|aren't|wasn't|haven't|hasn't) ${SUBJ} (.+)$`)))) return say(`${m[2]} ${m[2] === 'i' && m[1] === "aren't" ? 'am not' : m[1]} ${m[3]}`);
  if ((m = t.match(new RegExp(`^why (do|does) ${SUBJ} (.+)$`)))) return say(`${m[2]} ${conjugate(m[2], m[3])}`);
  if ((m = t.match(new RegExp(`^why did ${SUBJ} (?:have to |ever )?(.+)$`)))) return null;
  if ((m = t.match(new RegExp(`^(am|is|are|was|were) ${SUBJ} (.+)$`)))) return say(`${m[2]} ${m[1]} ${m[3]}`);
  if ((m = t.match(new RegExp(`^(will|can|could|would) ${SUBJ} ever (.+)$`)))) return say(`${m[2]} ${m[1]} never ${m[3]}`);
  if ((m = t.match(new RegExp(`^(will|can|could|would) ${SUBJ} (.+)$`)))) return say(`${m[2]} ${m[1]} ${m[3]}`);
  if ((m = t.match(new RegExp(`^(do|does) ${SUBJ} (.+)$`)))) return say(`${m[2]} ${conjugate(m[2], m[3])}`);
  if ((m = t.match(/^(?:what's|what is) wrong with me$/))) return 'There is something wrong with me.';
  if ((m = t.match(/^what's the point(?: (?:of|in) (.+))?$/))) return m[1] ? say(`there is no point in ${m[1]}`) : 'There is no point.';
  if ((m = t.match(/^who (?:would|could|will) (?:ever )?(.+)$/))) return say(`nobody would ever ${m[1]}`);
  return null;
}

const EVENT = /\b(died|passed away|failed|lost|broke up|split up|divorced|was (fired|sacked|rejected|late|ill|sick|made redundant)|got (fired|sacked|rejected|a bad|a low|dumped)|didn't (get|reply|call|come|invite|pass|answer|text)|left me|cancelled|forgot|missed|argued|shouted|said|told me|has (cancer|dementia)|is (ill|sick|dying|in hospital)|turned me down|owe|have debts?|can't afford)\b/;

export function classify(text) {
  const raw = tidy(text);
  const t = fold(stripEnd(raw));
  const traps = detectTraps(raw);
  const has = (id) => traps.some((x) => x.id === id);
  const parts = splitSentences(raw);

  if (/\?\s*$/.test(raw) || /^(what if|why (am|is|are|do|does|don't|can't|did|didn't)|how come)\b/.test(t)) {
    const st = toStatement(raw);
    return { form: 'question', rewrite: st, traps, title: 'This is written as a question',
      note: st ? 'Questions keep worry going because they have no answer to check. Said as a statement, it can be tested.' : 'Questions keep worry going because they have no answer to check. Try writing the answer you are afraid of.' };
  }
  if (new RegExp(`^(i )?(just |really |always )?(feel|felt|am|'m|i'm|am feeling|'m feeling)?( i'm)? ?(so |very |really |just |a bit |feeling |completely |totally )*(${FEELINGS})( (about|because of|today|now|again|all the time)( .{0,40})?)?$`).test(t))
    return { form: 'feeling', rewrite: null, traps, title: 'This is a feeling', note: 'Feelings don’t need testing; they are simply there. What was going through your mind that brought it on?' };
  if (parts.length > 1) return { form: 'several', rewrite: null, parts, traps, title: 'There is more than one thought here', note: 'Each one gets a fairer test on its own.' };
  if (has('should')) return { form: 'rule', rewrite: null, traps };
  if (has('mindread')) return { form: 'mindread', rewrite: null, traps };
  if (has('fortune')) return { form: 'prediction', rewrite: null, traps };
  if (EVENT.test(t) && !traps.length) return { form: 'fact', rewrite: null, traps, title: 'This may simply be true', note: 'It reads like something that happened. If so, there is nothing to argue with. What usually hurts is what it seems to mean, and that part can be tested.' };
  return { form: 'claim', rewrite: null, traps };
}

// What the thought is about underneath, from the words it uses.
const THEMES = {
  competence: [/\b(fail\w*|incompetent|stupid|dumb|useless|can't do|not (good|smart|clever) enough|mistake\w*|mess\w*|exam|perform\w*|fraud|imposter|behind|lazy|work|job|boss|capable|anything right)\b/, 'being capable enough'],
  lovability: [/\b(love[ds]?|unlovable|like me|likes me|hate[sd]? me|reject\w*|alone|lonely|leave me|left me|leaves me|dump\w*|boring|annoying|friends?|wanted|unwanted|ignore\w*|invite\w*|care about me|cares about me)\b/, 'being liked or loved'],
  worth: [/\b(worthless|burden|bad person|terrible person|disgust\w*|deserve|waste|disappointment|not enough|nothing special|pathetic|failure|loser|selfish)\b/, 'being worth something as a person'],
  safety: [/\b(danger\w*|die|crash|sick|ill|cancer|heart|attack|panic|faint|hurt|unsafe|accident|happen to)\b/, 'staying safe'],
  control: [/\b(control|cope|handle|overwhelm\w*|fall apart|too much|stuck|trapped|helpless|can't stop)\b/, 'staying in control'],
  trust: [/\b(lie[ds]?|lying|cheat\w*|betray\w*|trust|behind my back|use me|using me|unfair|respect)\b/, 'being treated fairly'],
  future: [/\b(never|future|always be|rest of my life|too late|get better|end up|forever)\b/, 'how your life will turn out'],
};
export function theme(text) {
  const t = fold(text);
  let best = null;
  const labelled = new RegExp(`\\b${BAD_LABEL}\\b`).test(t) && !/\b(fail\w*|fraud|imposter)\b/.test(t);
  for (const [id, [re, label]] of Object.entries(THEMES)) {
    const n = (t.match(new RegExp(re.source, 'g')) || []).length + (id === 'worth' && labelled ? 1 : 0);
    if (n && (!best || n > best.n)) best = { id, label, n };
  }
  return best && { id: best.id, label: best.label };
}

const DOMAINS = {
  work: /\b(work|job|boss|manager|colleague\w*|meeting|client|office|interview|project|deadline|presentation|email|team|promotion|salary|code|shift)\b/,
  study: /\b(exam|test|school|college|university|class|grade|marks|teacher|professor|homework|assignment|study\w*|degree|course|lecture|thesis)\b/,
  partner: /\b(husband|wife|partner|boyfriend|girlfriend|date|dating|relationship|marriage|ex|breakup|broke up)\b/,
  friends: /\b(friend\w*|party|group chat|invite\w*|flatmate|roommate|text(ed)?|reply|replied)\b/,
  family: /\b(mum|mom|dad|mother|father|parents?|sister|brother|son|daughter|kids?|child|children|baby|family)\b/,
  health: /\b(doctor|hospital|symptom\w*|pain|heart|cancer|ill|sick|panic attack|body|weight|scan)\b/,
  money: /\b(money|rent|debt|bills?|loan|afford|savings|bank)\b/,
};
export function domain(...texts) {
  const t = fold(texts.join(' '));
  let best = null, n = 0;
  for (const [id, re] of Object.entries(DOMAINS)) {
    const k = (t.match(new RegExp(re.source, 'g')) || []).length;
    if (k > n) { best = id; n = k; }
  }
  return best;
}

// Downward arrow. It stops at a statement about the self, others or the
// future, or after three steps; pushing further stops being useful.
const CORE = new RegExp(`\\b(i am|i'm|i'll always be|people are|others are|the world is|nobody will|no one will|i will always|i can't be|i don't deserve|i will never|i'll never)\\b.*(${BAD_LABEL}|${BAD_TRAIT}|alone|loved?|bad|fail\\w*|dangerous|trust\\w*|safe|deserve|happy|enough)|\\bi don't deserve\\b`);
export const isCore = (t) => CORE.test(fold(t));
export function nextArrow(steps) {
  const last = steps[steps.length - 1];
  if (steps.length > 3 || isCore(last)) return null;
  const about = steps.length === 1
    ? 'If that were true, what would be the worst part of it for you?'
    : steps.length === 2 ? 'And if that were true, what would it say about you, or about how things will go?' : 'And what would that mean?';
  return about;
}

// Emotions tend to travel with particular kinds of thought: anxiety with
// threat, sadness with loss, guilt with broken rules, anger with unfairness.
// If a strong feeling has no matching thought, there may be another thought.
export const EMOTIONS = {
  Anxious: 'fear', Scared: 'fear', Panicky: 'fear', Overwhelmed: 'fear',
  Sad: 'loss', Hopeless: 'loss', Lonely: 'lonely', Empty: 'loss', Disappointed: 'loss',
  Angry: 'anger', Frustrated: 'anger', Jealous: 'lonely', Hurt: 'lonely',
  Guilty: 'guilt', Ashamed: 'shame', Embarrassed: 'shame',
  Numb: null,
};
const FAMILY_FITS = {
  fear: { test: (c) => c.has('fortune') || c.has('catastrophe') || c.has('mindread') || /safety|control|future/.test(c.theme) || /\b(might|could|will|what if|going to|'ll)\b/.test(c.t), ask: 'What did it seem might happen?', says: 'usually comes with a thought about something going wrong' },
  loss: { test: (c) => c.has('label') || c.has('absolute') || c.has('general') || c.has('discount') || c.has('compare') || c.has('filter') || /worth|lovability|future|competence/.test(c.theme) || /\b(lost|gone|miss|over|left|died)\b/.test(c.t), ask: 'What did it seem you had lost, or that it said about you?', says: 'usually comes with a thought about loss or about yourself' },
  lonely: { test: (c) => c.has('mindread') || c.has('compare') || /lovability|trust/.test(c.theme) || /\b(they|he|she|people|everyone|nobody|no one|friends?|partner)\b/.test(c.t), ask: 'What did it seem to say about how others see you?', says: 'usually comes with a thought about where you stand with other people' },
  anger: { test: (c) => c.has('should') || c.theme === 'trust' || /\b(unfair|he|she|they|always|never|blame|fault|disrespect\w*|rude)\b/.test(c.t), ask: 'What rule did it seem someone had broken?', says: 'usually comes with a thought that something was unfair' },
  guilt: { test: (c) => c.has('personal') || c.has('should') || /\b(my fault|i (hurt|let|ruined|caused|forgot|made)|bad person|selfish)\b/.test(c.t), ask: 'What did it seem you had done wrong?', says: 'usually comes with a thought that you did something wrong' },
  shame: { test: (c) => c.has('label') || c.has('mindread') || /worth|lovability|competence/.test(c.theme) || /\b(everyone|people|saw|looking|laugh\w*)\b/.test(c.t), ask: 'What did it seem people could see about you?', says: 'usually comes with a thought about how you look to others' },
};
// For one thought: returns a check for whether a family of feeling fits it.
export function familyFits(text) {
  const ids = detectTraps(text).map((d) => d.id);
  const c = { t: fold(text), theme: theme(text)?.id || '', has: (id) => ids.includes(id) };
  return (family) => !!FAMILY_FITS[family]?.test(c);
}
export const feelingSays = (name) => FAMILY_FITS[EMOTIONS[name]]?.says || '';
export function emotionGaps(emotions, thoughts) {
  if (!thoughts.length) return [];
  const all = thoughts.map((x) => ({ t: fold(x), theme: theme(x)?.id || '', ids: detectTraps(x).map((d) => d.id) }));
  return emotions.filter((e) => e.before >= 50 && EMOTIONS[e.name]).filter((e) => {
    const f = FAMILY_FITS[EMOTIONS[e.name]];
    return !all.some((c) => f.test({ ...c, has: (id) => c.ids.includes(id) }));
  }).map((e) => ({ emotion: e.name, ...FAMILY_FITS[EMOTIONS[e.name]] })).slice(0, 1);
}

// Situation check: would a camera have recorded this?
const JUDGE = /\b(ignored|rude|disrespect\w*|snubbed|humiliated|attacked|useless|stupid|terrible|awful|horrible|disaster|ruined|messed up|screwed up|made a fool|obviously|clearly|always|never|hates?|didn't care|doesn't care|on purpose|deliberately|jealous|judg(ed|ing)|failed badly|embarrassed myself)\b/;
export function checkSituation(text) {
  const t = fold(text);
  const m = t.match(JUDGE);
  if (m) return { kind: 'judgement', word: String(text).slice(m.index, m.index + m[0].length), note: 'That word may already be part of the thought. What would a camera have recorded?' };
  if (tidy(text).split(' ').length < 4 && tidy(text)) return { kind: 'short', note: 'A little more helps: where were you, who was there, and what happened just before you felt it?' };
  return null;
}

// "Who" the thought is about, for questions that name them.
export function person(text) {
  const t = fold(text);
  const m = t.match(/\bmy (boss|manager|friends?|husband|wife|partner|boyfriend|girlfriend|mum|mom|dad|mother|father|parents|sister|brother|son|daughter|kids|teacher|colleagues?|team|ex|flatmate|roommate|class|family)\b/);
  if (m) return { label: 'your ' + m[1], self: 'my ' + m[1], plural: /(s|team|class|family)$/.test(m[1]) && m[1] !== 'boss' };
  if (/\b(they|everyone|everybody|people|nobody|no one)\b/.test(t)) return { label: 'they', self: 'other people', plural: true };
  if (/\bhe\b/.test(t)) return { label: 'he', self: 'he', plural: false };
  if (/\bshe\b/.test(t)) return { label: 'she', self: 'she', plural: false };
  return null;
}
