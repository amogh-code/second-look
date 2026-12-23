import { h, btn, area, slider, heavy, weightFor, link, when, isoIn, download, fill, add, uid } from './ui.js';
import * as store from './store.js';
import * as help from './help.js';
import { tidy, stripEnd, clip, sentence } from './engine/text.js';
import { scan, scanWith, clearKeys, feelingsWarrantAsking, SOFT_NOTES } from './engine/safety.js';
import { detectTraps, markSpans, TRAPS, TRAP_IDS } from './engine/traps.js';
import { classify, nextArrow, isCore, theme, emotionGaps, checkSituation, EMOTIONS } from './engine/thought.js';
import { choose } from './engine/questions.js';
import { grade, repeats, restates, weigh, WEIGHTS, KINDS } from './engine/evidence.js';
import { compose, review, beliefAdvice, outcome } from './engine/balance.js';
import { suggest, defaultPrediction } from './engine/experiment.js';
import { insights, looping, seenBefore, due } from './engine/insights.js';
import { about } from './about.js';
import { lessonView, LESSONS, isDone, nextLesson } from './learn.js';

const root = document.getElementById('app');
const view = { name: 'home', arg: null, back: 'home' };
const STEPS = [
  ['situation', 'What happened'], ['feelings', 'Feelings'], ['thought', 'The thought'], ['wording', 'Its wording'],
  ['evidence', 'Evidence'], ['balance', 'A fairer thought'], ['after', 'Check again'], ['next', 'Next step'],
];
const idx = (s) => STEPS.findIndex(([k]) => k === s);
const D = () => store.data();
const draft = () => D().draft;
let saveTimer;
const touch = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => store.save().then(noteFailure), 250); };
function noteFailure() { const n = document.getElementById('save-note'); if (n) n.textContent = store.failed ? 'This browser won’t let the page save. Your record will be lost when you close the tab, so copy anything you want to keep.' : ''; }

// ---------- frame ----------
export function go(name, arg = null, { focus = true } = {}) {
  if (view.name !== 'help' && view.name !== 'gate') { view.back = view.name; view.backArg = view.arg; }
  view.name = name; view.arg = arg;
  render();
  if (focus) { scrollTo(0, 0); root.querySelector('h1')?.focus({ preventScroll: true }); }
  if (history.state?.n !== name || (name === 'learn' && history.state?.a !== arg)) history.pushState({ n: name, a: typeof arg === 'string' ? arg : null }, '');
}
addEventListener('popstate', (e) => {
  const s = e.state; if (!s) return;
  if (s.n === 'gate' || (s.n === 'step' && !draft()) || (s.n === 'record' && !find(s.a))) { view.name = 'home'; view.arg = null; } else { view.name = s.n; view.arg = s.a; }
  if (view.name === 'help') view.arg = {};
  render(); scrollTo(0, 0);
});
const find = (id) => D().records.find((r) => r.id === id);
const openHelp = (o = {}) => go('help', o);

function render() {
  const locked = store.isLocked();
  const v = locked && !['help', 'about'].includes(view.name) ? 'lock' : view.name;
  const body = ({ home, learn: () => lessonView(view.arg, { go, own, openHelp: (o) => openHelp(o) }), step: stepView, gate: gateView, help: helpView, intrusive: () => help.intrusive((w) => (w === 'help' ? openHelp({ kind: 'others' }) : go('home'))), record: recordView, records: recordsView, settings: settingsView, about: () => about(link), lock: lockView })[v]();
  document.body.dataset.view = v;
  fill(root,
    h('a', { class: 'skip', href: '#main' }, 'Skip to content'),
    h('header', { class: 'bar' }, h('button', { type: 'button', class: 'mark', onclick: () => go('home') }, 'Second Look'),
      h('nav', { 'aria-label': 'Main' }, !locked && D().records.length ? btn('Records', () => go('records'), 'text') : null, btn('How it works', () => go('about'), 'text'), !locked && btn('Privacy', () => go('settings'), 'text')),
      v !== 'help' && btn('Get help now', () => openHelp(), 'sos')),
    h('main', { id: 'main', class: 'v-' + v }, body),
    h('footer', {}, h('p', { class: 'always' }, help.quick(), ' The safety check here only matches words and can miss things, so don’t wait for it to notice.'), h('p', {}, 'A place to learn, and a self-help worksheet. It is not therapy, a diagnosis or a crisis service.'), h('p', { id: 'save-note', role: 'status' }),
      h('p', { class: 'credit' }, 'Built by Amogh Sai Krishnan. ', h('a', { href: 'https://amogh-code.github.io/' }, 'All my cool projects'))));
  noteFailure();
}

