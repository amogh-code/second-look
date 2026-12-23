import test from 'node:test';
import assert from 'node:assert/strict';
import { detectTraps, markSpans, TRAPS } from '../src/engine/traps.js';
import { classify, toStatement, emotionGaps, nextArrow, checkSituation } from '../src/engine/thought.js';
import { choose, BANK } from '../src/engine/questions.js';
import { grade, weigh, repeats } from '../src/engine/evidence.js';
import { compose, review, softenShould, blanks, outcome } from '../src/engine/balance.js';
import { suggest } from '../src/engine/experiment.js';
import { insights, looping, due } from '../src/engine/insights.js';
import { toFirstPerson, fold, splitSentences } from '../src/engine/text.js';

const table = (name, fn, rows) => test(name, () => {
  const bad = rows.filter(([a, b]) => { const r = fn(a); return typeof b === 'function' ? !b(r) : r !== b; }).map(([a]) => `${a} => ${JSON.stringify(fn(a))}`);
  assert.deepEqual(bad, []);
});
const ids = (s) => detectTraps(s).map((t) => t.id);

table('the leading trap is right', (s) => ids(s)[0], [
  ["Everyone thinks I'm an idiot", (r) => ['mindread', 'label'].includes(r)], ["I'm a terrible mother", 'label'], ['I should be further ahead by now', 'should'],
  ["It's all my fault they split up", 'personal'], ['They were just being nice', 'discount'], ['I feel like a fraud', 'emotional'], ['My boss hates me', 'mindread'],
  ["I'll fail the interview", 'fortune'], ['I can\u2019t stop thinking about that one mistake', 'filter'], ['Everyone else has it figured out', 'compare'],
  ['Nothing I do is ever good enough', 'absolute'], ['I always mess things up', 'general'], ["My life is over", 'catastrophe'], ["I'm so stupid", 'label'],
  ['She must be annoyed with me', 'mindread'], ["He doesn't love me", 'mindread'], ['What if I faint', 'fortune'],
]);
table('neutral sentences raise no trap', (s) => ids(s).join(), [
  ['I always enjoy the weekend', ''], ['I will go to the shop', ''], ['I failed the exam', ''], ['My mum is in hospital', ''], ['I think it is raining', ''], ['We talked about the plan', ''], ['I have to go to work', ''],
]);
table('questions become statements', toStatement, [
  ['What if I fail?', 'I will fail.'], ['What if they hate me?', 'They hate me.'], ['What if he leaves me?', 'He will leave me.'], ['What if they all laugh at me?', 'They will all laugh at me.'],
  ['Why am I so stupid?', 'I am so stupid.'], ["Why can't I ever do anything right?", 'I can never do anything right.'], ['Why does everyone hate me?', 'Everyone hates me.'],
  ['Am I a bad mother?', 'I am a bad mother.'], ['Will I ever be happy?', 'I will never be happy.'], ["What's wrong with me?", 'There is something wrong with me.'],
  ['What if my boss fires me?', 'My boss will fire me.'], ['Who would ever love me?', 'Nobody would ever love me.'], ['What if something bad happens?', 'Something bad will happen.'], ['Why did he leave?', null],
]);
table('sentence form', (s) => classify(s).form, [
  ["I'm so anxious", 'feeling'], ['I feel really sad', 'feeling'], ['I failed the exam', 'fact'], ['What if I fail?', 'question'], ["I'll fail. Everyone will laugh.", 'several'],
  ['My boss hates me', 'mindread'], ['I should have known', 'rule'], ["I'm a failure", 'claim'], ['I feel like a failure', 'claim'],
]);
table('evidence kinds', (s) => grade(s).kind, [
  ['She said my report was clear', 'reported'], ['I passed the last two exams', 'observed'], ['I just feel it', 'feeling'], ['They think I am weird', 'guess'], ["I'll mess it up", 'prediction'],
  ["I'm useless", 'judgement'], ['Interviews are hard', 'general'], ['My friend called on Sunday', 'observed'], ['He replied within an hour', 'reported'],
]);
table('shoulds become wishes', softenShould, [
  ['I should be further ahead by now', 'I would like to be further ahead by now.'], ['I should have called her', 'I wish I had called her.'], ["I shouldn't have said that", 'I wish I hadn’t said that.'], ['People should be fair', 'I would like people to be fair.'],
]);
table('friend voice turns round', toFirstPerson, [
  ['You did your best with what you had', 'I did my best with what I had'], ["I'd tell them you are allowed to be tired", 'I am allowed to be tired'], ['People like you and you know it', 'People like me and I know it'], ["You did your best and I'm proud of you", 'I did my best'],
]);

const rec = (o = {}) => ({ situation: 'Team meeting at work, my boss looked at her phone while I spoke', thought: "My boss thinks I'm useless", beliefBefore: 85, traps: ['mindread', 'label'], emotions: [{ name: 'Anxious', before: 80 }], evidence: [], asked: [], ...o });

