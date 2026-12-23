import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOMENTS, SPOT, DEFUSE, SORT, BINS, CASES, LESSONS, WORRY, TRY, CALM, FEELS } from '../src/lessons.js';
import { feelingsFor, charge, defused, wordsChanged, xray, believe, deck, START } from '../src/engine/lab.js';
import { detectTraps, TRAP_IDS, TRAPS } from '../src/engine/traps.js';
import { grade, weigh } from '../src/engine/evidence.js';
import { compose } from '../src/engine/balance.js';
import { scan } from '../src/engine/safety.js';
import { feelingSays } from '../src/engine/thought.js';

const none = (list) => assert.deepEqual(list, []);

test('each thought in a moment brings the feeling it is paired with', () => {
  none(MOMENTS.flatMap((m) => m.thoughts).filter((x) => x.feel !== CALM && !feelingsFor(x.t).includes(x.feel)).map((x) => `${x.t} ${x.feel} ${feelingsFor(x.t)}`));
  none(MOMENTS.flatMap((m) => m.thoughts).filter((x) => x.feel === CALM && detectTraps(x.t).length).map((x) => x.t));
  for (const m of MOMENTS) assert.equal(new Set(m.thoughts.map((x) => x.feel)).size, 4);
  for (const f of FEELS) if (f !== CALM) assert.ok(feelingSays(f), f);
});
test('spotting: the answer is detected and the wrong options are not', () => {
  assert.deepEqual(SPOT.map((s) => s.trap).sort(), [...TRAP_IDS].sort());
  none(SPOT.flatMap((s) => { const got = detectTraps(s.t).map((x) => x.id); const bad = []; if (!got.includes(s.trap)) bad.push(`${s.t} misses ${s.trap}, got ${got}`); for (const n of s.not) if (got.includes(n)) bad.push(`${s.t} also has ${n}`); return bad; }));
});
test('defusing: every puzzle starts charged and has a clean answer', () => {
  for (const l of DEFUSE) {
    assert.equal(defused(l.t, l).state, 'charged', l.t);
    assert.ok(charge(l.t) > 35, `${l.t} ${charge(l.t)}`);
    assert.equal(defused(l.one, l).state, 'solved', `${l.one} ${JSON.stringify(defused(l.one, l))}`);
    assert.equal(charge(l.one), 0);
  }
  const l = DEFUSE[1];
  assert.equal(defused('The weather is nice today', l).state, 'drifted');
  assert.equal(defused('My friends are perfect', l).state, 'rosy');
  assert.equal(defused('Do my friends like me?', l).state, 'question');
  assert.equal(defused('My friends', l).state, 'short');
  assert.equal(defused('My friends would be better off without me', l).state, 'safety');
});
test('word distance', () => {
  assert.equal(wordsChanged('I always mess everything up.', 'I always mess everything up'), 0);
  assert.equal(wordsChanged('I always mess everything up', 'I sometimes mess things up'), 2);
  assert.equal(wordsChanged('a b c', 'a c'), 1);
  assert.equal(wordsChanged('', 'a b'), 2);
});
test('sorting: the engine agrees with every bin, and weighing reverses counting', () => {
  none(SORT.cards.filter((c) => !BINS.find((b) => b.id === c.bin).kinds.includes(grade(c.t).kind)).map((c) => `${c.t} ${grade(c.t).kind}`));
  const ev = SORT.cards.map((c) => ({ ...c, text: c.t, weight: grade(c.t).weight }));
  const v = weigh(ev), n = (s) => ev.filter((e) => e.side === s).length;
  assert.ok(n('for') > n('against'));
  assert.ok(v.against > v.for, `${v.for} ${v.against}`);
});
test('cases: one falls, one stands, one is open', () => {
  const verdict = (c) => weigh(c.ev.map(([side, text]) => ({ side, text, weight: grade(text).weight }))).id;
  assert.deepEqual(CASES.map(verdict), ['leans-against', 'leans-for', 'mixed']);
  for (const c of CASES) for (const k of compose({ thought: c.thought, traps: detectTraps(c.thought).map((t) => t.id), evidence: c.ev.map(([side, text]) => ({ side, text, weight: grade(text).weight })) })) assert.ok(!/undefined|null/.test(k.text));
});
test('the worry model: avoiding changes nothing, trying moves towards what happens', () => {
  assert.equal(believe([]), START);
  assert.equal(believe(Array(10).fill('avoid')), START);
  assert.ok(believe(['fine']) < START);
  assert.ok(believe(['bad']) > START);
  const all = deck(() => .3);
  assert.equal(all.filter((x) => x === 'bad').length, 2); assert.equal(all.length, 10);
  assert.ok(believe(all) < 50);
});
test('no example line sets off the safety check', () => {
  const lines = [...MOMENTS.flatMap((m) => [m.event, ...m.thoughts.flatMap((x) => [x.t, x.then])]), ...SPOT.map((s) => s.t), ...DEFUSE.flatMap((d) => [d.t, d.one]), ...TRY, ...SORT.cards.map((c) => c.t), ...CASES.flatMap((c) => [c.thought, ...c.ev.map((e) => e[1])]), WORRY.thought];
  none(lines.filter((l) => scan(l).level !== 'none').map((l) => `${l} ${scan(l).kind} ${scan(l).matches[0].id}`));
});
test('the sandbox refuses to take apart a crisis', () => {
  assert.equal(xray('I want to die').state, 'safety');
  assert.equal(xray('What if they all laugh at me?').rewrite, 'They will all laugh at me.');
  assert.equal(xray('I got a B in maths.').traps.length, 0);
});
test('lessons are complete', () => { assert.equal(LESSONS.length, 6); for (const l of LESSONS) assert.ok(l.title && l.lead && l.seen && l.src[1].startsWith('https://')); assert.equal(Object.keys(TRAPS).length, 12); });

test('tapping through every part of a sentence takes the weight out, and nothing less does', () => {
  for (const lv of DEFUSE) {
    const say = (pick) => lv.swap.map((p) => (typeof p === 'string' ? p : p[pick(p)])).join('');
    assert.equal(say(() => 0), lv.t);
    assert.equal(defused(say((p) => p.length - 1), lv).state, 'solved', lv.t);
    lv.swap.forEach((p, i) => { if (typeof p !== 'string') assert.notEqual(defused(lv.swap.map((q, j) => (typeof q === 'string' ? q : i === j ? q[0] : q.at(-1))).join(''), lv).state, 'solved', lv.t); });
  }
});