// ---------- safety ----------
// Every "Continue" and every saved sentence goes through here first.
function guard(text, then) {
  const r = draft();
  const s = scanWith(text, r?.cleared || []);
  if (s.level === 'danger' || s.level === 'ask') {
    store.save();
    const hit = s.matches.filter((m) => m.level === s.level);
    return go('gate', { ...s, matches: hit.concat(s.matches.filter((m) => m.level === 'ask')), sample: clip(text, 160), then });
  }
  if (s.level === 'soft' && r) r.soft = s.kind;
  if (s.kind === 'heavy' || s.kind === 'voices') return askOnce(then);
  then();
}
// Used when someone jumps ahead, so no box can be skipped past unchecked.
const everything = (r) => [r.situation, r.thought, ...r.chain, ...r.evidence.map((e) => e.text), r.friend, r.balanced, r.plan?.prediction || ''].join('\n');
function askOnce(then) {
  if (draft()?.askedDirect) return then();
  store.save();
  go('gate', { kind: 'suicide', routine: true, matches: [], then });
}
function gateView() {
  const g = view.arg;
  return help.gate(g, {
    onYes: (danger) => openHelp({ kind: g.kind, danger, stopped: true }),
    onMid: () => go('intrusive'),
    onNo: () => { const r = draft(); if (r) { if (g.kind === 'suicide') r.askedDirect = true; r.cleared = [...new Set([...(r.cleared || []), ...clearKeys(g.matches)])]; r.soft = 'heavy'; touch(); } view.name = 'step'; g.then(); if (view.name === 'step') { render(); scrollTo(0, 0); } },
  });
}
function helpView() {
  const o = view.arg || {};
  const back = view.back;
  return help.helpScreen({
    ...o, rerender: () => render(),
    after: h('div', { class: 'block' },
      o.stopped ? [h('p', {}, 'Your record is paused, not lost. Arguing with a thought isn’t the right tool at a moment like this. It can wait.'), btn('Back to start', () => go('home'), 'btn quiet')]
        : btn(back === 'step' && draft() ? 'Back to my record' : 'Back', () => (back === 'record' || back === 'help' ? go('home') : go(back, view.backArg)), 'btn quiet')),
  });
}
// Quiet, live check under a text box while someone types.
function liveNote(get) {
  const box = h('div', { 'aria-live': 'polite' });
  let t, last = '';
  const run = () => {
    const s = scanWith(get(), draft()?.cleared || []);
    const k = s.level === 'none' ? '' : s.level + s.kind;
    if (k === last) return; last = k;
    fill(box, k && help.strip(s.level === 'soft' ? SOFT_NOTES[s.kind] || SOFT_NOTES.heavy : 'It sounds like something serious is going on. You can talk to someone right now.', () => openHelp({ kind: s.kind in { suicide: 1, selfharm: 1, abuse: 1, others: 1 } ? s.kind : 'general' })));
  };
  setTimeout(run);
  return { box, poke: () => { clearTimeout(t); t = setTimeout(run, 500); } };
}

// ---------- home ----------
const startOwn = () => { D().draft = fresh(); store.save(); go('step', 'situation'); };
const own = () => { const d = draft(); if (d && (d.situation || d.thought || d.emotions.length)) go('step', d.step || 'situation'); else startOwn(); };
function home() {
  const recs = D().records.filter((r) => r.done).sort((a, b) => b.done - a.done);
  const waiting = due(D().records);
  const d = draft(), open = d && (d.situation || d.thought || d.emotions.length);
  const next = nextLesson(), begun = D().learn.done.length;
  const sample = 'Everyone thinks I’m useless';
  const p = heavy(sample, 85, { size: 'hero' });
  return h('div', { class: 'home' },
    h('h1', { tabindex: -1, class: 'promise' }, 'Learn how a painful thought works. Then take one of your own apart.'),
    h('div', { class: 'stage' }, p, slider({ label: 'How true does it feel?', value: 85, low: 'Not at all', high: 'Completely', oninput: p.setWeight }),
      h('p', { class: 'hint' }, 'Here, the more a thought is believed, the heavier it is written.')),
    h('div', { class: 'row' }, next ? btn(begun ? `Continue: ${next.name.toLowerCase()}` : 'Start the first experiment', () => go('learn', next.id), 'btn main') : btn('Test a thought of your own', own, 'btn main'),
      next && btn(open ? 'Continue your own thought' : 'Skip to your own thought', own, 'btn quiet')),
    waiting.length ? h('section', { class: 'block' }, h('h2', {}, waiting.length === 1 ? 'A prediction is ready to check' : `${waiting.length} predictions are ready to check`), waiting.slice(0, 3).map((r) => h('p', { class: 'due' }, h('q', {}, r.plan.prediction), ' ', btn('Check it', () => go('record', r.id), 'text')))) : null,
    h('section', { class: 'block wide' }, h('h2', {}, 'Six experiments'), h('p', {}, 'You do something first and get the explanation after. No reading to get through, nothing to memorise, and no score.'),
      h('ol', { class: 'contents' }, LESSONS.map((l) => h('li', { class: isDone(l.id) ? 'done' : '' }, h('button', { type: 'button', onclick: () => go('learn', l.id) }, h('span', { class: 'c-name' }, l.name), h('span', { class: 'why' }, l.title + (isDone(l.id) ? ' Done.' : ''))))))),
    h('section', { class: 'block wide' }, h('h2', {}, 'Then one of your own'),
      h('p', {}, 'Eight steps take a real thought through the same rules: what happened, what you felt, how it is worded, the evidence on both sides, and a fairer version in your own words. Use it when a thought gets stuck. It isn’t a diary, and you don’t need to come back every day.'),
      open ? h('div', { class: 'row' }, btn('Continue your record', own, 'btn'), btn('Start a new one', () => { if (d.discard) startOwn(); else { d.discard = true; render(); } }, 'btn quiet'), d.discard && h('p', { class: 'hint', role: 'status' }, 'This replaces the unfinished record. Press “Start a new one” again to go ahead.'))
        : h('div', { class: 'row' }, btn(recs.length ? 'Start a new record' : 'Start a record', startOwn, 'btn quiet')),
      recs.length ? [h('h3', {}, 'Your records'), recordList(recs.slice(0, 3)), recs.length > 3 && btn('See all records', () => go('records'), 'text')] : null),
    h('ul', { class: 'terms' },
      h('li', {}, D().settings.keep ? 'What you write is saved only in this browser. Nothing is sent anywhere.' : 'Nothing is being saved. Closing the tab erases what you write.'),
      h('li', {}, 'It follows fixed rules you can read. No AI reads your words.'),
      h('li', {}, 'It is for everyday painful thoughts, not for a crisis. It checks your words for signs of danger, but it can miss them. If you’re struggling, ', btn('get help now', () => openHelp(), 'text'), '.')));
}
const fresh = (o = {}) => ({ id: store.newId(), started: Date.now(), step: 'situation', situation: '', thought: '', chain: [], others: [], emotions: [], beliefBefore: 50, traps: [], trapsSeen: false, evidence: [], asked: [], friend: '', balanced: '', cleared: [], ...o });