test('highlighting never changes the text', () => {
  for (const s of ["Everyone thinks I’m useless and I’ll never recover", 'Why am I such an idiot?', 'İstanbul everyone hates me'])
    assert.equal(markSpans(s, detectTraps(s)).map((x) => x.text).join(''), s);
  assert.equal(fold('İ’M').length, 3);
});
test('questions start with the case for, then balance, never repeat and run out', () => {
  const r = rec();
  const first = choose(r);
  assert.equal(first.side, 'for');
  let n = 0, q; const seen = new Set();
  while ((q = choose(r))) { assert.ok(!seen.has(q.id)); seen.add(q.id); r.asked.push(q.id); assert.ok(q.text && q.why && !/undefined/.test(q.text + q.why)); if (n++ > 80) assert.fail('endless'); }
  assert.ok(seen.size > 10);
  assert.equal(new Set(BANK.map((b) => b.id)).size, BANK.length);
});
test('the first question against targets the confirmed trap', () => {
  const r = rec({ asked: ['for-1'], evidence: [{ side: 'for', text: 'She looked at her phone', weight: 3 }] });
  assert.match(choose(r).id, /^mr-/);
});
test('every trap has a frame, a plan and questions', () => {
  for (const id of Object.keys(TRAPS)) {
    assert.ok(BANK.filter((b) => b.trap === id).length >= 2, id);
    const r = rec({ traps: [id], evidence: [{ side: 'against', text: 'she asked me to lead the next one', weight: 3 }] });
    assert.ok(compose(r).some((c) => c.id === 'trap-' + id), id);
    assert.ok(!/undefined|null/.test(JSON.stringify(compose(r))));
    assert.ok(suggest(r, 'against').length >= 2);
  }
});
test('verdicts', () => {
  const e = (side, weight) => ({ side, weight, text: 'x' });
  assert.equal(weigh([]).id, 'thin');
  assert.equal(weigh([e('for', 1), e('against', 3), e('against', 3)]).id, 'against');
  assert.equal(weigh([e('for', 3), e('against', 3)]).id, 'mixed');
  assert.equal(weigh([e('for', 3), e('for', 3), e('against', 1)]).id, 'supported');
});
test('a supported thought leads to problem solving, not to arguing it away', () => {
  const r = rec({ thought: 'I failed the course', traps: [], evidence: [{ side: 'for', text: 'I got 31 percent', weight: 3 }, { side: 'for', text: 'The portal says fail', weight: 3 }] });
  assert.equal(compose(r)[0].id, 'true-part');
  assert.ok(suggest(r, weigh(r.evidence).id)[0].solve);
});
test('review of a balanced thought', () => {
  const r = rec({ evidence: [{ side: 'for', text: 'She looked at her phone', weight: 3 }] });
  const has = (t, id) => review(t, r).some((n) => n.id === id);
  assert.ok(has('My first step is [one small step].', 'blank'));
  assert.ok(has('Everything will be fine', 'rosy'));
  assert.ok(has('She rates my work', 'one-sided'));
  assert.ok(has("My boss thinks I'm useless", 'same'));
  const good = compose(rec({ evidence: [{ side: 'for', text: 'She looked at her phone', weight: 3 }, { side: 'against', text: 'she asked me to lead the next one', weight: 3 }] }))[0];
  assert.equal(blanks(good.text).length, 0);
  assert.deepEqual(review(good.text, r), []);
});
test('feelings without a matching thought are pointed out', () => {
  assert.equal(emotionGaps([{ name: 'Guilty', before: 80 }], ['I will fail the exam'])[0].emotion, 'Guilty');
  assert.deepEqual(emotionGaps([{ name: 'Anxious', before: 80 }], ['I will fail the exam']), []);
  assert.deepEqual(emotionGaps([{ name: 'Guilty', before: 20 }], ['I will fail the exam']), []);
});
test('the downward arrow stops', () => {
  assert.ok(nextArrow(['They laughed']));
  assert.equal(nextArrow(['They laughed', "I'm a failure"]), null);
  assert.equal(nextArrow(['a', 'b', 'c', 'd']), null);
});
test('situation check', () => {
  assert.equal(checkSituation('She ignored me at the party last night')?.kind, 'judgement');
  assert.equal(checkSituation('She walked past me at the party and did not stop'), null);
});
test('outcome is honest when nothing moves', () => {
  assert.match(outcome({ beliefBefore: 80, beliefAfter: 78, emotions: [{ name: 'Sad', before: 80, after: 80 }] }).title, /hasn’t moved/);
  assert.match(outcome({ beliefBefore: 80, beliefAfter: 80, emotions: [{ name: 'Sad', before: 50, after: 80 }] }).title, /heavier/);
});
test('repeats, loops, due checks and insights', () => {
  assert.ok(repeats('She asked me to lead the meeting', [{ text: 'she asked me to lead the next meeting' }]));
  const now = Date.now(), d = (x) => now - x * 864e5;
  const rs = [1, 2, 3].map((x) => rec({ done: d(x), beliefAfter: 40, balanced: 'b', plan: { prediction: 'p', when: '2020-01-01', result: x === 1 ? undefined : 'no' } }));
  assert.equal(looping("my boss thinks I'm useless", rs).count, 3);
  assert.equal(looping('the car will break down', rs), null);
  assert.equal(due(rs).length, 1);
  const i = insights(rs);
  assert.ok(i.enough); assert.equal(i.beliefAfter, 40); assert.equal(i.traps[0].n, 3); assert.equal(i.predictions.not, 2);
});
test('sentence splitting', () => assert.deepEqual(splitSentences('I failed. They saw!\nI quit'), ['I failed.', 'They saw!', 'I quit']));
