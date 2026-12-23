// The six experiments. Each one is something to do; the explanation comes after.
import { h, btn, area, heavy, link, fill, add, uid } from './ui.js';
import * as store from './store.js';
import * as help from './help.js';
import { tidy, stripEnd } from './engine/text.js';
import { detectTraps, markSpans, TRAPS, TRAP_IDS } from './engine/traps.js';
import { grade, weigh, isSupported, WEIGHTS } from './engine/evidence.js';
import { compose } from './engine/balance.js';
import { suggest } from './engine/experiment.js';
import { feelingSays } from './engine/thought.js';
import { charge, defused, wordsChanged, xray, believe, deck, START } from './engine/lab.js';
import { LESSONS, MOMENTS, FEELS, CALM, SPOT, DEFUSE, TRY, BINS, SORT, CASES, WORRY } from './lessons.js';

export { LESSONS };
const L = () => store.data().learn;
export const isDone = (id) => L().done.includes(id);
export const nextLesson = () => LESSONS.find((l) => !isDone(l.id)) || null;
const FORMS = { question: 'a question', feeling: 'a feeling', several: 'more than one thought', rule: 'a rule', mindread: 'a guess about someone’s mind', prediction: 'a prediction', fact: 'something that happened', claim: 'a statement' };
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const show = (el) => { el.scrollIntoView({ block: 'nearest', behavior: quiet() ? 'auto' : 'smooth' }); };
const marked = (text, traps) => markSpans(text, traps).map((p) => (p.trap ? h('mark', { title: p.name }, p.text) : p.text));

export function lessonView(id, { go, own, openHelp }) {
  const i = Math.max(0, LESSONS.findIndex((l) => l.id === id));
  const l = LESSONS[i], after = LESSONS[i + 1];
  const end = h('div', { class: 'seen', 'aria-live': 'polite' });
  const finish = () => {
    if (end.firstChild) return;
    if (!isDone(l.id)) { L().done.push(l.id); store.save(); }
    add(end, [h('h2', {}, 'What you just saw'), h('p', {}, l.seen), h('p', { class: 'why' }, 'Read more: ', link(l.src[0], l.src[1])),
      h('div', { class: 'row' }, after ? btn(`Next: ${after.name.toLowerCase()}`, () => go('learn', after.id), 'btn main') : btn('Now test a thought of your own', own, 'btn main'), after && btn('All six', () => go('home'), 'btn quiet'))]);
    rail.querySelector('.on')?.classList.add('done');
  };
  const rail = h('nav', { class: 'steps', 'aria-label': 'Experiments' }, h('p', { class: 'steps-now' }, `Experiment ${i + 1} of ${LESSONS.length}`), h('div', { class: 'steps-bar', 'aria-hidden': 'true' }, h('i', { style: { width: ((i + 1) / LESSONS.length) * 100 + '%' } })),
    h('ol', {}, LESSONS.map((x, j) => h('li', { class: (j === i ? 'on ' : '') + (isDone(x.id) ? 'done' : '') }, j === i ? h('span', { class: 'step', 'aria-current': 'step' }, x.name) : btn(x.name, () => go('learn', x.id), 'step', isDone(x.id) ? { 'aria-label': x.name + ', done' } : {}))), h('li', {}, btn('Your own thought', own, 'step'))));
  return h('div', { class: 'work' }, rail, h('section', { class: 'panel lab' }, h('h1', { tabindex: -1 }, l.title), h('p', { class: 'lede' }, l.lead), VIEWS[l.id](finish, { openHelp }), end));
}