// ---------- steps ----------
function stepView() {
  const r = draft();
  if (!r) { view.name = 'home'; return home(); }
  const s = idx(view.arg) >= 0 ? view.arg : 'situation';
  r.step = s;
  const i = idx(s);
  const reach = furthest(r);
  const { title, lead, body, next, ready, label } = SCREENS[s](r);
  const problem = h('p', { class: 'problem', role: 'alert' });
  const onward = () => { const why = ready?.(); if (why) { problem.textContent = why; return; } problem.textContent = ''; next(); };
  return h('div', { class: 'work' },
    h('nav', { class: 'steps', 'aria-label': 'Steps' }, h('p', { class: 'steps-now' }, `Step ${i + 1} of ${STEPS.length}`), h('div', { class: 'steps-bar', 'aria-hidden': 'true' }, h('i', { style: { width: ((i + 1) / STEPS.length) * 100 + '%' } })),
      h('ol', {}, STEPS.map(([k, n], j) => h('li', { class: j === i ? 'on' : j < i ? 'done' : '' }, j <= reach && j !== i ? btn(n, () => (j > i ? guard(everything(r), () => go('step', k)) : go('step', k)), 'step') : h('span', { class: 'step', 'aria-current': j === i ? 'step' : null }, n))))),
    h('section', { class: 'panel' },
      h('h1', { tabindex: -1 }, title), lead && h('p', { class: 'lede' }, lead), body,
      r.soft && s !== 'situation' && help.strip(SOFT_NOTES[r.soft] || SOFT_NOTES.heavy, () => openHelp()),
      problem,
      h('div', { class: 'row nav' }, btn(label || 'Continue', onward, 'btn main'), i > 0 && btn('Back', () => go('step', STEPS[i - 1][0]), 'btn quiet'))));
}
function furthest(r) {
  if (!tidy(r.situation)) return 0;
  if (!r.emotions.length) return 1;
  if (!tidy(r.thought)) return 2;
  if (!r.trapsSeen) return 3;
  if (weigh(r.evidence).id === 'thin') return 4;
  if (!tidy(r.balanced)) return 5;
  return r.beliefAfter == null ? 6 : 7;
}
const to = (k) => () => { touch(); go('step', k); };

