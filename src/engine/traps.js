// Thinking traps. Each rule looks for wording, not truth: a trap means
// "this sentence is shaped in a way that is often misleading", never
// "this thought is false". The person confirms or rejects every one.
import { fold } from './text.js';

export const TRAPS = {
  absolute: { name: 'All or nothing', plain: 'It allows only two options, perfect or worthless, with nothing in between.', ask: 'Where would this really sit on a scale from 0 to 10?' },
  general: { name: 'Overgeneralising', plain: 'It takes one or a few events and stretches them to always, never or everyone.', ask: 'When did it go differently, even once?' },
  catastrophe: { name: 'Catastrophising', plain: 'It jumps to the worst outcome and treats it as something you could not get through.', ask: 'What is the most likely outcome, not the worst one?' },
  mindread: { name: 'Mind reading', plain: 'It states what someone else thinks or feels as if they had told you.', ask: 'What have they actually said or done?' },
  fortune: { name: 'Fortune telling', plain: 'It states a prediction as if it had already happened.', ask: 'How often have predictions like this come true?' },
  emotional: { name: 'Feelings as proof', plain: 'It uses how strongly something feels as evidence that it is true.', ask: 'If you felt calm, what would you say the facts are?' },
  should: { name: 'Should rules', plain: 'It measures you or someone else against a fixed rule, and breaking the rule becomes a failing.', ask: 'Whose rule is it, and would you hold a friend to it?' },
  label: { name: 'Labelling', plain: 'It turns something a person did into what a person is.', ask: 'What did you do, described without the label?' },
  personal: { name: 'Taking it all on yourself', plain: 'It puts the whole cause on you when other things played a part.', ask: 'What else contributed, and how much?' },
  filter: { name: 'Mental filter', plain: 'It zooms in on one bad detail until the rest disappears.', ask: 'What else happened that you have left out?' },
  discount: { name: 'Discounting the good', plain: 'It finds a reason why something good does not count.', ask: 'Would you say it did not count if it happened to someone else?' },
  compare: { name: 'Unfair comparison', plain: 'It compares the whole of your life with the part of theirs you can see.', ask: 'What can you not see about the person you are comparing with?' },
};
export const TRAP_IDS = Object.keys(TRAPS);

const BAD_LABEL = '(failure|loser|idiot|fool|fraud|imposter|impostor|burden|disappointment|disgrace|mess|wreck|waste of space|waste|coward|liar|joke|monster|freak|weirdo|screw ?up|embarrassment|disaster|hypocrite|moron|jerk|bad (person|mother|mum|mom|father|dad|parent|friend|partner|wife|husband|son|daughter|student|teacher|manager|employee|leader|doctor|nurse|writer|programmer|developer)|terrible (person|mother|mum|mom|father|dad|parent|friend|partner|wife|husband|son|daughter|student|teacher|manager|employee)|awful (person|mother|mum|mom|father|dad|parent|friend|partner))';
const BAD_TRAIT = '(stupid|dumb|useless|worthless|hopeless|pathetic|ugly|disgusting|lazy|weak|boring|unlovable|unlikeable|unlikable|incompetent|inadequate|broken|defective|damaged|toxic|selfish|crazy|needy|unattractive|incapable|inferior|annoying|awkward|weird|not (good|smart|clever|strong|pretty|attractive|interesting|thin) enough|not good at anything|no good|good for nothing)';
const NEG = /\b(fail\w*|lose|losing|lost|bad|badly|worse|worst|wrong|hate\w*|reject\w*|leave|leaves|left|alone|fired|sacked|stupid|useless|awful|terrible|horrible|humiliat\w*|embarrass\w*|laugh\w*|disappoint\w*|ruin\w*|mess\w*|screw\w*|never|can't|cannot|cant|won't|wont|not|no|nobody|sick|ill|hurt\w*|angry|mad|annoyed|ignore\w*|die|crash|break|broke|boring|unhappy|miserable|panic|faint|judge\w*|forg[eo]t\w*|freeze|stuck|regret\w*|struggle\w*|trouble|kicked out|dump\w*|unlovable|worthless|replaced|abandon\w*)\b/;

const THEY = "(they|he|she|everyone|everybody|people|nobody|no one|someone|my \\w+(?: \\w+)?|the (?:team|class|boss|manager|teacher|others|interviewer|group|kids|students|audience|whole \\w+)|other people|strangers|everyone (?:at|in|on|else)(?: \\w+){0,3}|people (?:at|in|on)(?: \\w+){1,3}|[a-z]+)";
const ADV = "(?:(?:must|probably|all|just|secretly|already|really|definitely|clearly|obviously|only|actually|still|now|always|will|'ll|'s|is|are|was|were|has|have|both|privately) )*";
const NOT_ME = /^(i|and|but|because|that|if|so|when|then|we|t|s|ll|re|d|ve|to|not|never|always)$/;