const VIEWS = {
  moment(finish) {
    let m = 0;
    const root = h('div', { class: 'lab-body' });
    const draw = () => {
      const M = MOMENTS[m]; let k = 0;
      const now = h('div', { class: 'now-card' }), log = h('ul', { class: 'pairs' }), more = h('div', { class: 'row' });
      const ask = () => {
        const x = M.thoughts[k];
        const reveal = (pick) => {
          const same = pick === x.feel;
          fill(now, heavy(x.t, 70, { size: 'big' }), h('p', {}, h('b', {}, same ? `${x.feel}. ` : `You said ${pick.toLowerCase()}. `), explain(x, pick, same)),
            h('p', { class: 'why' }, 'What often comes next: ' + x.then[0].toLowerCase() + x.then.slice(1)),
            btn(k < M.thoughts.length - 1 ? 'Next thought' : 'See them side by side', () => { k++; if (k < M.thoughts.length) ask(); else done(); }, 'btn'));
          now.querySelector('.btn').focus({ preventScroll: true });
          add(log, [h('li', {}, h('span', { class: 'p-t' }, x.t), h('b', {}, pick), h('span', { class: 'why' }, x.then))]);
        };
        fill(now, h('p', { class: 'why' }, `Thought ${k + 1} of ${M.thoughts.length}`), heavy(x.t, 70, { size: 'big' }), h('p', { class: 'label' }, 'If this went through your mind, what would you feel?'), h('div', { class: 'chips' }, FEELS.map((f) => h('button', { type: 'button', class: 'chip', onclick: () => reveal(f) }, f))));
        if (k) now.querySelector('.chip').focus({ preventScroll: true });
      };
      const done = () => { fill(now, h('p', {}, h('b', {}, 'One moment, four different evenings.'), ' Read down the list: the only thing that changed is the thought.')); log.classList.add('all'); finish(); if (m < MOMENTS.length - 1) add(more, [btn('Try another moment', () => { m++; draw(); root.querySelector('.chip').focus({ preventScroll: true }); show(root); }, 'btn quiet')]); };
      fill(root, h('p', { class: 'event' }, M.event), now, log, more);
      ask();
    };
    draw();
    return root;
  },

  traps(finish) {
    const root = h('div', { class: 'lab-body' }), card = h('div', { class: 'now-card' }), guide = h('div', { class: 'guide' });
    let queue = SPOT.filter((s) => !L().traps.includes(s.trap));
    if (!queue.length) queue = [...SPOT];
    const again = new Set();
    let got = new Set(L().traps);
    const drawGuide = (open) => fill(guide, h('h2', {}, `Your field guide, ${got.size} of 12`), h('ul', {}, TRAP_IDS.map((id) => h('li', {}, got.has(id) ? h('details', { open: open === id || null }, h('summary', {}, TRAPS[id].name), h('p', {}, TRAPS[id].plain), h('p', { class: 'why' }, 'Ask: ' + TRAPS[id].ask)) : h('span', { class: 'empty' }, 'Not found yet')))), got.size < 12 && btn('Show me all twelve', () => { got = new Set(TRAP_IDS); L().traps = [...TRAP_IDS]; store.save(); drawGuide(); finish(); }, 'text'));
    const next = (focus) => {
      const s = queue[0];
      if (!s) { fill(card, h('p', {}, h('b', {}, 'That’s all twelve.'), ' Open any of them below to see the question that loosens it.')); finish(); return; }
      const opts = [s.trap, ...s.not].sort((a, b) => TRAP_IDS.indexOf(a) - TRAP_IDS.indexOf(b));
      fill(card, again.has(s.trap) ? h('p', { class: 'why' }, 'This one again') : null, heavy(s.t, 70, { size: 'big' }), h('div', { class: 'cands' }, opts.map((id) => h('button', { type: 'button', class: 'cand', onclick: () => answer(s, id) }, h('b', {}, TRAPS[id].name), h('span', {}, TRAPS[id].plain)))));
      if (focus) card.querySelector('.cand').focus({ preventScroll: true });
    };
    const answer = (s, id) => {
      const right = id === s.trap, hit = detectTraps(s.t).filter((t) => t.id === s.trap);
      queue.shift();
      if (right) { got.add(s.trap); if (!L().traps.includes(s.trap)) L().traps.push(s.trap); store.save(); } else { queue.push(s); again.add(s.trap); }
      fill(card, heavy(s.t, 70, { size: 'big', parts: marked(s.t, hit) }),
        h('p', {}, h('b', {}, right ? `Yes, ${TRAPS[s.trap].name.toLowerCase()}. ` : `Look at the marked words. This is ${TRAPS[s.trap].name.toLowerCase()}. `), hit[0]?.hits[0].why + '.', right ? null : ' It will come round again.'),
        h('p', {}, 'The question that loosens it: ', h('b', {}, TRAPS[s.trap].ask)),
        btn(queue.length ? 'Next sentence' : 'Finish', () => next(true), 'btn'));
      card.querySelector('.btn').focus({ preventScroll: true });
      drawGuide(right ? s.trap : null);
    };
    next(); drawGuide();
    return fill(root, card, guide), root;
  },

  defuse(finish, { openHelp }) {
    const root = h('div', { class: 'lab-body' });
    let n = 0;
    const puzzle = () => {
      const lv = DEFUSE[n];
      const stage = h('div', { class: 'stage' }), notes = h('div', { class: 'notes', 'aria-live': 'polite' }), foot = h('div', { class: 'row' });
      const big = heavy(lv.t, 0, { size: 'big' });
      let val = lv.t, solved = false;
      const read = () => {
        const r = defused(val, lv), t = r.traps || [];
        const c = r.state === 'safety' ? 0 : charge(val);
        fill(big, r.state === 'safety' ? tidy(val) : marked(val, t)); big.setWeight(c);
        meter.textContent = String(c); bar.style.width = c + '%';
        fill(notes);
        if (r.state === 'safety') { add(notes, [help.strip('That sounds like more than an exercise. If it’s how you feel, please talk to someone now.', () => openHelp({ kind: r.kind }))]); }
        else if (r.state === 'solved') {
          const d = wordsChanged(lv.t, val);
          add(notes, [h('p', {}, h('b', {}, `Defused, ${d} ${d === 1 ? 'word' : 'words'} changed. `), 'It’s still about something unpleasant. It just stopped being bigger than what happened.')]);
          if (!solved) { solved = true; fill(foot, btn(n < DEFUSE.length - 1 ? 'Next sentence' : 'Finish', forward, 'btn'), btn('Start this one over', reset, 'btn quiet')); }
          return;
        } else add(notes, [r.note && h('p', { class: 'nudge' }, r.note), t.map((x) => h('p', { class: 'why' }, h('b', {}, x.name + ': '), x.hits[0].why + '.'))]);
        if (solved || !foot.firstChild) { solved = false; fill(foot, btn('Show one way to do it', () => { val = lv.one; input.value = val; input.dispatchEvent(new Event('input')); read(); }, 'btn quiet'), btn('Skip', forward, 'btn quiet')); }
      };
      const reset = () => { val = lv.t; input.value = val; read(); input.focus(); };
      const forward = () => { n++; if (n < DEFUSE.length) { puzzle(); root.querySelector('textarea').focus({ preventScroll: true }); } else { sandbox(); finish(); } };
      const meter = h('span', { class: 'num' }, '0'), bar = h('i');
      const box = area({ label: 'Change the words', value: lv.t, rows: 1, oninput: (v) => { val = v; read(); } });
      const input = box.querySelector('textarea');
      add(stage, [h('p', { class: 'why' }, `Sentence ${n + 1} of ${DEFUSE.length}. Keep it about ${lv.keep}.`), big, h('div', { class: 'charge' }, h('div', { class: 'slider-top' }, h('span', {}, 'How hard the wording pushes'), meter), h('div', { class: 'charge-bar', 'aria-hidden': 'true' }, bar))]);
      fill(root, stage, box, notes, foot);
      read();
    };
    const sandbox = () => {
      const out = h('div', { class: 'stage', 'aria-live': 'polite' }); let t;
      const run = (v) => {
        fill(out); if (tidy(v).length < 3) return;
        const r = xray(v);
        if (r.state === 'safety') return add(out, [help.strip('That sounds like more than an exercise. If it’s how you feel, please talk to someone now.', () => openHelp({ kind: r.kind }))]);
        const feels = r.traps.length || r.form === 'question' ? r.feelings.slice(0, 3) : [];
        add(out, [heavy(tidy(v), r.charge, { size: 'big', parts: marked(tidy(v), r.traps) }),
          h('dl', { class: 'xray' }, h('dt', {}, 'It reads as'), h('dd', {}, FORMS[r.form] + (r.rewrite ? `. Said plainly: “${stripEnd(r.rewrite)}”` : '')),
            h('dt', {}, 'Wording'), h('dd', {}, r.traps.length ? r.traps.map((x) => h('p', {}, h('b', {}, x.name + '. '), x.hits[0].why + '.')) : 'No trap found'),
            r.theme && [h('dt', {}, 'Underneath'), h('dd', {}, 'It seems to be about ' + r.theme.label)], feels.length ? [h('dt', {}, 'Often felt as'), h('dd', {}, feels.join(', '))] : null)]);
      };
      const box = area({ label: 'Now try any sentence', hint: 'Yours, a headline, a line from a film. Nothing here is saved.', rows: 1, value: TRY[0], oninput: (v) => { clearTimeout(t); t = setTimeout(() => run(v), 250); } });
      const input = box.querySelector('textarea');
      fill(root, h('p', {}, h('b', {}, 'All five done.'), ' The same rules can read anything you type.'), box, h('div', { class: 'chips' }, TRY.map((x) => h('button', { type: 'button', class: 'chip wrap', onclick: () => { input.value = x; input.dispatchEvent(new Event('input')); run(x); } }, x))), out, btn('Do the five again', () => { n = 0; puzzle(); }, 'text'));
      run(TRY[0]);
    };
    puzzle();
    return root;
  },

  sort(finish) {
    const root = h('div', { class: 'lab-body' }), card = h('div', { class: 'now-card' }), pile = h('div', { class: 'cols' }), scale = h('div', { class: 'verdict', 'aria-live': 'polite' });
    let k = 0; const placed = [];
    const drawPile = (weighed) => {
      const col = (side, title) => h('section', { class: 'col ' + side }, h('h2', {}, title), h('ul', { class: 'mini' }, placed.filter((c) => c.side === side).map((c) => h('li', { style: { 'font-weight': weighed ? String(300 + c.w * 140) : '500' } }, c.t, h('span', { class: 'why' }, weighed ? ' ' + WEIGHTS[c.w] : ' ' + BINS.find((b) => b.id === c.bin).name.toLowerCase())))), !placed.some((c) => c.side === side) && h('p', { class: 'empty' }, 'Nothing yet'));
      fill(pile, col('for', 'Supports it'), col('against', 'Doesn’t fit it'));
    };
    const tilt = (weighed) => {
      const sum = (s) => placed.filter((c) => c.side === s).reduce((a, c) => a + (weighed ? c.w : 1), 0);
      const f = sum('for'), a = sum('against');
      fill(scale, h('div', { class: 'seg big', role: 'group', 'aria-label': 'How to compare' }, h('button', { type: 'button', 'aria-pressed': String(!weighed), onclick: () => { tilt(false); drawPile(false); } }, 'Count them'), h('button', { type: 'button', 'aria-pressed': String(weighed), onclick: () => { tilt(true); drawPile(true); finish(); } }, 'Weigh them')),
        h('div', { class: 'tilt', role: 'img', 'aria-label': `Supports it ${f}, doesn’t fit it ${a}` }, h('i', { class: 'f', style: { 'flex-grow': String(f) } }), h('i', { class: 'a', style: { 'flex-grow': String(a) } })),
        h('p', {}, h('b', {}, weighed ? `By weight, ${f} to ${a}. ` : `By number, ${f} to ${a}. `), weighed ? 'Facts weigh 3, feelings and guesses weigh 1. Now the other side is ahead, just: one real complaint in March, and a neighbour who is otherwise friendly.' : 'It looks settled: twice as many reasons say she dislikes them. Now weigh them.'));
    };
    const ask = (focus) => {
      const c = SORT.cards[k];
      if (!c) { fill(card, h('p', {}, h('b', {}, 'All nine sorted.'))); drawPile(false); tilt(false); scale.querySelector('[aria-pressed=false]').focus({ preventScroll: true }); return; }
      fill(card, h('p', { class: 'why' }, `Reason ${k + 1} of ${SORT.cards.length}`), heavy(c.t, 55, { size: 'big mid' }), h('div', { class: 'cands three' }, BINS.map((b) => h('button', { type: 'button', class: 'cand', onclick: () => answer(c, b.id) }, h('b', {}, b.name)))));
      if (focus) card.querySelector('.cand').focus({ preventScroll: true });
    };
    const WHY = { fact: 'Someone else in the room could have seen or heard it.', feeling: 'It’s real, but it tells you about the person feeling it, not about the neighbour.', guess: 'Nobody has seen inside her head, or next week.' };
    const answer = (c, id) => {
      placed.push({ ...c, w: grade(c.t).weight }); k++;
      const name = BINS.find((b) => b.id === c.bin).name.toLowerCase().replace(/^it’s a /, 'a ').replace(/^it happened, or was said$/, 'something that happened or was said');
      fill(card, heavy(c.t, 55, { size: 'big mid' }), h('p', {}, h('b', {}, id === c.bin ? 'Yes. ' : `The rules call this ${name}. `), WHY[c.bin]), btn(k < SORT.cards.length ? 'Next reason' : 'See where that leaves it', () => ask(true), 'btn'));
      card.querySelector('.btn').focus({ preventScroll: true });
      drawPile(false);
    };
    ask(); drawPile(false);
    return fill(root, h('div', { class: 'quote' }, heavy(SORT.thought, 75, { size: 'small' })), card, pile, scale), root;
  },

  cases(finish) {
    const root = h('div', { class: 'lab-body' }); const seen = new Set();
    const on = Object.fromEntries(CASES.map((c) => [c.id, c.ev.map(() => true)]));
    const draw = (id, focus) => {
      const c = CASES.find((x) => x.id === id); seen.add(id);
      const cols = h('div', { class: 'cols' }), out = h('div', { class: 'verdict', 'aria-live': 'polite' });
      const drawCase = (key) => {
        const ev = c.ev.map(([side, text], i) => ({ side, text, weight: grade(text).weight, i, on: on[id][i] }));
        const live = ev.filter((e) => e.on), v = weigh(live), sum = v.for + v.against;
        const col = (side, title) => h('section', { class: 'col ' + side }, h('h2', {}, title), h('ul', {}, ev.filter((e) => e.side === side).map((e) => { const x = uid(); return h('li', { class: 'switch' + (e.on ? '' : ' off') }, h('input', { type: 'checkbox', id: x, 'data-i': e.i, checked: e.on, onchange: (q) => { on[id][e.i] = q.target.checked; drawCase(e.i); } }), h('label', { for: x }, e.text, h('span', { class: 'why' }, ' ' + WEIGHTS[e.weight]))); })));
        fill(cols, col('for', 'Supports it'), col('against', 'Doesn’t fit it'));
        const traps = detectTraps(c.thought).map((t) => t.id), r = { thought: c.thought, traps, evidence: live };
        const fair = v.id === 'thin' ? null : compose(r)[0], step = isSupported(v.id) ? suggest(r, v.id)[0] : null;
        fill(out, sum ? h('div', { class: 'tilt', role: 'img', 'aria-label': `Supports it ${v.for}, doesn’t fit it ${v.against}` }, h('i', { class: 'f', style: { 'flex-grow': String(v.for) } }), h('i', { class: 'a', style: { 'flex-grow': String(v.against) } })) : null,
          h('p', {}, h('b', {}, v.title.replace('What you wrote', 'The evidence').replace('what you wrote', 'the evidence') + '. '), v.id === 'thin' ? 'With so little to go on, the fair answer is “I don’t know yet”.' : v.body),
          fair && h('div', { class: 'fair-now' }, h('p', { class: 'why' }, `A fair version for ${c.who}, built only from what is switched on`), heavy(fair.text, 60, { size: 'small' })),
          step && h('p', {}, h('b', {}, 'So the next step changes: ' + step.title.toLowerCase() + '. '), step.how));
        if (key != null) cols.querySelector(`[data-i="${key}"]`)?.focus({ preventScroll: true });
      };
      drawCase();
      fill(root, h('div', { class: 'chips', role: 'group', 'aria-label': 'People' }, CASES.map((x) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(x.id === id), onclick: () => draw(x.id, true) }, x.who))), heavy(c.thought, 80, { size: 'big' }), h('p', {}, c.try), cols, out);
      if (focus) root.querySelector('.chip[aria-pressed=true]').focus({ preventScroll: true });
      if (seen.size === CASES.length) finish();
      else add(root, [btn(`Next: ${CASES.find((x) => !seen.has(x.id)).who}`, () => { draw(CASES.find((x) => !seen.has(x.id)).id, true); show(root); }, 'btn quiet')]);
    };
    draw(CASES[0].id);
    return root;
  },

  avoid(finish) {
    const root = h('div', { class: 'lab-body' });
    const start = (focus) => {
      const cards = deck(), days = [], says = []; let fine = 0, bad = 0, av = 0;
      const big = heavy(WORRY.thought, START, { size: 'big' }), num = h('span', { class: 'num big' }, String(START)), msg = h('p', { class: 'day-msg', role: 'status' }, 'Day 1. The worry says it will go badly nine times out of ten.'), chart = h('div'), acts = h('div', { class: 'row' });
      const day = (tried) => {
        const res = tried ? cards.pop() : 'avoid';
        days.push(res);
        const say = res === 'avoid' ? WORRY.avoid[av++ % WORRY.avoid.length] : res === 'bad' ? WORRY.bad[bad++ % WORRY.bad.length] : WORRY.fine[fine++ % WORRY.fine.length];
        says.push(say);
        const b = believe(days); big.setWeight(b); num.textContent = String(b);
        msg.textContent = `Day ${days.length}. ${say}`;
        fill(chart, plot(days, says));
        if (days.length === 10) end(b);
      };
      const end = (b) => {
        const tries = fine + bad;
        fill(acts, btn('Run ten more days, differently', () => start(true), 'btn quiet'));
        add(msg, [h('span', { class: 'sum' }, tries ? ` You spoke up ${tries} ${tries === 1 ? 'time' : 'times'}. It went badly ${bad === 0 ? 'none of those times' : bad === 1 ? 'once' : 'twice'}. The belief went from ${START} to ${b}.` : ` Ten quiet days, and the belief is still ${b}. It never got the chance to be wrong.`)]);
        acts.firstChild.focus({ preventScroll: true });
        finish();
      };
      fill(acts, btn('Stay quiet', () => day(false), 'btn quiet'), btn('Speak up', () => day(true), 'btn'));
      fill(chart, plot(days, says));
      fill(root, big, h('p', { class: 'belief' }, 'Belief ', num), msg, acts, chart, h('p', { class: 'why' }, 'This is a simple model with made-up numbers: speaking up goes badly on two days out of ten, and each try counts as one piece of evidence. Real worries don’t follow a formula. Some things are avoided for good reason, and nobody should test a fear by walking into real danger.'));
      if (focus) { acts.firstChild.focus({ preventScroll: true }); show(root); }
    };
    start();
    return root;
  },
};