const SCREENS = {
  situation(r) {
    const note = h('div', { 'aria-live': 'polite' });
    const live = liveNote(() => r.situation);
    let t;
    const check = () => { const c = checkSituation(r.situation); fill(note, c && c.kind === 'judgement' && h('p', { class: 'nudge' }, h('b', {}, `“${c.word}” `), c.note)); };
    setTimeout(check);
    return {
      title: 'What happened?', lead: 'Pick one moment when your mood dropped. Describe it the way a camera would have seen it.',
      body: [area({ label: 'The moment', hideLabel: true, value: r.situation, placeholder: 'In Monday’s meeting my manager looked at her phone while I was speaking.', oninput: (v) => { r.situation = v; touch(); live.poke(); clearTimeout(t); t = setTimeout(check, 600); } }), note, live.box],
      ready: () => (!tidy(r.situation) ? 'Write a sentence about what happened, even a rough one.' : null),
      next: () => guard(r.situation, to('feelings')),
    };
  },

  feelings(r) {
    const list = h('div', { class: 'feel-list' });
    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Feelings' });
    const settle = h('div');
    const calm = () => { const hot = r.emotions.some((e) => e.before >= 90); if (hot && !settle.firstChild) fill(settle, h('p', { class: 'nudge' }, 'That is very strong. It is hard to weigh anything at this level, so you may want to slow down first.'), help.breathing()); if (!hot) fill(settle); };
    const draw = () => {
      fill(chips, [...new Set([...Object.keys(EMOTIONS), ...r.emotions.map((e) => e.name)])].map((n) => { const on = r.emotions.some((e) => e.name === n); return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => { r.emotions = on ? r.emotions.filter((e) => e.name !== n) : [...r.emotions, { name: n, before: 60 }]; touch(); draw(); chips.querySelectorAll('.chip')[[...Object.keys(EMOTIONS)].indexOf(n)]?.focus(); } }, n); }));
      fill(list, r.emotions.map((e) => slider({ label: e.name, value: e.before, low: 'Barely there', high: 'As strong as it gets', oninput: (v) => { e.before = v; touch(); calm(); } })));
      calm();
    };
    draw();
    const id = uid();
    const own = h('input', { id, type: 'text', maxlength: 30, autocomplete: 'off' });
    const addOwn = () => { const v = tidy(own.value); if (!v) return; own.value = ''; guard(v, () => { const n = v[0].toUpperCase() + v.slice(1); if (!r.emotions.some((e) => e.name === n)) r.emotions.push({ name: n, before: 60 }); touch(); if (view.name === 'step') draw(); }); };
    own.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addOwn(); } });
    return {
      title: 'What did you feel?', lead: 'Choose the feelings that were there, then set how strong each one was at its worst.',
      body: [chips, h('div', { class: 'own' }, h('label', { for: id }, 'Another word'), own, btn('Add', addOwn, 'btn quiet small')), list, settle],
      ready: () => (r.emotions.length ? null : 'Choose at least one feeling, or add your own word.'),
      next: () => { r.emotions.sort((a, b) => b.before - a.before); if (feelingsWarrantAsking(r.emotions)) askOnce(to('thought')); else to('thought')(); },
    };
  },

  thought(r) {
    const live = liveNote(() => r.thought);
    const read = h('div', { 'aria-live': 'polite' });
    const deep = h('div');
    const gauge = h('div', { class: 'stage' });
    let big;
    const top = r.emotions[0]?.name.toLowerCase();
    const set = (v) => { if (r.thought !== v) { r.trapsSeen = false; } r.thought = v; touch(); };
    const box = area({ label: 'What went through your mind?', hideLabel: true, rows: 2, value: r.thought, placeholder: 'She thinks I’m not up to this job.', oninput: (v) => { set(v); live.poke(); later(); } });
    const input = box.querySelector('textarea');
    const use = (v, keep = []) => { r.others = [...new Set([...r.others, ...keep])]; set(v); input.value = v; input.dispatchEvent(new Event('input')); draw(); };
    let t; const later = () => { clearTimeout(t); t = setTimeout(draw, 450); if (big) { big.replaceChildren(tidy(r.thought) || '…'); } };
    function draw() {
      const v = tidy(r.thought);
      fill(read); fill(deep); fill(gauge);
      if (v.length < 3) return;
      const c = classify(v);
      if (c.title) add(read, [h('div', { class: 'nudge' }, h('p', {}, h('b', {}, c.title + '. '), c.note),
        c.rewrite && h('p', {}, btn(`Use “${stripEnd(c.rewrite)}”`, () => use(c.rewrite), 'btn quiet small')),
        c.parts && h('div', {}, h('p', {}, 'Which one stings most? The others are kept for later.'), h('div', { class: 'picks' }, c.parts.map((p) => btn(p, () => use(p, c.parts.filter((x) => x !== p)), 'btn quiet small')))))]);
      const loop = looping(v, D().records);
      const seen = !loop && seenBefore(v, D().records);
      if (loop) add(read, [h('div', { class: 'nudge' }, h('p', {}, h('b', {}, `You have tested this thought ${loop.count} times this week. `), 'Going over it again can become a way of checking, which keeps it alive. Trying something in real life, or talking it over with someone, is likely to do more now.'), loop.last.balanced && h('p', {}, 'Last time you landed on: ', h('q', {}, loop.last.balanced)))]);
      if (seen) add(read, [h('div', { class: 'nudge' }, h('p', {}, h('b', {}, 'You have met this one before. '), `On ${when(seen.done)} you landed on: `, h('q', {}, seen.balanced)))]);
      const gap = c.form !== 'feeling' && c.form !== 'several' && emotionGaps(r.emotions, [v, ...r.others])[0];
      if (gap) add(read, [h('p', { class: 'nudge' }, h('b', {}, `${gap.emotion} ${gap.says}. `), `This thought doesn’t mention that. ${gap.ask} If something comes up, it may be the better one to test.`)]);
      if (c.form !== 'feeling' && c.form !== 'several') {
        drawDeep(v, c.form === 'fact');
        big = heavy(v, r.beliefBefore, { size: 'big' });
        add(gauge, [big, slider({ label: 'How true did it feel at the time?', value: r.beliefBefore, low: 'Not at all', high: 'Completely', oninput: (n) => { r.beliefBefore = n; big.setWeight(n); touch(); } })]);
      }
    }
    function drawDeep(v, open) {
      const chain = r.chain[0] === v ? r.chain : [v];
      const q = nextArrow(chain);
      if (chain.length === 1 && !q) return;
      const id = uid();
      const inp = h('textarea', { id, rows: 1 });
      const push = () => { const x = tidy(inp.value); if (!x) return; guard(x, () => { r.chain = [...chain, x]; touch(); if (view.name === 'step') { if (!deep.isConnected) render(); else { fill(deep); drawDeep(v, true); } } }); };
      const th = theme(chain[chain.length - 1]);
      add(deep, [h('details', { class: 'deeper', open: open || chain.length > 1 || null }, h('summary', {}, 'Look underneath it'),
        h('p', { class: 'hint' }, 'The first thought isn’t always the one doing the damage.'),
        chain.length > 1 && h('ol', { class: 'chain' }, chain.map((x) => h('li', {}, h('span', {}, x), ' ', x !== v && btn('Test this one', () => { r.chain = []; use(x, [v]); }, 'text')))),
        q ? h('div', { class: 'field' }, h('label', { for: id, class: 'label' }, q), inp, btn('Add', push, 'btn quiet small'))
          : h('p', {}, th ? `This has reached something basic, about ${th.label}. ` : 'This has reached something basic. ', 'That is far enough. Test whichever line stings most.'))]);
    }
    setTimeout(draw);
    return {
      title: 'What went through your mind?', lead: top ? `Look for the thought that came with feeling ${top}. Write it bluntly, as it sounded in your head.` : 'Write it bluntly, as it sounded in your head.',
      body: [box, live.box, read, deep, gauge],
      ready: () => { const v = tidy(r.thought); if (v.length < 3) return 'Write the thought first.'; const f = classify(v).form; return f === 'feeling' ? 'Feelings can’t be tested. Add the thought that came with it, for example “I’m sad because nobody called” becomes “Nobody cares about me”.' : f === 'several' ? 'Choose one of the thoughts above to test first.' : null; },
      next: () => { r.thought = tidy(r.thought); guard(r.thought, to('wording')); },
    };
  },

  wording(r) {
    const found = detectTraps(r.thought);
    if (!r.trapsSeen) r.traps = found.slice(0, 2).map((t) => t.id);
    const shown = new Set([...found.map((f) => f.id), ...r.traps]);
    const line = h('div', { class: 'stage' });
    const list = h('ul', { class: 'traps' });
    const more = h('details', { class: 'deeper' }, h('summary', {}, 'Add one it missed'));
    const toggle = (id) => { r.traps = r.traps.includes(id) ? r.traps.filter((x) => x !== id) : [...r.traps, id]; shown.add(id); touch(); draw(id); };
    function draw(focus) {
      const parts = markSpans(r.thought, found.filter((f) => r.traps.includes(f.id))).map((p) => (p.trap ? h('mark', { title: p.name }, p.text) : p.text));
      fill(line, heavy(r.thought, r.beliefBefore, { size: 'big', parts }));
      fill(list, [...shown].map((id) => { const f = found.find((x) => x.id === id), T = TRAPS[id], on = r.traps.includes(id);
        return h('li', { class: on ? 'on' : '' }, h('div', {}, h('h2', {}, T.name), h('p', {}, T.plain), f && h('p', { class: 'why' }, f.hits.slice(0, 2).map((x) => x.why).join('. ') + '.')),
          h('button', { type: 'button', class: 'chip', 'data-id': id, 'aria-pressed': String(on), 'aria-label': `${T.name}: ${on ? 'fits' : 'doesn’t fit'}`, onclick: () => toggle(id) }, on ? 'Fits' : 'Doesn’t fit')); }));
      fill(more, h('summary', {}, 'Add one it missed'), h('div', { class: 'chips' }, TRAP_IDS.filter((x) => !shown.has(x)).map((x) => h('button', { type: 'button', class: 'chip', title: TRAPS[x].plain, onclick: () => toggle(x) }, TRAPS[x].name))));
      if (focus) list.querySelector(`[data-id="${focus}"]`)?.focus();
    }
    draw();
    return {
      title: 'Look at how it is worded', lead: found.length ? 'Some wording makes a thought sound more certain than it is. This is about the sentence, not about you, and it doesn’t settle whether the thought is true. You decide what fits.' : 'No common thinking trap stands out in this wording. That doesn’t make it true or false; it just goes straight to the evidence.',
      body: [line, list, more],
      next: () => { r.trapsSeen = true; to('evidence')(); },
    };
  },

  evidence(r) {
    const ask = h('div', { class: 'asker' }), cols = h('div', { class: 'cols' }), verdict = h('div', { class: 'verdict', 'aria-live': 'polite' });
    let side = null, q = null;
    const next = (want) => { q = choose(r, want); drawAsk(); };
    function drawAsk(focus) {
      if (!q) { fill(ask, h('p', {}, 'That is every question that fits this thought. You can still add evidence of your own.'), form('against', 'Anything else?', null)); return; }
      fill(ask, h('p', { class: 'why' }, q.why), form(q.side, q.text, q.id));
      if (focus) ask.querySelector('textarea')?.focus();
    }
    function form(s, label, id) {
      side = s === 'for' ? 'for' : 'against';
      const live = liveNote(() => val);
      let val = '';
      const warn = h('p', { class: 'nudge', hidden: true });
      const f = area({ label, value: '', rows: 2, oninput: (v) => { val = v; live.poke(); } });
      f.querySelector('.label').classList.add('question');
      const commit = (where) => {
        const lines = val.split(/\n+/).map(tidy).filter(Boolean);
        if (!lines.length) { warn.hidden = false; warn.textContent = 'Write an answer first, or skip this question.'; return; }
        const rest = [];
        for (const l of lines) { if (where !== 'friend' && restates(l, r.thought)) { warn.hidden = false; warn.textContent = 'That repeats the thought itself. What did you see or hear that led to it?'; return; } if (where === 'friend' || !repeats(l, r.evidence)) rest.push(l); }
        if (!rest.length) { warn.hidden = false; warn.textContent = 'You have that one already.'; return; }
        guard(val, () => {
          if (where === 'friend') r.friend = rest.join(' ');
          else for (const l of rest) { const g = grade(l); r.evidence.push({ id: store.newId(), side: where, text: l, kind: g.kind, weight: g.weight, tip: g.tip }); }
          if (id) r.asked.push(id);
          touch();
          if (view.name === 'step' && ask.isConnected) { q = choose(r); drawAsk(true); drawCols(); }
        });
      };
      const skip = id && btn('Skip', () => { r.asked.push(id); touch(); next(); ask.querySelector('textarea')?.focus(); }, 'btn quiet');
      const friend = s === 'friend';
      return h('div', {}, f, warn, live.box, h('div', { class: 'row' },
        friend ? btn('Keep these words', () => commit('friend'), 'btn') : [btn(s === 'for' ? 'Add as support' : 'Add as not fitting', () => commit(side), 'btn'), btn(s === 'for' ? 'It doesn’t fit the thought' : 'It supports the thought', () => commit(s === 'for' ? 'against' : 'for'), 'btn quiet')], skip));
    }
    function drawCols() {
      const col = (s, title) => { const L = r.evidence.filter((e) => e.side === s);
        return h('section', { class: 'col ' + s }, h('h2', {}, title), L.length ? h('ul', {}, L.map((e) => h('li', {}, h('p', { class: 'ev', style: { 'font-weight': String(300 + e.weight * 140) } }, e.text), h('p', { class: 'why' }, (KINDS[e.kind]?.name || 'Your evidence') + '. ' + (e.tip || '')),
          h('div', { class: 'seg', role: 'group', 'aria-label': 'How much it weighs' }, [1, 2, 3].map((w) => h('button', { type: 'button', 'aria-pressed': String(e.weight === w), onclick: () => { e.weight = w; touch(); drawCols(); } }, WEIGHTS[w])), h('button', { type: 'button', class: 'del', 'aria-label': 'Remove: ' + clip(e.text, 40), onclick: () => { r.evidence = r.evidence.filter((x) => x !== e); touch(); drawCols(); } }, 'Remove'))))) : h('p', { class: 'empty' }, s === 'for' ? 'What supports it goes here.' : 'What doesn’t fit it goes here.'),
          btn(s === 'for' ? 'Ask me for more support' : 'Ask me for more that doesn’t fit', () => { next(s); ask.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); ask.querySelector('textarea')?.focus({ preventScroll: true }); }, 'text')); };
      fill(cols, col('for', 'Supports it'), col('against', 'Doesn’t fit it'));
      const v = weigh(r.evidence), sum = v.for + v.against;
      const stale = root.querySelector('.problem'); if (stale) stale.textContent = '';
      fill(verdict, sum ? h('div', { class: 'tilt', role: 'img', 'aria-label': `Weight of what supports it ${v.for}, weight of what doesn’t fit ${v.against}` }, h('i', { class: 'f', style: { 'flex-grow': String(v.for) } }), h('i', { class: 'a', style: { 'flex-grow': String(v.against) } })) : null,
        h('p', {}, h('b', {}, v.title + '. '), v.body), sum ? h('p', { class: 'why' }, 'This adds up the weights of what you wrote. It is not a measure of truth, and you can change any weight.') : null);
    }
    q = choose(r); drawAsk(); drawCols();
    return {
      title: 'What does the evidence say?', lead: 'Hear both sides. Facts weigh more than feelings or guesses, and you can change any weight.',
      body: [h('div', { class: 'quote' }, heavy(r.thought, r.beliefBefore, { size: 'small' })), ask, cols, verdict],
      ready: () => { const v = weigh(r.evidence); return v.id === 'thin' ? 'Add at least one thing that supports the thought and one that doesn’t fit it. Two solid facts against it are enough if nothing supports it.' : null; },
      next: to('balance'),
    };
  },

  balance(r) {
    const v = weigh(r.evidence);
    const cands = compose(r);
    const notes = h('div', { 'aria-live': 'polite' }), stage = h('div', { class: 'stage' });
    const live = liveNote(() => r.balanced);
    let big, t;
    r.beliefBalanced ??= 50;
    const adv = h('p', { class: 'hint', role: 'status' });
    const box = area({ label: 'Your version', hint: 'Edit it until it sounds like you. It should be something you could still believe on a bad day.', rows: 3, value: r.balanced, oninput: (x) => { r.balanced = x; touch(); live.poke(); clearTimeout(t); t = setTimeout(check, 400); if (big) big.replaceChildren(tidy(x) || '…'); } });
    const input = box.querySelector('textarea');
    const check = () => {
      fill(notes, tidy(r.balanced) && review(r.balanced, r).map((n) => h('p', { class: 'nudge' }, n.note)));
      if (tidy(r.balanced) && !big) { big = heavy(tidy(r.balanced), r.beliefBalanced, { size: 'big' }); fill(stage, big, slider({ label: 'How much do you believe this version?', value: r.beliefBalanced, low: 'Not at all', high: 'Completely', oninput: (n) => { r.beliefBalanced = n; big.setWeight(n); adv.textContent = beliefAdvice(n) || ''; touch(); } }), adv); }
      if (!tidy(r.balanced) && big) { big = null; fill(stage); }
    };
    setTimeout(check);
    return {
      title: 'Write a fairer thought', lead: v.id === 'supported' || v.id === 'leans-for' ? 'Your evidence leans towards the thought. A fair version keeps what is true, drops what goes beyond it, and turns to what you can do.' : 'Not a positive thought, a fair one. It should be able to look at everything you wrote.',
      body: [h('div', { class: 'cands' }, h('h2', {}, 'Built from your own words'), cands.map((c) => h('button', { type: 'button', class: 'cand', onclick: () => { r.balanced = c.text; input.value = c.text; input.dispatchEvent(new Event('input')); check(); input.focus(); const b = c.text.match(/\[[^\]]*\]/); if (b) input.setSelectionRange(b.index, b.index + b[0].length); } }, h('b', {}, c.name), h('span', { class: 'cand-text' }, c.text), h('span', { class: 'why' }, c.from)))), box, live.box, notes, stage],
      ready: () => { if (!tidy(r.balanced)) return 'Choose one of the starting points or write your own.'; const b = review(r.balanced, r).find((n) => n.block); return b ? b.note : null; },
      next: () => { r.balanced = sentence(r.balanced); guard(r.balanced, to('after')); },
    };
  },

  after(r) {
    r.beliefAfter ??= r.beliefBefore;
    for (const e of r.emotions) e.after ??= e.before;
    const old = heavy(r.thought, r.beliefAfter, { size: 'big' });
    return {
      title: 'Check again', lead: 'Read the first thought once more, then set these to how things are now. No change is a real answer too.',
      body: [h('div', { class: 'stage' }, old, slider({ label: 'How true does it feel now?', value: r.beliefAfter, low: 'Not at all', high: 'Completely', oninput: (v) => { r.beliefAfter = v; old.setWeight(v); touch(); } }), h('p', { class: 'hint' }, `At the start you put it at ${r.beliefBefore}.`)),
        h('h2', {}, 'And the feelings?'), r.emotions.map((e) => slider({ label: `${e.name}, was ${e.before}`, value: e.after, low: 'Barely there', high: 'As strong as it gets', oninput: (v) => { e.after = v; touch(); } }))],
      next: to('next'),
    };
  },

  next(r) {
    const v = weigh(r.evidence), o = outcome(r);
    const opts = suggest(r, v.id);
    const form = h('div');
    const live = liveNote(() => r.plan?.prediction || '');
    const pick = (p) => { r.plan = { title: p.title, how: p.how, ask: p.predict, prediction: r.plan?.prediction || (p.predict ? defaultPrediction(r) : ''), when: r.plan?.when || isoIn(3) }; touch(); draw(); };
    const list = h('div', { class: 'cands', role: 'group', 'aria-label': 'Next steps' });
    function draw() {
      fill(list, opts.map((p) => h('button', { type: 'button', class: 'cand', 'aria-pressed': String(r.plan?.title === p.title), onclick: () => pick(p) }, h('b', {}, p.title), h('span', { class: 'cand-text' }, p.how))));
      const p = r.plan; fill(form);
      if (!p) return;
      const id = uid();
      if (p.ask) add(form, [area({ label: p.ask, hint: 'Write it before you do it. Comparing afterwards is where the learning is.', rows: 1, value: p.prediction, oninput: (x) => { p.prediction = x; touch(); live.poke(); } }), live.box,
        h('div', { class: 'own' }, h('label', { for: id }, 'Check on'), h('input', { id, type: 'date', value: p.when, min: isoIn(0), onchange: (e) => { p.when = e.target.value; touch(); } }))]);
      add(form, [btn('No next step for now', () => { r.plan = undefined; touch(); draw(); }, 'text')]);
    }
    draw();
    return {
      title: o.title, lead: o.body,
      body: [o.high && help.strip('A feeling is still very strong. Talking to someone today is a good next step, before anything below.', () => openHelp()), h('h2', {}, 'Take it off the page'), h('p', {}, 'A thought tested only on paper tends to come back. One small step in real life is worth more than a perfect record.'), list, form],
      label: 'Finish',
      next: () => guard(everything(r), finish),
    };
  },
};
function finish() {
  const r = draft();
  r.done = Date.now(); delete r.soft; delete r.step; delete r.discard;
  D().records.push(r); D().draft = null; store.save();
  go('record', r.id);
}

