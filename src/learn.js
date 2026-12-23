// The six experiments. Each one is a picture you change; the words come after.
import { h, btn, nowYouKnow, area, heavy, link, fill, add, uid } from './ui.js';
import * as store from './store.js';
import * as help from './help.js';
import { tidy, stripEnd } from './engine/text.js';
import { detectTraps, markSpans, TRAPS, TRAP_IDS } from './engine/traps.js';
import { grade, weigh, WEIGHTS } from './engine/evidence.js';
import { compose } from './engine/balance.js';
import { feelingSays } from './engine/thought.js';
import { charge, defused, wordsChanged, xray, believe, deck, START } from './engine/lab.js';
import { LESSONS, MOMENTS, FEELS, CALM, SPOT, DEFUSE, TRY, BINS, SORT, CASES, WORRY } from './lessons.js';
import { scene, facePic, trapPic, carry, balance, kindPic, kindOf, roadPic, shadowStage, dayPic, thumb, calmly } from './pictures.js';

export { LESSONS };
const L = () => store.data().learn;
export const isDone = (id) => L().done.includes(id);
export const nextLesson = () => LESSONS.find((l) => !isDone(l.id)) || null;
const show = (el) => { el.scrollIntoView({ block: 'nearest', behavior: calmly() ? 'auto' : 'smooth' }); };
const focus = (el) => el?.focus({ preventScroll: true });
export const marked = (text, traps) => markSpans(text, traps).map((p) => (p.trap ? h('mark', { title: p.name }, p.text) : p.text));
const bubble = (text, w = 60, size = 'big') => h('div', { class: 'bubble' }, heavy(text, w, { size }));

export function lessonView(id, { go, own, openHelp }) {
  const i = Math.max(0, LESSONS.findIndex((l) => l.id === id));
  const l = LESSONS[i], after = LESSONS[i + 1];
  const end = h('div', { class: 'seen', 'aria-live': 'polite' });
  const onward = (label, pic, f) => h('button', { type: 'button', class: 'onward', onclick: f }, thumb(pic), h('span', {}, label));
  const finish = () => {
    if (end.firstChild) return;
    if (!isDone(l.id)) { L().done.push(l.id); store.save(); }
    add(end, [h('h2', {}, l.seen),
      h('details', { class: 'deeper' }, h('summary', {}, 'Why'), h('p', {}, l.more), h('p', { class: 'why' }, link(l.src[0], l.src[1]))),
      after ? onward(`Next: ${after.name.toLowerCase()}`, after.id, () => go('learn', after.id)) : onward('Now test a thought of your own', 'own', own), !after && nowYouKnow()]);
    reel.querySelector('[aria-current]')?.classList.add('done');
  };
  const reel = h('nav', { class: 'reel', 'aria-label': 'Experiments' }, LESSONS.map((x, j) => h('button', { type: 'button', class: isDone(x.id) ? 'done' : '', title: x.name, 'aria-label': x.name + (isDone(x.id) ? ', done' : ''), 'aria-current': j === i ? 'step' : null, onclick: () => j !== i && go('learn', x.id) }, thumb(x.id))));
  return h('div', { class: 'lab' }, reel, h('div', { class: 'lab-top' }, h('h1', { tabindex: -1 }, l.title), h('p', { class: 'lede' }, l.lead)), VIEWS[l.id](finish, { openHelp }), end);
}