function explain(x, pick, same) {
  if (x.feel === CALM) return same ? 'This thought carries no threat, loss or blame, so there is little to feel.' : 'That can happen, especially on a rough day. This thought doesn’t carry a threat, a loss or blame, so many people would feel little.';
  return same ? `That feeling ${feelingSays(x.feel)}.` : `People differ, and that’s a fair answer. The usual match here is ${x.feel.toLowerCase()}, which ${feelingSays(x.feel)}.`;
}

// One line: belief by day. The dashed line is what ten quiet days would do.
function plot(days, says) {
  const small = innerWidth < 640, W = small ? 340 : 640, H = small ? 210 : 230, l = 34, r = small ? 8 : 16, t = 26, b = 30, gap = (W - l - r) / 10;
  const x = (d) => l + (d / 10) * (W - l - r), y = (v) => t + (1 - v / 100) * (H - t - b);
  const pts = [START, ...days.map((_, i) => believe(days.slice(0, i + 1)))];
  const NS = 'http://www.w3.org/2000/svg';
  const s = (tag, a, txt) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; return e; };
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plot', role: 'img', 'aria-label': `Belief by day: ${pts.join(', ')}` });
  for (const v of [0, 50, 100]) svg.append(s('line', { x1: l, x2: W - r, y1: y(v), y2: y(v), class: 'grid' }), s('text', { x: l - 8, y: y(v) + 4, class: 'tick', 'text-anchor': 'end' }, v));
  for (const d of [0, 5, 10]) svg.append(s('text', { x: x(d), y: H - 8, class: 'tick', 'text-anchor': d === 10 ? 'end' : 'middle' }, d ? `Day ${d}` : 'Start'));
  svg.append(s('line', { x1: x(0), x2: x(10), y1: y(START), y2: y(START), class: 'ref' }));
  if (pts.length > 1) svg.append(s('polyline', { points: pts.map((v, i) => `${x(i)},${y(v)}`).join(' '), class: 'line-me' }));
  const tip = h('p', { class: 'why tip' }, days.length ? 'Point at or tap a day to see what happened.' : 'Your ten days will be drawn here.');
  pts.forEach((v, i) => {
    const kind = i ? days[i - 1] : 'start';
    const g = s('g', { class: 'pt ' + kind });
    g.append(s('circle', { cx: x(i), cy: y(v), r: 6 }), s('rect', { x: x(i) - gap / 2, y: t - 10, width: gap, height: H - t - b + 20, fill: 'transparent' }));
    const tell = () => { tip.textContent = i ? `Day ${i}: ${says[i - 1]} Belief ${v}.` : `Start: belief ${v}.`; };
    g.addEventListener('pointerenter', tell); g.addEventListener('click', tell);
    svg.append(g);
  });
  if (pts.length > 1 && Math.abs(pts.at(-1) - START) > 12) svg.append(s('text', { x: Math.min(x(pts.length - 1) + 12, W - r), y: y(pts.at(-1)) + (pts.length > 10 ? 24 : 5), class: 'me', 'text-anchor': pts.length > 10 ? 'end' : 'start' }, `You, ${pts.at(-1)}`));
  return h('figure', { class: 'chart' }, h('figcaption', { class: 'label' }, 'How strongly the worry is believed, day by day'), svg, h('p', { class: 'keys' }, h('span', { class: 'k fine' }, 'Spoke up'), h('span', { class: 'k bad' }, 'Spoke up, went badly'), h('span', { class: 'k avoid' }, 'Stayed quiet'), h('span', { class: 'k ref' }, `Quiet every day, still ${START}`)), tip,
    days.length === 10 && h('details', { class: 'deeper' }, h('summary', {}, 'See the days as a table'), h('table', {}, h('thead', {}, h('tr', {}, ['Day', 'What happened', 'Belief'].map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, days.map((_, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, says[i]), h('td', {}, pts[i + 1])))))));
}