// ---------- one record ----------
function recordView() {
  const r = find(view.arg);
  if (!r) { view.name = 'home'; return home(); }
  const plan = r.plan;
  const isDue = plan?.prediction && !plan.result;
  const kept = r.others.filter((o) => !D().records.some((x) => x.thought === o));
  let gone = false;
  const del = btn('Delete this record', () => { if (!gone) { gone = true; del.textContent = 'Press again to delete for good'; return; } D().records = D().records.filter((x) => x !== r); store.save(); go(D().records.length ? 'records' : 'home'); }, 'text');
  return h('article', { class: 'record' },
    h('h1', { tabindex: -1, class: 'sr' }, 'Record from ' + when(r.done)),
    h('p', { class: 'date' }, when(r.done)),
    h('div', { class: 'pair' },
      h('section', {}, h('h2', {}, `The thought, ${r.beliefBefore} then ${r.beliefAfter} now`), heavy(r.thought, r.beliefAfter, { size: 'big' })),
      h('section', { class: 'fair' }, h('h2', {}, `The fairer thought, ${r.beliefBalanced}`), heavy(r.balanced, Math.max(r.beliefBalanced ?? 50, 30), { size: 'big' }))),
    isDue && predictionCheck(r),
    plan && h('section', { class: 'block' }, h('h2', {}, 'Next step: ' + plan.title), h('p', {}, plan.how), plan.prediction && h('p', {}, 'You predicted: ', h('q', {}, plan.prediction)), !plan.result && plan.when && plan.prediction && h('p', { class: 'hint' }, `Check on ${when(new Date(plan.when + 'T12:00').getTime())}.`),
      plan.result && h('p', {}, h('b', {}, { yes: 'It happened. ', partly: 'It partly happened. ', no: 'It didn’t happen. ' }[plan.result]), plan.happened)),
    h('section', { class: 'block' }, h('h2', {}, 'Feelings'), h('ul', { class: 'shifts' }, r.emotions.map((e) => h('li', {}, h('span', {}, e.name), h('span', { class: 'track', 'aria-hidden': 'true' }, h('i', { class: 'was', style: { left: e.before + '%' } }), h('i', { class: 'is', style: { left: (e.after ?? e.before) + '%' } }), h('i', { class: 'span', style: { left: Math.min(e.before, e.after ?? e.before) + '%', width: Math.abs(e.before - (e.after ?? e.before)) + '%' } })), h('span', { class: 'num' }, `${e.before} to ${e.after ?? e.before}`))))),
    h('details', { class: 'block' }, h('summary', {}, 'The full record'),
      h('h3', {}, 'What happened'), h('p', {}, r.situation),
      r.traps.length ? [h('h3', {}, 'Thinking traps'), h('p', {}, r.traps.map((t) => TRAPS[t]?.name).filter(Boolean).join(', '))] : null,
      ['for', 'against'].map((s) => [h('h3', {}, s === 'for' ? 'Supports it' : 'Doesn’t fit it'), h('ul', { class: 'plain' }, r.evidence.filter((e) => e.side === s).map((e) => h('li', {}, e.text, h('span', { class: 'why' }, ` ${WEIGHTS[e.weight]}`))), !r.evidence.some((e) => e.side === s) && h('li', {}, 'Nothing written'))]),
      r.friend && [h('h3', {}, 'What you would tell a friend'), h('p', {}, r.friend)]),
    h('div', { class: 'row' }, kept.length ? btn('Test another thought from this moment', () => { D().draft = fresh({ situation: r.situation, emotions: r.emotions.map((e) => ({ name: e.name, before: e.after ?? e.before })), thought: kept[0], others: kept.slice(1), cleared: r.cleared }); store.save(); go('step', 'thought'); }, 'btn') : btn('Done', () => go('home'), 'btn'),
      btn('Copy as text', async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(asText(r)); b.textContent = 'Copied'; } catch { download('thought-record.txt', asText(r), 'text/plain'); } }, 'btn quiet'), btn('Print or save as PDF', () => { root.querySelectorAll('details').forEach((d) => { d.open = true; }); print(); }, 'btn quiet')),
    del);
}
function predictionCheck(r) {
  const p = r.plan; let happened = '';
  const early = p.when && new Date(p.when + 'T00:00') > new Date();
  const set = (v) => guardRecord(happened, () => { p.result = v; p.happened = tidy(happened); store.save(); render(); });
  const body = [h('p', {}, 'You predicted: ', h('q', {}, p.prediction)), area({ label: 'What actually happened?', rows: 1, oninput: (v) => { happened = v; } }), h('div', { class: 'row' }, btn('It happened', () => set('yes'), 'btn quiet'), btn('Partly', () => set('partly'), 'btn quiet'), btn('It didn’t happen', () => set('no'), 'btn quiet'))];
  return early ? h('details', { class: 'block' }, h('summary', {}, 'Already know how it went?'), body) : h('section', { class: 'block due-now' }, h('h2', {}, 'How did it go?'), body);
}
function guardRecord(text, then) { const s = scan(text); return s.level === 'danger' || s.level === 'ask' ? openHelp({ kind: s.kind, danger: s.level === 'danger' }) : then(); }