const VIEWS = {
  // Pick a face; the street, the light and the body follow the thought.
  moment(finish) {
    let m = 0;
    const root = h('div', { class: 'lab-body' });
    const draw = () => {
      const M = MOMENTS[m], picks = []; let k = 0;
      const world = scene(M.set, null, M.event), says = h('div'), side = h('div', { class: 'side', 'aria-live': 'polite' });
      const ask = () => {
        const x = M.thoughts[k];
        world.feel(null); fill(says, bubble(x.t, 65));
        fill(side, h('p', { class: 'dots', 'aria-label': `Thought ${k + 1} of ${M.thoughts.length}` }, M.thoughts.map((_, j) => h('i', { class: j <= k ? 'on' : '' }))),
          h('div', { class: 'faces' }, FEELS.map((f) => h('button', { type: 'button', class: 'face-btn', onclick: () => reveal(f) }, facePic(f), h('span', {}, f)))));
        if (k) focus(side.querySelector('.face-btn'));
      };
      const reveal = (pick) => {
        const x = M.thoughts[k]; picks.push(pick); world.feel(pick);
        fill(side, h('div', { class: 'picked' }, facePic(pick), h('b', {}, pick)), h('p', { class: 'big-line' }, x.then), h('p', { class: 'why' }, explain(x, pick)),
          btn(k < M.thoughts.length - 1 ? 'Next thought' : 'See all four', () => { k++; if (k < M.thoughts.length) ask(); else done(); }, 'btn main'));
        focus(side.querySelector('.btn'));
      };
      const done = () => {
        fill(root, h('div', { class: 'comic' }, M.thoughts.map((x, j) => h('figure', {}, bubble(x.t, 65, 'small'), scene(M.set, picks[j]), h('figcaption', {}, h('b', {}, picks[j] + '. '), x.then)))),
          m < MOMENTS.length - 1 && btn('Try another moment', () => { m++; draw(); focus(root.querySelector('.face-btn')); root.scrollIntoView({ block: 'start' }); }, 'btn quiet'));
        finish(); show(root);
      };
      fill(root, h('p', { class: 'event' }, M.event), h('div', { class: 'duo' }, h('div', { class: 'talk' }, says, world), side));
      ask();
    };
    draw();
    return root;
  },

  // Three pictures, one sentence. A wrong guess comes round again.
  traps(finish) {
    const root = h('div', { class: 'lab-body' }), card = h('div', { class: 'spot', 'aria-live': 'polite' }), guide = h('div', { class: 'guide' });
    let queue = SPOT.filter((s) => !L().traps.includes(s.trap));
    if (!queue.length) queue = [...SPOT];
    let got = new Set(L().traps), open = null;
    const drawGuide = () => {
      const T = open && TRAPS[open];
      fill(guide, h('div', { class: 'guide-top' }, h('h2', {}, `${got.size} of 12 found`), got.size < 12 && btn('Show me all twelve', () => { got = new Set(TRAP_IDS); L().traps = [...TRAP_IDS]; store.save(); open = TRAP_IDS[0]; drawGuide(); finish(); }, 'text')),
        h('div', { class: 'tiles' }, TRAP_IDS.map((id) => (got.has(id) ? h('button', { type: 'button', class: 'tile', 'data-id': id, 'aria-pressed': String(open === id), 'aria-label': TRAPS[id].name, title: TRAPS[id].name, onclick: () => { open = id; drawGuide(); focus(guide.querySelector(`[data-id="${id}"]`)); } }, trapPic(id)) : h('span', { class: 'tile hidden', 'aria-hidden': 'true' }, trapPic(id, false))))),
        T && h('div', { class: 'told', 'aria-live': 'polite' }, h('b', {}, T.name), h('p', {}, T.plain), h('p', { class: 'ask' }, T.ask)));
    };
    const next = (f) => {
      const s = queue[0];
      if (!s) { card.remove(); finish(); return; }
      const opts = [s.trap, ...s.not].sort((a, b) => TRAP_IDS.indexOf(a) - TRAP_IDS.indexOf(b));
      fill(card, heavy(s.t, 70, { size: 'big' }), h('div', { class: 'three' }, opts.map((id) => h('button', { type: 'button', class: 'trap-btn', 'data-id': id, onclick: () => answer(s, id) }, trapPic(id), h('span', {}, TRAPS[id].name)))));
      if (f) focus(card.querySelector('.trap-btn'));
    };
    const answer = (s, id) => {
      const right = id === s.trap, hit = detectTraps(s.t).filter((t) => t.id === s.trap);
      queue.shift();
      if (right) { got.add(s.trap); open = s.trap; if (!L().traps.includes(s.trap)) L().traps.push(s.trap); store.save(); } else queue.push(s);
      fill(card, heavy(s.t, 70, { size: 'big', parts: marked(s.t, hit) }),
        h('div', { class: 'answer' }, trapPic(s.trap), h('div', {}, h('p', { class: 'big-line' }, right ? `Yes. ${TRAPS[s.trap].name}.` : `Not quite. This is ${TRAPS[s.trap].name.toLowerCase()}.`), h('p', {}, hit[0]?.hits[0].why + '.'), btn(queue.length ? 'Next sentence' : 'Finish', () => next(true), 'btn main'))));
      focus(card.querySelector('.btn'));
      drawGuide();
    };
    next(); drawGuide();
    return fill(root, card, guide), root;
  },

  // Someone is holding the sentence up. Tap the heavy words until they can stand.
  defuse(finish, { openHelp }) {
    const root = h('div', { class: 'lab-body' });
    let n = 0;
    const danger = (r) => help.strip('That sounds like more than an exercise. If it’s how you feel, please talk to someone now.', () => openHelp({ kind: r.kind }));
    const puzzle = () => {
      const lv = DEFUSE[n], at = lv.swap.map(() => 0);
      const words = heavy('', 0, { size: 'big' }), hold = carry(words, charge(lv.t));
      const notes = h('div', { class: 'notes', 'aria-live': 'polite' }), foot = h('div', { class: 'row' });
      let val = lv.t, typed = false;
      const spoken = () => lv.swap.map((p, i) => (typeof p === 'string' ? p : p[at[i]])).join('');
      const read = () => {
        const r = defused(val, lv), safe = r.state !== 'safety';
        if (typed) fill(words, safe ? marked(val, r.traps || []) : tidy(val) || '…');
        else fill(words, lv.swap.map((p, i) => (typeof p === 'string' ? p : h('button', { type: 'button', class: 'swap' + (at[i] === p.length - 1 ? ' plain' : ''), 'data-i': i, title: 'Change these words', onclick: () => { at[i] = (at[i] + 1) % p.length; val = spoken(); read(); focus(words.querySelector(`[data-i="${i}"]`)); } }, p[at[i]]))));
        const c = safe ? charge(val) : 0; hold.set(r.state === 'solved' ? 6 : c); hold.classList.toggle('free', r.state === 'solved');
        fill(notes, !safe ? danger(r) : r.state === 'solved' ? h('p', { class: 'big-line' }, 'Light enough to carry.', typed ? ` ${wordsChanged(lv.t, val)} words changed.` : '') : typed && r.note ? h('p', { class: 'nudge' }, r.note) : h('p', { class: 'why' }, (r.traps || []).map((x) => x.hits[0].why).slice(0, 2).join('. ') + '.'));
        fill(foot, r.state === 'solved' ? btn(n < DEFUSE.length - 1 ? 'Next sentence' : 'Finish', forward, 'btn main') : btn('Skip', forward, 'btn quiet'));
      };
      const forward = () => { n++; if (n < DEFUSE.length) { puzzle(); focus(root.querySelector('.swap')); } else { sandbox(); finish(); } };
      const box = area({ label: `Keep it about ${lv.keep}`, value: lv.t, rows: 1, oninput: (v) => { val = v; typed = true; read(); } });
      fill(root, h('div', { class: 'poster lilac' }, h('p', { class: 'dots', 'aria-label': `Sentence ${n + 1} of ${DEFUSE.length}` }, DEFUSE.map((_, j) => h('i', { class: j <= n ? 'on' : '' }))), hold), notes, foot,
        h('details', { class: 'deeper' }, h('summary', {}, 'Write it your own way'), box));
      read();
    };
    const sandbox = () => {
      const words = heavy(TRY[0], 0, { size: 'big' }), hold = carry(words, 0), out = h('div', { class: 'finds', 'aria-live': 'polite' }); let t;
      const run = (v) => {
        fill(out); const text = tidy(v);
        if (text.length < 3) { fill(words, '…'); hold.set(0); return; }
        const r = xray(v);
        if (r.state === 'safety') { fill(words, text); hold.set(0); add(out, danger(r)); return; }
        fill(words, marked(text, r.traps)); hold.set(r.charge);
        const feels = r.traps.length || r.form === 'question' ? r.feelings.slice(0, 3) : [];
        add(out, [r.traps.map((x) => h('figure', { class: 'find' }, trapPic(x.id), h('figcaption', {}, h('b', {}, x.name), h('span', {}, x.hits[0].why + '.')))), !r.traps.length && h('p', { class: 'big-line' }, 'Nothing pushing here.'),
          feels.length ? h('figure', { class: 'find' }, h('div', { class: 'mini-faces' }, feels.map((f) => facePic(f))), h('figcaption', {}, h('b', {}, 'Often felt as'), h('span', {}, feels.join(', ').toLowerCase() + '.'))) : null,
          r.rewrite && h('p', { class: 'why' }, `Said plainly: “${stripEnd(r.rewrite)}”`)]);
      };
      const box = area({ label: 'Now try any sentence', hint: 'A headline, a line from a film, your own. Nothing here is saved.', rows: 1, value: TRY[0], oninput: (v) => { clearTimeout(t); t = setTimeout(() => run(v), 250); } });
      const input = box.querySelector('textarea');
      fill(root, h('div', { class: 'poster lilac' }, hold), box, h('div', { class: 'chips' }, TRY.map((x) => h('button', { type: 'button', class: 'chip wrap', onclick: () => { input.value = x; input.dispatchEvent(new Event('input')); clearTimeout(t); run(x); } }, x))), out, btn('Do the five again', () => { n = 0; puzzle(); }, 'text'));
      run(TRY[0]);
    };
    puzzle();
    return root;
  },

  // Nine blocks on a balance. Counting tips it one way, weighing the other.
  sort(finish) {
    const root = h('div', { class: 'lab-body' }), card = h('div', { class: 'side', 'aria-live': 'polite' }), scale = balance(), tally = h('div', { class: 'tally' });
    let k = 0; const placed = [];
    const drop = (mode) => { const [f, a] = scale.set(placed, mode); fill(tally, h('b', { class: 'for' }, String(f)), h('span', { class: 'for' }, 'Supports it'), h('span', { class: 'against' }, 'Doesn’t fit it'), h('b', { class: 'against' }, String(a))); };
    const WHY = { fact: 'Someone else could have seen or heard it.', feeling: 'It’s real, but it’s about the person feeling it.', guess: 'Nobody can see inside her head, or next week.' };
    const bin = (c, note) => {
      fill(card, note || null, h('p', { class: 'dots', 'aria-label': `Reason ${k + 1} of ${SORT.cards.length}` }, SORT.cards.map((_, j) => h('i', { class: j <= k ? 'on' : '' }))), heavy(c.t, 55, { size: 'big mid' }),
        h('div', { class: 'three' }, BINS.map((b) => h('button', { type: 'button', class: 'kind-btn', onclick: () => answer(c, b.id) }, kindPic(b.id), h('span', {}, b.name)))));
    };
    const ask = (f) => { const c = SORT.cards[k]; if (!c) return end(); bin(c); if (f) focus(card.querySelector('.kind-btn')); };
    const answer = (c, id) => {
      placed.push({ id: k, side: c.side, w: grade(c.t).weight, k: c.bin, text: c.t }); k++; drop('count');
      if (id === c.bin) return ask(true);
      fill(card, heavy(c.t, 55, { size: 'big mid' }), h('div', { class: 'answer' }, kindPic(c.bin), h('div', {}, h('p', { class: 'big-line' }, BINS.find((b) => b.id === c.bin).name + '.'), h('p', {}, WHY[c.bin]))), btn('Next reason', () => ask(true), 'btn main'));
      focus(card.querySelector('.btn'));
    };
    const end = () => {
      const pick = (mode) => { drop(mode); fill(card, h('div', { class: 'two', role: 'group', 'aria-label': 'How to compare' }, h('button', { type: 'button', class: 'big-btn', 'aria-pressed': String(mode === 'count'), onclick: () => pick('count') }, 'Count them'), h('button', { type: 'button', class: 'big-btn', 'aria-pressed': String(mode === 'weigh'), onclick: () => { pick('weigh'); finish(); } }, 'Weigh them')),
        h('p', { class: 'big-line' }, mode === 'count' ? '6 to 3. She must dislike them.' : '8 to 9. One real complaint, and a neighbour who is otherwise friendly.'), h('p', { class: 'why' }, mode === 'count' ? 'Every reason counts the same.' : 'Facts weigh 3. Feelings and guesses weigh 1.'),
        h('details', { class: 'deeper' }, h('summary', {}, 'See all nine'), h('ul', { class: 'nine' }, placed.map((c) => h('li', { class: c.side }, kindPic(c.k), c.text))))); focus(card.querySelector(`[aria-pressed=${mode === 'count' ? 'false' : 'true'}]`)); };
      pick('count');
    };
    ask(); drop('count');
    return fill(root, h('div', { class: 'duo' }, h('div', { class: 'weighing' }, heavy(SORT.thought, 75, { size: 'mid-line' }), scale, tally), card)), root;
  },

  // Three people. Lift evidence off and the road ahead changes.
  cases(finish) {
    const root = h('div', { class: 'lab-body' }), seen = new Set();
    const on = Object.fromEntries(CASES.map((c) => [c.id, c.ev.map(() => true)]));
    const ROADS = [['go', 'Let it go'], ['plan', 'Make a plan'], ['find', 'Find out']];
    const draw = (id, f) => {
      const c = CASES.find((x) => x.id === id); seen.add(id);
      const scale = balance({ onpick: (i) => flip(i) }), cols = h('div', { class: 'cols tight' }), out = h('div', { class: 'ways', 'aria-live': 'polite' });
      const flip = (i) => { on[id][i] = !on[id][i]; weighUp(); };
      const ev = c.ev.map(([side, text], i) => { const gr = grade(text); return { i, id: i, side, text, weight: gr.weight, w: gr.weight, k: kindOf(gr.kind) }; });
      const boxes = ev.map((e) => { const x = uid(); const input = h('input', { type: 'checkbox', id: x, checked: on[id][e.i], onchange: () => flip(e.i) }); return h('li', { class: 'switch' }, input, h('label', { for: x }, kindPic(e.k), h('span', {}, e.text))); });
      const col = (side, title) => h('section', { class: 'col ' + side }, h('h2', {}, title), h('ul', {}, ev.filter((e) => e.side === side).map((e) => boxes[e.i])));
      fill(cols, col('for', 'Supports it'), col('against', 'Doesn’t fit it'));
      const weighUp = () => {
        const live = ev.filter((e) => on[id][e.i]), v = weigh(live);
        ev.forEach((e) => { boxes[e.i].classList.toggle('off', !on[id][e.i]); boxes[e.i].querySelector('input').checked = on[id][e.i]; });
        scale.set(live);
        const way = /against/.test(v.id) ? 'go' : /for|supported/.test(v.id) ? 'plan' : 'find';
        const fair = v.id === 'thin' ? null : compose({ thought: c.thought, traps: detectTraps(c.thought).map((t) => t.id), evidence: live })[0];
        fill(out, h('div', { class: 'roads' }, ROADS.map(([k, name]) => h('figure', { class: k === way ? 'on' : '', 'data-way': k }, roadPic(k), h('figcaption', {}, name, k === way ? h('span', { class: 'sr' }, ', this one now') : null)))),
          heavy(fair ? fair.text : 'I don’t know yet.', 60, { size: 'small' }));
      };
      const nextUp = CASES.find((x) => !seen.has(x.id));
      fill(root, h('div', { class: 'people', role: 'group', 'aria-label': 'People' }, CASES.map((x) => h('button', { type: 'button', class: 'person-btn', 'aria-pressed': String(x.id === id), onclick: () => draw(x.id, true) }, facePic(x.face, x.look), h('span', {}, x.who)))),
        h('div', { class: 'duo' }, h('div', { class: 'weighing' }, heavy(c.thought, 80, { size: 'mid-line' }), scale), h('div', { class: 'side' }, h('p', { class: 'big-line' }, c.try), cols)), out,
        nextUp && btn(`Next: ${nextUp.who}`, () => { draw(nextUp.id, true); show(root); }, 'btn main'));
      weighUp();
      if (f) focus(root.querySelector('.person-btn[aria-pressed=true]'));
      if (!nextUp) finish();
    };
    draw(CASES[0].id);
    return root;
  },

  // Ten meetings. The shadow is as big as the worry is believed.
  avoid(finish) {
    const root = h('div', { class: 'lab-body' }); let past = null;
    const strip = (days, says, label) => {
      const at = days.map((_, i) => believe(days.slice(0, i + 1)));
      return h('figure', { class: 'days', role: 'group', 'aria-label': `${label}: ${at.join(', ') || 'nothing yet'}` }, h('figcaption', {}, label), h('ol', { 'aria-hidden': 'true' }, Array.from({ length: 10 }, (_, i) => h('li', { class: days[i] || 'todo', title: days[i] ? `Day ${i + 1}. ${says[i]} Belief ${at[i]}.` : null }, days[i] ? dayPic(at[i], days[i]) : h('span', { class: 'slot' }), h('i')))));
    };
    const table = (days, says) => h('details', { class: 'deeper' }, h('summary', {}, 'See the days as a table'), h('table', {}, h('thead', {}, h('tr', {}, ['Day', 'What happened', 'Belief'].map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, days.map((_, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, says[i]), h('td', {}, believe(days.slice(0, i + 1))))))));
    const start = (f) => {
      const cards = deck(), days = [], says = []; let fine = 0, bad = 0, av = 0;
      const stage = shadowStage(), num = h('b', {}, String(START)), msg = h('p', { class: 'big-line', role: 'status' }, 'Day 1. Speak up?'), acts = h('div', { class: 'row' }), chart = h('div', { class: 'runs' });
      const words = heavy(WORRY.thought, START, { size: 'mid-line' });
      const day = (tried) => {
        const res = tried ? cards.pop() : 'avoid'; days.push(res);
        const say = res === 'avoid' ? WORRY.avoid[av++ % WORRY.avoid.length] : res === 'bad' ? WORRY.bad[bad++ % WORRY.bad.length] : WORRY.fine[fine++ % WORRY.fine.length];
        says.push(say);
        const b = believe(days); stage.act(res); stage.set(b); words.setWeight(b); num.textContent = String(b); msg.textContent = say;
        drawRuns();
        if (days.length === 10) end(b);
      };
      const drawRuns = () => fill(chart, past && strip(past.days, past.says, past.label), strip(days, says, past ? 'This time' : 'Ten days'));
      const end = (b) => {
        const tries = fine + bad;
        msg.textContent = tries ? `You spoke up ${tries} ${tries === 1 ? 'time' : 'times'}. The worry went from ${START} to ${b}.` : `Ten quiet days. The worry is still ${b}.`;
        past = { days, says, label: tries ? `Spoke up ${tries} ${tries === 1 ? 'time' : 'times'}` : 'Stayed quiet' };
        fill(acts, btn('Run ten more days, differently', () => start(true), 'btn quiet')); add(chart, table(days, says));
        focus(acts.firstChild); finish();
      };
      fill(acts, btn('Stay quiet', () => day(false), 'btn quiet main'), btn('Speak up', () => day(true), 'btn main'));
      drawRuns();
      fill(root, h('div', { class: 'theatre' }, stage, h('div', { class: 'worry' }, words, h('p', { class: 'belief' }, 'Belief ', num))), h('div', { class: 'cue' }, msg, acts), chart,
        h('p', { class: 'keys' }, h('span', { class: 'k fine' }, 'Spoke up'), h('span', { class: 'k bad' }, 'Went badly'), h('span', { class: 'k avoid' }, 'Stayed quiet')),
        h('p', { class: 'why' }, 'The numbers are made up to show the idea. Some things are avoided for good reason: never test a fear by walking into real danger.'));
      if (f) { focus(acts.firstChild); show(root); }
    };
    start();
    return root;
  },
};

function explain(x, pick) {
  if (pick === x.feel) return x.feel === CALM ? 'No threat, loss or blame in this one.' : `That feeling ${feelingSays(x.feel)}.`;
  return x.feel === CALM ? 'Many people would feel little here. Yours is a fair answer too.' : `Many people would feel ${x.feel.toLowerCase()} here. Yours is a fair answer too.`;
}