// w: how much this wording counts towards the trap (0 to 1)
// s: which capture or phrase to underline, defaults to the whole match
const RULES = [
  { t: 'absolute', w: .62, re: /\b(completely|totally|utterly|entirely|absolutely) (useless|worthless|hopeless|ruined|pointless|wasted|incompetent|alone|stupid|wrong|failed|over|broken|unlovable)\b/g, why: (m) => `“${m}” leaves no middle ground` },
  { t: 'absolute', w: .5, re: /\b(complete|total|utter|absolute) (failure|disaster|mess|waste|idiot|loser|joke|embarrassment)\b/g, why: (m) => `“${m}” leaves no middle ground` },
  { t: 'absolute', w: .45, re: /\b(perfect|perfectly|flawless|100%|a hundred percent)\b/g, why: (m) => `“${m}” sets the bar where anything less counts as failing` },
  { t: 'absolute', w: .55, re: /\b(nothing i do|anything right|nothing right|not good enough|not enough|never be enough|never good enough)\b/g, why: (m) => `“${m}” is a pass or fail judgement with no scale` },
  { t: 'absolute', w: .6, re: /\bif i (can't|cannot|don't|fail|am not|'m not)[^.,]{2,50}(,| then) [^.]*(no point|pointless|nothing|failure|worthless|useless|over|waste)\b/g, why: () => 'It ties everything to one result' },
  { t: 'absolute', w: .4, re: /\b(ruined|wasted|pointless|useless|worthless|hopeless)\b/g, why: (m) => `“${m}” treats a part as the whole` },
  { t: 'absolute', w: .5, re: /\beither [^.]{2,40} or\b/g, why: () => '“Either… or” offers two options when there may be more' },

  { t: 'general', w: .6, re: /\b(always|never|every time|every single time|all the time|constantly|forever)\b/g, why: (m) => `“${m}” covers every occasion, past and future`, neg: true },
  { t: 'general', w: .55, re: /\b(everyone|everybody|no one|nobody|everything|nothing|anyone|anything)\b/g, why: (m) => `“${m}” has no exceptions`, neg: true },
  { t: 'general', w: .4, re: /\b(typical|story of my life|this always happens|happens every time|yet again|once again)\b/g, why: (m) => `“${m}” turns one event into a pattern` },
  { t: 'general', w: .45, re: /\ball (men|women|people|bosses|managers|teachers|relationships|jobs|my friends|my relationships)\b/g, why: (m) => `“${m}” judges a whole group at once` },

  { t: 'catastrophe', w: .65, re: /\b(disaster|catastroph\w*|end of the world|nightmare|life is over|never recover|never get over|career is over|it's all over|all over for me|lose everything|lost everything|end up (alone|homeless|on the street|with nothing))\b/g, why: (m) => `“${m}” is the far end of what could happen` },
  { t: 'catastrophe', w: .55, re: /\b(ruin(s|ed)? (everything|my \w+|it all)|destroy(s|ed)? (everything|my \w+)|fall(ing)? apart|unbearable|can't (bear|stand|survive|handle|cope|take) (it|this|that)?|couldn't (bear|stand|survive|handle|cope))\b/g, why: (m) => `“${m}” says you could not get through it` },
  { t: 'catastrophe', w: .5, re: /\b(get|be|getting|being|gets?) (fired|sacked|expelled|kicked out|dumped|evicted|arrested)\b/g, why: (m) => `“${m}” jumps a long way down the road`, future: true },
  { t: 'catastrophe', w: .6, re: /\b(will|'ll|going to|gonna)\b[^.]{3,70}\b(and then|then|and)\b[^.]{0,30}\b(will|'ll|going to|gonna|lose|end up|fired|homeless|alone)\b/g, why: () => 'It chains one bad step to the next, as if each were certain', whole: true },
  { t: 'catastrophe', w: .35, re: /\b(the worst|terrible|horrible|awful)\b/g, why: (m) => `“${m}” may be bigger than the event` },

  { t: 'mindread', w: .68, re: new RegExp(`\\b${THEY} ${ADV}(think|thinks|thought|believe|believes|hate|hates|hated|judge|judges|judging|dislike|dislikes|despise|despises|pity|pities|resent|resents|regret|regrets|sees me as|see me as|look down|looks down|wants me (?:gone|out)|want me (?:gone|out)|find me|finds me|laughing at|talking about me|noticed|notice|knows i|know i)\\b`, 'g'), why: (m) => `“${m}” is about what is in someone else’s head`, who: 1 },
  { t: 'mindread', w: .6, re: new RegExp(`\\b${THEY}(?: |(?='))(?:'s |is |are |was |were |must be |'re |will be |seems? |probably )+(?:so |really |just |all |secretly )?(annoyed|angry|mad|disappointed|bored|sick of|tired of|fed up|disgusted|upset|ashamed|judging|laughing|avoiding|ignoring|embarrassed|jealous|unimpressed)\\b`, 'g'), why: (m) => `“${m}” is a guess about how someone feels`, who: 1 },
  { t: 'mindread', w: .6, re: new RegExp(`\\b${THEY} (?:really |just |obviously |clearly |probably )?(?:doesn't|don't|didn't|does not|do not|never) (?:really |even |actually )?(like|love|care|want|respect|trust|value|appreciate|need|miss|believe)\\b`, 'g'), why: (m) => `“${m}” is about what someone else feels`, who: 1 },
  { t: 'mindread', w: .5, re: new RegExp(`\\b(nobody|no one) (?:really |ever |actually |truly |even |would ever )?(likes?|loves?|cares?|wants?|respects?|values?|needs?|understands?)\\b`, 'g'), why: (m) => `“${m}” speaks for everyone at once` },

  { t: 'fortune', w: .62, re: /\b(i'll never|will never|won't ever|never going to|never gonna|not going to|won't|will not|'ll never)\b/g, why: (m) => `“${m}” is about a future nobody can see yet` },
  { t: 'fortune', w: .62, re: /\b(will|'ll|going to|gonna|bound to|about to|sure to|destined to|doomed to)\b/g, why: (m) => `“${m}” states a prediction as a certainty`, neg: true },
  { t: 'fortune', w: .65, re: /\bwhat if\b/g, why: () => '“What if” is a prediction wearing a question mark' },

  { t: 'emotional', w: .62, re: /\bi (just |can )*(feel|felt) (like|as if|that) (i|i'm|a|an|the|everyone|they|he|she|no one|nobody|it|it's|people|nothing|my)\b/g, why: (m) => `“${m}” describes a feeling, then treats it as a fact` },
  { t: 'emotional', w: .55, re: new RegExp(`\\bi (just |always |really )?feel (so |such |completely |totally |like )?(a )?(stupid|useless|worthless|unlovable|ugly|incompetent|failure|fraud|burden|loser|inadequate|pathetic|unwanted|invisible)\\b`, 'g'), why: (m) => `“${m}” mixes an emotion with a judgement` },
  { t: 'emotional', w: .6, re: /\b(i just know|i can (just )?(feel|tell|sense)|my gut|it feels true|because i feel|must be true)\b/g, why: (m) => `“${m}” leans on a sense of certainty, not on something you saw` },

  { t: 'should', w: .68, re: /\b(should|shouldn't|should not|ought to|supposed to|should've|shouldn't have)\b/g, why: (m) => `“${m}” is a rule` },
  { t: 'should', w: .5, re: /\b(must not|mustn't|must (?!be|have been|think|hate|have thought|have|know|feel|see)\w+|(have|has|need) to be|(have|has) got to be)\b/g, why: (m) => `“${m}” is a demand with no room for being human` },
  { t: 'should', w: .5, re: /\b(have|has|need|needs) to (always|never|do everything|please|prove|get (it|everything) right|succeed|win|stay strong)\b/g, why: (m) => `“${m}” is a demand with no room for being human` },

  { t: 'label', w: .72, re: new RegExp(`\\b(i am|i'm|he is|he's|she is|she's|they are|they're|you are|being|such|i was|i'll always be)( just| only| really| always| basically| clearly)*( such)? (a|an|the)( \\w+){0,2} ${BAD_LABEL}\\b`, 'g'), why: (m) => `“${m}” is a name for a whole person` },
  { t: 'label', w: .66, re: new RegExp(`\\b(i am|i'm|he is|he's|she is|she's|they are|they're|makes me|i was)( just| so| too| really| always| basically| clearly| completely| totally| such| a bit| fundamentally)* ${BAD_TRAIT}\\b`, 'g'), why: (m) => `“${m}” describes all of you, not what happened` },
  { t: 'label', w: .4, re: new RegExp(`\\b(?!mess|waste|joke|wreck|fool\\b|disaster)${BAD_LABEL}\\b|\\b(a|an|the|such|total|complete|real)( \\w+)? (mess|waste|joke|wreck|fool|disaster)\\b(?! of (it|things|paper|clothes|toys|the ))`, 'g'), why: (m) => `“${m}” is a label` },

  { t: 'personal', w: .7, re: /\b(my fault|because of me|i'm to blame|i am to blame|i blame myself|down to me|i'm the reason|i am the reason|i caused|i'm responsible for|i drove (him|her|them) away|i made (him|her|them) \w+|i ruined)\b/g, why: (m) => `“${m}” gives you the whole share of the cause` },
  { t: 'personal', w: .52, re: /\b(i let (\w+ ){1,3}down|if only i|if i had(n't)?|i should have (known|seen|stopped|prevented|noticed|done more|been there)|i could have (stopped|prevented|saved))\b/g, why: (m) => `“${m}” assumes it was yours to control` },

  { t: 'filter', w: .6, re: /\b(all i can (think about|see|remember)|can't stop thinking about|keep (thinking about|replaying|going over)|the only thing (that matters|i remember|people will remember)|that one (mistake|comment|thing|moment|question)|one (mistake|bad|wrong|typo|criticism|negative))\b/g, why: (m) => `“${m}” puts one detail in front of everything else` },
  { t: 'filter', w: .45, re: /\b(nothing (good|went (well|right))|the whole (thing|day|week|night|meeting|presentation|trip) was)\b/g, why: (m) => `“${m}” colours the whole from one part` },

  { t: 'discount', w: .66, re: /\b(doesn't count|don't count|didn't count|just being (nice|polite|kind)|just (lucky|luck)|got lucky|only because|anyone could|anybody could|a fluke|out of pity|had to say that|they're only saying|he's only saying|she's only saying|it was easy|no big deal)\b/g, why: (m) => `“${m}” explains away something good` },

  { t: 'compare', w: .66, re: /\b((better|smarter|further|prettier|thinner|cleverer|happier|richer|faster|stronger|younger|more \w+) than (me|i am)|everyone else|everybody else|compared (to|with)|people my age|my age|behind (everyone|my friends|my peers|others|in life)|ahead of me|as (good|smart|successful|pretty|clever|thin|happy|capable) as|unlike (everyone|other people|others|my \w+)|further ahead)\b/g, why: (m) => `“${m}” measures you against other people` },
];

// If the sentence reports speech, it is not mind reading.
const REPORTED = /\b(told me|said|says|wrote|texted|emailed|messaged|shouted|admitted)\b/;

export function detectTraps(text) {
  const t = fold(text);
  const negative = NEG.test(t) || new RegExp(`\\b(${BAD_LABEL}|${BAD_TRAIT})\\b`).test(t);
  const future = /\b(will|'ll|going to|gonna|what if|might|could)\b/.test(t);
  const found = {};
  for (const r of RULES) {
    if (r.neg && !negative) continue;
    if (r.future && !future) continue;
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(t))) {
      if (m[0] === '') { r.re.lastIndex++; continue; }
      if (r.who && NOT_ME.test(m[1])) { r.re.lastIndex = m.index + m[1].length; continue; }
      let w = r.w;
      if (r.t === 'mindread' && REPORTED.test(t)) w *= .4;
      const f = (found[r.t] ||= { id: r.t, miss: 1, hits: [] });
      if (f.hits.some((h) => m.index < h.end && m.index + m[0].length > h.start)) continue;
      const raw = String(text).slice(m.index, m.index + m[0].length).trim();
      f.miss *= 1 - w;
      f.hits.push({ start: m.index, end: m.index + m[0].trimEnd().length, w, text: raw, why: r.why(raw), whole: !!r.whole });
    }
  }
  // "Everyone thinks" is mind reading first; the "everyone" alone adds little.
  return Object.values(found)
    .map(({ id, miss, hits }) => ({ id, ...TRAPS[id], score: +(1 - miss).toFixed(3), hits: hits.sort((a, b) => b.w - a.w) }))
    .filter((f) => f.score >= .4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

// Non-overlapping spans for underlining, strongest wording first.
export function markSpans(text, traps) {
  const all = traps.flatMap((t) => t.hits.filter((h) => !h.whole).map((h) => ({ ...h, trap: t.id, name: t.name })))
    .sort((a, b) => b.w - a.w || (b.end - b.start) - (a.end - a.start));
  const kept = [];
  for (const h of all) if (!kept.some((k) => h.start < k.end && h.end > k.start)) kept.push(h);
  kept.sort((a, b) => a.start - b.start);
  const out = [];
  let at = 0;
  for (const h of kept) {
    if (h.start > at) out.push({ text: text.slice(at, h.start) });
    out.push({ text: text.slice(h.start, h.end), trap: h.trap, name: h.name, why: h.why });
    at = h.end;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

export { BAD_LABEL, BAD_TRAIT, NEG };