export function asText(r) {
  const L = (s) => r.evidence.filter((e) => e.side === s).map((e) => '- ' + e.text).join('\n') || '- (nothing written)';
  return [`Thought record, ${when(r.done)}`, `What happened\n${r.situation}`, `Feelings (before to after, 0-100)\n${r.emotions.map((e) => `- ${e.name}: ${e.before} to ${e.after ?? e.before}`).join('\n')}`, `The thought (belief ${r.beliefBefore} to ${r.beliefAfter})\n${r.thought}`, r.traps.length ? `Thinking traps\n${r.traps.map((t) => '- ' + (TRAPS[t]?.name || t)).join('\n')}` : null, `Supports it\n${L('for')}`, `Doesn't fit it\n${L('against')}`, `A fairer thought (belief ${r.beliefBalanced})\n${r.balanced}`, r.plan ? `Next step\n${r.plan.title}: ${r.plan.how}${r.plan.prediction ? `\nPrediction: ${r.plan.prediction}` : ''}` : null].filter(Boolean).join('\n\n');
}

// ---------- all records ----------
const recordList = (recs) => h('ul', { class: 'records' }, recs.map((r) => h('li', {}, h('button', { type: 'button', onclick: () => go('record', r.id) }, heavy(r.thought, r.beliefAfter, { tag: 'span', size: 'small' }), h('span', { class: 'why' }, `${when(r.done)}. Belief ${r.beliefBefore} to ${r.beliefAfter}`)))));
function recordsView() {
  const recs = D().records.filter((r) => r.done).sort((a, b) => b.done - a.done);
  const s = insights(D().records);
  const max = s.traps[0]?.n || 1;
  return h('div', { class: 'archive' }, h('h1', { tabindex: -1 }, 'Your records'),
    !recs.length ? h('p', { class: 'lede' }, 'Nothing here yet. Finished records appear in this list.') : [
      h('section', { class: 'block' }, h('h2', {}, 'What they show together'),
        h('p', {}, `Across ${s.n} ${s.n === 1 ? 'record' : 'records'}, belief in the painful thought went from ${s.beliefBefore} to ${s.beliefAfter} on average.`),
        !s.enough && h('p', { class: 'hint' }, 'Patterns appear once you have three records.'),
        s.enough && s.traps.length ? h('ul', { class: 'bars' }, s.traps.slice(0, 5).map((t) => h('li', {}, h('span', {}, t.name), h('span', { class: 'bar-t', 'aria-hidden': 'true' }, h('i', { style: { width: (t.n / max) * 100 + '%' } })), h('span', { class: 'num' }, `${t.n}`)))) : null,
        s.notes.map((n) => h('p', {}, n)), s.reachOut && help.strip('You don’t have to wait until it is an emergency.', () => openHelp())),
      s.predictions.checked ? h('section', { class: 'block' }, h('h2', {}, 'Predictions you checked'), h('p', {}, `Happened: ${s.predictions.happened}. Partly: ${s.predictions.partly}. Didn’t happen: ${s.predictions.not}.`)) : null,
      h('section', { class: 'block' }, h('h2', {}, 'Every record'), recordList(recs))]);
}

// ---------- privacy ----------
function settingsView() {
  const s = D().settings;
  const msg = h('p', { role: 'status', class: 'hint' });
  const p1 = h('input', { id: 'p1', type: 'password', autocomplete: 'new-password', minlength: 6 }), p2 = h('input', { id: 'p2', type: 'password', autocomplete: 'new-password' });
  let sure = false;
  const erase = btn('Erase everything', async () => { if (!sure) { sure = true; erase.textContent = 'Press again to erase for good'; return; } await store.eraseAll(); go('home'); }, 'btn danger');
  const file = h('input', { type: 'file', id: 'imp', accept: 'application/json,.json', class: 'sr', onchange: async (e) => { try { const n = store.importJson(await e.target.files[0].text()); msg.textContent = `Added ${n} ${n === 1 ? 'record' : 'records'}.`; } catch { msg.textContent = 'That file isn’t a Second Look backup.'; } e.target.value = ''; } });
  return h('div', { class: 'settings' }, h('h1', { tabindex: -1 }, 'Privacy'),
    h('p', { class: 'lede' }, 'There is no account and no server. The page is blocked from making network requests, so what you write can’t leave this browser unless you copy, print or export it.'), msg,
    h('section', { class: 'block' }, h('h2', {}, 'Keeping records'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s.keep, onchange: async (e) => { await store.setKeep(e.target.checked); render(); } }), h('span', {}, 'Save records in this browser')), h('p', { class: 'hint' }, 'Turn this off to delete what is stored now and keep new writing only until the tab closes.')),
    s.keep && store.canLock() && h('section', { class: 'block' }, h('h2', {}, 'Passcode'),
      store.hasPasscode() ? [h('p', {}, 'Your records are encrypted with your passcode.'), btn('Remove the passcode', async () => { await store.removePasscode(); render(); }, 'btn quiet')]
        : [h('p', {}, 'Useful on a shared device. Your records are encrypted, and there is no way to recover them if you forget it. Someone could still erase them.'), h('div', { class: 'own' }, h('label', { for: 'p1' }, 'Passcode'), p1), h('div', { class: 'own' }, h('label', { for: 'p2' }, 'Again'), p2), btn('Set passcode', async () => { if (p1.value.length < 6) { msg.textContent = 'Use at least 6 characters.'; return; } if (p1.value !== p2.value) { msg.textContent = 'The two passcodes don’t match.'; return; } await store.setPasscode(p1.value); render(); }, 'btn quiet')]),
    h('section', { class: 'block' }, h('h2', {}, 'Backup'), h('p', {}, 'The backup file is not encrypted. Keep it somewhere private.'), h('div', { class: 'row' }, btn('Export a backup', () => download('second-look-backup.json', store.exportJson()), 'btn quiet'), h('label', { for: 'imp', class: 'btn quiet file' }, 'Import a backup', file))),
    h('section', { class: 'block' }, h('h2', {}, 'Erase'), h('p', {}, 'Removes every record, the safety plan and the passcode from this browser.'), erase));
}
function lockView() {
  const msg = h('p', { role: 'alert', class: 'problem' });
  const inp = h('input', { id: 'pw', type: 'password', autocomplete: 'current-password' });
  let sure = false;
  const open = async (e) => { e?.preventDefault(); msg.textContent = 'Checking…'; if (await store.unlock(inp.value)) go('home'); else { msg.textContent = 'That passcode doesn’t open these records.'; inp.select(); } };
  const forget = btn('I forgot it', async () => { if (!sure) { sure = true; forget.textContent = 'Press again to erase the locked records and start over'; return; } await store.eraseAll(); go('home'); }, 'text');
  return h('form', { class: 'lock', onsubmit: open }, h('h1', { tabindex: -1 }, 'Your records are locked'), h('div', { class: 'own' }, h('label', { for: 'pw' }, 'Passcode'), inp, h('button', { class: 'btn', type: 'submit' }, 'Unlock')), msg, forget, h('p', { class: 'hint' }, 'Help is available without unlocking.'));
}

store.load();
history.replaceState({ n: 'home' }, '');
render();
addEventListener('pagehide', () => { if (!store.isLocked()) store.save(); });
