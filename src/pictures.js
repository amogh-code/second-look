// Every picture on the site is drawn here, from numbers. No image files.
// `pic` and `g` only ever receive our own fixed markup, never anything typed.
import { h } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
export const C = { ink: '#2a1a3a', paper: '#fbfaf7', yellow: '#ffdd57', rose: '#d8476b', wine: '#a32c4b', teal: '#1e8578', plum: '#4a2a6b', lilac: '#b9a3dd', sky: '#bcd6ea', blue: '#3a5a94', amber: '#c9822e', mint: '#9ad4c4', skin: '#b9784f' };
export const calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const f1 = (n) => Math.round(n * 10) / 10;

export function s(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) (k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v));
  for (const k of kids.flat(5)) if (k) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
export const g = (markup, attrs = {}) => { const e = s('g', attrs); e.innerHTML = markup; return e; };
export function pic(viewBox, markup, label, cls = '') {
  const e = s('svg', { viewBox, class: 'pic ' + cls, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) });
  if (typeof markup === 'string') e.innerHTML = markup; else e.append(...[markup].flat());
  return e;
}

// Moves a set of numbers from where they are to where they should be, with a little overshoot.
export function mover(state, draw, { ms = 520, spring = 1.25 } = {}) {
  let raf = 0; draw(state);
  return (to, over = ms) => {
    cancelAnimationFrame(raf);
    const from = { ...state };
    if (calmly() || !over || document.hidden) { Object.assign(state, to); draw(state); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / over), u = t - 1, e = 1 + (spring + 1) * u ** 3 + spring * u ** 2;
      for (const k of Object.keys(to)) state[k] = t === 1 ? to[k] : from[k] + (to[k] - from[k]) * e;
      draw(state);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
}

// ---------- faces ----------
// bi and bo: how far the inner and outer ends of the brows move. mc: how the mouth
// curves, up is negative. mw: its width. eye: size. ex, ey: where it looks.
export const FACES = {
  plain: { bi: 0, bo: 0, mc: 1, mw: 6, my: 0, eye: 2.5, ex: 0, ey: 0, open: 0 },
  Anxious: { bi: -4.5, bo: 1.5, mc: -3, mw: 5, my: 1, eye: 3.3, ex: 1.4, ey: -.6, open: 0 },
  Angry: { bi: 4, bo: -2.6, mc: -3.4, mw: 7, my: 1, eye: 2.4, ex: 0, ey: .8, open: 0 },
  Sad: { bi: -4.2, bo: 2.6, mc: -4.6, mw: 6.5, my: 2, eye: 2.3, ex: 0, ey: 1.8, open: 0 },
  Guilty: { bi: -3, bo: 1.4, mc: -1.4, mw: 4, my: 1, eye: 2.4, ex: -2.6, ey: 1.6, open: 0 },
  Calm: { bi: -.6, bo: -.4, mc: 5, mw: 7, my: 0, eye: 2.5, ex: 0, ey: 0, open: 0 },
  Strain: { bi: 3, bo: 1.5, mc: -.6, mw: 6, my: 1, eye: 1.7, ex: 0, ey: -1.2, open: 0 },
  Scared: { bi: -5, bo: -1, mc: 0, mw: 4.5, my: 2, eye: 3.7, ex: 0, ey: 0, open: 4 },
  Panicky: { bi: -5.4, bo: 0, mc: 0, mw: 6.5, my: 2, eye: 3.9, ex: 0, ey: -.8, open: 6 },
  Overwhelmed: { bi: -3.6, bo: 2.2, mc: -2, mw: 7.5, my: 1, eye: 3, ex: 0, ey: -2.2, open: 0 },
  Hopeless: { bi: -3.4, bo: 3.4, mc: -3, mw: 5, my: 2.5, eye: 1.5, ex: 0, ey: 2.6, open: 0 },
  Lonely: { bi: -3.4, bo: 1.4, mc: -2.4, mw: 4.5, my: 2, eye: 2.4, ex: 3, ey: 1, open: 0 },
  Empty: { bi: 0, bo: 1.2, mc: 0, mw: 5, my: 1, eye: 1.6, ex: 0, ey: .8, open: 0 },
  Disappointed: { bi: -2, bo: 2, mc: -3, mw: 5.5, my: 1.5, eye: 2.2, ex: -1.6, ey: 1.4, open: 0 },
  Frustrated: { bi: 3, bo: -1.4, mc: 0, mw: 7.5, my: 1, eye: 2.2, ex: 0, ey: -1.6, open: 0 },
  Jealous: { bi: 2.4, bo: -1.6, mc: -1.6, mw: 5, my: 1, eye: 2.3, ex: 3.4, ey: 0, open: 0 },
  Hurt: { bi: -4.4, bo: 2, mc: -3.8, mw: 4.5, my: 2, eye: 2.9, ex: -1, ey: .4, open: 0 },
  Ashamed: { bi: -3.6, bo: 2.2, mc: -2, mw: 3.6, my: 1.5, eye: 1.7, ex: -1.8, ey: 3, open: 0 },
  Embarrassed: { bi: -3.4, bo: -.6, mc: 1.6, mw: 5.5, my: 1, eye: 2.7, ex: 2.6, ey: .8, open: 0, blush: 1 },
  Numb: { bi: .6, bo: .6, mc: 0, mw: 7, my: 1, eye: 2, ex: 0, ey: 0, open: 0 },
};
// The colour each family of feeling gives the world.
export const MOODS = { Anxious: '#7d62b3', Angry: '#cf4a5e', Sad: '#46669f', Guilty: '#a8763a', Calm: '#7cc2ae', plain: '#b7cbe0' };
const KIN = { Scared: 'Anxious', Panicky: 'Anxious', Overwhelmed: 'Anxious', Hopeless: 'Sad', Lonely: 'Sad', Empty: 'Sad', Disappointed: 'Sad', Hurt: 'Sad', Numb: 'plain', Frustrated: 'Angry', Jealous: 'Angry', Ashamed: 'Guilty', Embarrassed: 'Guilty', 'Nothing much': 'Calm' };
export const moodOf = (name) => (MOODS[name] ? name : KIN[name] || 'plain');
export const faceOf = (name) => FACES[name] || FACES[moodOf(name)];

const HAIR = {
  short: `<path d="M-22.5 -3C-25 -24 -10 -29 3 -28C18 -28 25 -17 22.500 -3C20 -10 17 -14 10 -15C0 -13 -12 -13 -17 -13C-20 -10 -21 -7 -22.500 -3Z"/>`,
  bun: `<circle cx="0" cy="-29" r="9.500"/><path d="M-22.5 2C-27 -20 -13 -27 0 -27C13 -27 27 -20 22.500 2C21 -8 15 -15 0 -15.500C-15 -15 -21 -8 -22.500 2Z"/>`,
  long: `<path d="M-22 26C-31 6 -30 -28 0 -28C30 -28 31 6 22 26C17 27 14 24 15 18C20 4 20 -10 6 -15C-6 -12 -20 -12 -19 4C-18 12 -17 18 -15 20C-14 25 -18 27 -22 26Z"/>`,
  curly: `<circle cx="-18" cy="-12" r="8.500"/><circle cx="-10" cy="-21" r="9"/><circle cx="1" cy="-25" r="9.500"/><circle cx="12" cy="-20" r="9"/><circle cx="19" cy="-11" r="8"/>`,
};
function faceMarkup(v, line = C.ink) {
  const brow = (d) => `M${f1(d * 13.5)} ${f1(-9 + v.bo)}L${f1(d * 4.8)} ${f1(-9 + v.bi)}`;
  const eye = (d) => `<ellipse cx="${f1(d * 8.4 + v.ex)}" cy="${f1(-.5 + v.ey)}" rx="${f1(v.eye)}" ry="${f1(v.eye * 1.08)}" fill="${line}"/>`;
  const my = 10.5 + v.my;
  const mouth = v.open > .5 ? `<ellipse cx="${f1(v.ex * .4)}" cy="${f1(my)}" rx="${f1(v.mw * .7)}" ry="${f1(v.open * .75)}" fill="${line}"/>`
    : `<path d="M${f1(-v.mw + v.ex * .4)} ${f1(my - v.mc * .35)}Q${f1(v.ex * .4)} ${f1(my + v.mc)} ${f1(v.mw + v.ex * .4)} ${f1(my - v.mc * .35)}"/>`;
  return `<g fill="none" stroke="${line}" stroke-width="2.700" stroke-linecap="round"><path d="${brow(-1)}${brow(1)}"/>${mouth}</g>${eye(-1)}${eye(1)}${v.blush ? `<g fill="${C.rose}" opacity=".5"><ellipse cx="-14" cy="6.500" rx="4.500" ry="3"/><ellipse cx="14" cy="6.500" rx="4.500" ry="3"/></g>` : ''}`;
}
export const headMarkup = (v, { skin = C.skin, hair = 'short', hairColor = C.ink } = {}) => `<g fill="${hairColor}">${hair === 'long' ? HAIR.long : ''}</g><circle r="22" fill="${skin}"/><g fill="${hairColor}">${hair === 'long' ? '<path d="M-22 0C-24 -22 -10 -27 0 -27C14 -27 24 -20 22 0C19 -9 14 -14 5 -15C-6 -12 -18 -12 -22 0Z"/>' : HAIR[hair] || ''}</g>${faceMarkup(v)}`;
// A feeling as something to press: a head on the colour of its mood.
export const facePic = (name, o = {}) => pic('-34 -36 68 68', `<rect x="-34" y="-36" width="68" height="68" fill="${MOODS[moodOf(name)]}"/><g transform="translate(0 4)">${headMarkup({ ...FACES.plain, ...faceOf(name) }, o)}</g>`, null, 'face');

// ---------- people ----------
// Feet at 0,0. A person is a handful of numbers: how far they crouch, how they
// lean, where the head and the two hands are.
export const POSES = {
  wave: { crouch: 0, lean: 0, hx: 0, hy: 0, tilt: 4, lx: -31, ly: -62, rx: 45, ry: -176 },
  stand: { crouch: 0, lean: 0, hx: 0, hy: 0, tilt: 0, lx: -30, ly: -60, rx: 30, ry: -60 },
  Anxious: { crouch: .16, lean: 0, hx: 0, hy: 5, tilt: -3, lx: -9, ly: -123, rx: 9, ry: -122 },
  Angry: { crouch: 0, lean: 0, hx: 0, hy: 4, tilt: 0, lx: -25, ly: -76, rx: 25, ry: -76 },
  Sad: { crouch: .1, lean: 5, hx: 5, hy: 13, tilt: 14, lx: -17, ly: -52, rx: 34, ry: -50 },
  Guilty: { crouch: .06, lean: -3, hx: -3, hy: 9, tilt: -11, lx: -34, ly: -58, rx: 22, ry: -142 },
  Calm: { crouch: 0, lean: 0, hx: 0, hy: -1, tilt: 5, lx: -29, ly: -62, rx: 29, ry: -62 },
};
const seg = (ax, ay, bx, by, len, side) => { const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, k = Math.sqrt(Math.max(0, len * len - d * d)) * .92 * side; return `M${f1(ax)} ${f1(ay)}Q${f1((ax + bx) / 2 - (dy / d) * k)} ${f1((ay + by) / 2 + (dx / d) * k)} ${f1(bx)} ${f1(by)}`; };
export function bodyMarkup(p, o = {}) {
  const { shirt = C.teal, skin = C.skin, hair = 'short', hairColor = C.ink, legs = C.ink, back = false, flat = null } = o;
  const col = (c) => flat || c;
  const hy = -56 + 40 * p.crouch, a = (p.lean * Math.PI) / 180;
  const cx = Math.sin(a) * 42, cy = hy - 8 - Math.cos(a) * 42;
  const foot = 12 + 12 * p.crouch, kneel = 53;
  const leg = (d) => seg(d * 9, hy, d * foot, -5, kneel, -d);
  const sh = (d) => [cx + d * 16, cy - 3];
  const [slx, sly] = sh(-1), [srx, sry] = sh(1);
  // Elbows always point outwards.
  const len = p.arm || 62, out = (hand, shoulder) => Math.max(-1, Math.min(1, (hand - shoulder) / 10));
  const armL = seg(slx, sly, p.lx, p.ly, len, out(p.ly, sly)), armR = seg(srx, sry, p.rx, p.ry, len, -out(p.ry, sry));
  const headX = cx + p.hx, headY = cy - 45 + p.hy;
  const arms = `<path d="${armL}${armR}" fill="none" stroke="${col(o.sleeve || shirt)}" stroke-width="13" stroke-linecap="round"/><circle cx="${f1(p.lx)}" cy="${f1(p.ly)}" r="7.500" fill="${col(skin)}"/><circle cx="${f1(p.rx)}" cy="${f1(p.ry)}" r="7.500" fill="${col(skin)}"/>`;
  return `<path d="${leg(-1)}${leg(1)}" fill="none" stroke="${col(legs)}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M${f1(-foot - 5)} -4h${f1(9)}M${f1(foot - 4)} -4h${f1(9)}" stroke="${col(legs)}" stroke-width="9" stroke-linecap="round"/>
<path d="M${f1(cx * .9)} ${f1(cy)}L${f1(cx + p.hx * .6)} ${f1(headY + 12)}" stroke="${col(skin)}" stroke-width="13"/>
<path d="M0 ${f1(hy - 6)}L${f1(cx)} ${f1(cy + 6)}" stroke="${col(shirt)}" stroke-width="42" stroke-linecap="round"/>
${flat ? arms : ''}<g transform="translate(${f1(headX)} ${f1(headY)}) rotate(${f1(p.tilt)})">${flat ? `<circle r="22" fill="${flat}"/><g fill="${flat}">${HAIR[hair]}</g>` : back ? `<circle r="22" fill="${hairColor}"/><g fill="${hairColor}">${HAIR[hair]}</g>` : headMarkup(p, { skin, hair, hairColor })}</g>${flat ? '' : arms}`;
}
export const stance = (name, pose = POSES[name] || POSES.stand) => ({ ...FACES.plain, ...faceOf(name), ...pose });
// A person who can move: puppet.to('Sad') or puppet.to({ crouch: 1 }).
export function puppet(start, o = {}) {
  const el = s('g', { transform: o.at || '' });
  const st = { ...start };
  const go = mover(st, (p) => { el.innerHTML = bodyMarkup(p, o); });
  return { el, to: (x, ms) => go(typeof x === 'string' ? stance(x) : x, ms) };
}

// ---------- 1. one street, one desk, one sofa ----------
const veil = (o) => `fill="#fff" opacity="${o}"`, shade = (o) => `fill="${C.ink}" opacity="${o}"`;
const SETS = {
  street: {
    you: 'translate(150 320) scale(1.16)', back: `<g ${shade(.16)}><path d="M0 60h70v170H0zM84 28h78v202H84zM330 46h84v184h-84zM428 80h92v150h-92z"/></g><g ${veil(.34)}><path d="M14 78h16v20H14zM42 78h16v20H42zM14 116h16v20H14zM98 48h18v22H98zM130 48h18v22h-18zM98 88h18v22H98zM344 66h20v22h-20zM380 66h20v22h-20zM380 108h20v22h-20zM444 100h22v24h-22zM484 100h22v24h-22z"/></g><path d="M0 212h520v40H0z" ${veil(.4)}/><path d="M0 250h520v80H0z" ${shade(.34)}/><g ${veil(.75)}><path d="M20 268h56v7H20zM250 268h56v7h-56zM365 268h56v7h-56zM470 268h50v7h-50z"/></g><path d="M0 298h520v32H0z" ${veil(.5)}/>`,
    over: () => `<g transform="translate(424 246) scale(.66)">${bodyMarkup({ ...stance('Calm'), lean: 6, lx: -36, ly: -66, rx: 34, ry: -56 }, { shirt: C.yellow, back: true, hair: 'bun' })}</g>`,
  },
  desk: {
    you: 'translate(196 338) scale(1.18)', back: `<path d="M300 34h150v112H300z" ${veil(.42)}/><path d="M375 34v112M300 90h150" stroke="${C.ink}" stroke-opacity=".28" stroke-width="5"/><g ${shade(.18)}><path d="M36 56h84v9H36zM36 112h84v9H36z"/><path d="M44 26h11v30H44zM59 20h9v36h-9zM72 30h13v26H72zM52 82h12v30H52zM90 88h22v24H90z"/></g>`,
    over: () => `<path d="M0 254h520v76H0z" fill="${C.ink}"/><path d="M0 250h520v14H0z" fill="${C.lilac}"/><g transform="translate(306 168)"><path d="M0 0h148a10 10 0 0 1 10 10v54a10 10 0 0 1-10 10H34L14 90V74H0a10 10 0 0 1-10-10V10A10 10 0 0 1 0 0Z" fill="${C.paper}"/></g><g transform="translate(278 190)"><rect x="-8" y="0" width="38" height="66" rx="6" fill="${C.ink}"/><rect x="-4" y="6" width="30" height="50" rx="2" fill="${C.yellow}"/></g>`,
    words: [[370, 200, 'Can we talk'], [370, 224, 'tomorrow?']],
  },
  sofa: {
    you: 'translate(180 300) scale(1.05)', back: `<g ${veil(.3)}><circle cx="70" cy="74" r="34"/></g><path d="M68 74v-60" stroke="${C.ink}" stroke-opacity=".25" stroke-width="4"/><path d="M42 168a26 26 0 0 1 26-26h224a26 26 0 0 1 26 26v100H42z" ${shade(.36)}/><path d="M22 206a20 20 0 0 1 40 0v72H22zM298 206a20 20 0 0 1 40 0v72h-40z" ${shade(.5)}/><path d="M0 286h520v44H0z" ${veil(.3)}/><path d="M50 244h260v40H50z" ${shade(.5)}/>`,
    over: () => `<g transform="translate(352 34) rotate(5)"><rect width="140" height="150" rx="4" fill="${C.paper}"/><rect x="10" y="10" width="120" height="100" fill="${C.yellow}"/><g transform="translate(38 118) scale(.43)">${bodyMarkup({ ...stance('Calm'), rx: 40, ry: -178, mc: 7 }, { shirt: C.rose, hair: 'long' })}</g><g transform="translate(70 118) scale(.46)">${bodyMarkup({ ...stance('Calm'), rx: 42, ry: -176, lx: -42, ly: -176, mc: 7 }, { shirt: C.teal, hair: 'curly', skin: '#8a5636' })}</g><g transform="translate(103 118) scale(.43)">${bodyMarkup({ ...stance('Calm'), lx: -40, ly: -178, mc: 7 }, { shirt: C.plum, hair: 'bun' })}</g><path d="M10 110h120v40H10z" fill="${C.paper}"/><g fill="${C.rose}"><circle cx="30" cy="24" r="6"/><circle cx="112" cy="20" r="5"/></g><g fill="${C.teal}"><circle cx="48" cy="18" r="4"/><circle cx="92" cy="27" r="6"/></g></g>`,
    sit: true,
  },
};
const POSE_DESK = { Anxious: {}, Angry: { lx: -32, ly: -66, rx: 32, ry: -66 }, wave: { rx: 30, ry: -60 } };
export function scene(set, mood = null, label) {
  const S = SETS[set], name = mood ? moodOf(mood) : null;
  const pose = () => { const n = mood ? moodOf(mood) : set === 'street' ? 'wave' : 'stand'; const p = { ...stance(n) }; if (n === 'wave') Object.assign(p, FACES.Calm); if (set === 'desk') Object.assign(p, POSE_DESK[n]); if (S.sit) { const drop = 24; p.crouch = .8; for (const k of ['ly', 'ry']) p[k] += drop; } return p; };
  const bg = s('rect', { width: 520, height: 330, fill: MOODS[name || 'plain'], class: 'world' });
  const you = puppet(pose(), { at: S.you, shirt: C.paper, sleeve: C.paper, legs: C.ink, hair: 'short' });
  const el = pic('0 0 520 330', [bg, g(S.back), you.el, g(S.over()), ...(S.words || []).map(([x, y, t]) => s('text', { x, y, class: 'pt-text', 'text-anchor': 'middle' }, t))], label, 'scene');
  el.feel = (m) => { mood = m; bg.setAttribute('fill', MOODS[m ? moodOf(m) : 'plain']); you.to(pose()); };
  return el;
}

// ---------- 2. the twelve traps ----------
// One rule for all twelve: yellow is the part that tricks you.
const Y = C.yellow, P = C.paper, W = '#8f74b8';
const pawn = (x, y, k = 1, c = P) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><circle cy="-30" r="9"/><path d="M-13 0C-13 -14 -9 -20 0 -20C9 -20 13 -14 13 0Z"/></g>`;
const dots = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const TRAP_ART = {
  absolute: `<path d="M53 22A38 38 0 0 0 53 98Z" fill="${P}"/><path d="M67 22A38 38 0 0 1 67 98Z" fill="${C.ink}"/><path d="M61 12L55 36L65 54L55 74L63 92L58 110" fill="none" stroke="${Y}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`,
  general: `<circle cx="22" cy="98" r="9" fill="${P}"/><g fill="${Y}">${dots(24, (i) => { const j = i + 1, c = j % 5, r = Math.floor(j / 5); return `<circle cx="${22 + c * 19}" cy="${98 - r * 19}" r="${f1(6.5 - (c + r) * .25)}"/>`; })}</g>`,
  catastrophe: `<path d="M8 104h104" stroke="${W}" stroke-width="4" stroke-linecap="round"/><g transform="rotate(24 18 102)"><rect x="12" y="84" width="6" height="18" rx="1.500" fill="${P}"/></g><g transform="rotate(16 36 102)"><rect x="28" y="70" width="9" height="32" rx="2" fill="${P}"/></g><g transform="rotate(8 58 102)"><rect x="48" y="48" width="13" height="54" rx="2" fill="${P}"/></g><rect x="78" y="12" width="28" height="90" rx="3" fill="${Y}"/>`,
  mindread: `<g transform="translate(38 108) scale(1.350)">${pawn(0, 0, 1, P)}</g><path d="M56 22a16 16 0 0 1 16-14h26a16 16 0 0 1 16 16v14a16 16 0 0 1-16 16H76L60 66l3-17a16 16 0 0 1-7-13z" fill="${Y}"/><path d="M78 23.500a7.500 7.500 0 1 1 9.500 8.500v4" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><circle cx="87.500" cy="44" r="3" fill="${C.ink}"/>`,
  fortune: `<path d="M32 106L40 86h40l8 20z" fill="${W}"/><circle cx="60" cy="52" r="40" fill="${P}"/><path d="M40 58a11 11 0 0 1 3-21a15 15 0 0 1 28-3a12 12 0 0 1 8 24z" fill="${C.ink}"/><path d="M62 54L52 68h9l-4 14l16-19h-9l5-9z" fill="${Y}"/>`,
  emotional: `<path d="M60 102C20 74 12 54 16 38C20 20 44 14 60 36C76 14 100 20 104 38C108 54 100 74 60 102Z" fill="${Y}"/><path d="M41 54L55 69L82 40" fill="none" stroke="${C.ink}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  should: `<rect x="64" y="8" width="30" height="100" rx="3" fill="${Y}"/><path d="M64 22h14M64 36h9M64 50h14M64 64h9M64 78h14M64 92h9" stroke="${C.ink}" stroke-width="4"/>${pawn(34, 108, 1.12)}<path d="M14 108h92" stroke="${W}" stroke-width="4" stroke-linecap="round"/>`,
  label: `${pawn(46, 110, 2.05)}<path d="M50 52L70 60" stroke="${C.ink}" stroke-width="3"/><path d="M62 58l12-13h34a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H74z" fill="${Y}"/><circle cx="74" cy="61" r="3.600" fill="${C.ink}"/><path d="M84 56h20M84 66h14" stroke="${C.ink}" stroke-width="4.500" stroke-linecap="round"/>`,
  personal: `${pawn(60, 84, 1.25)}<g fill="none" stroke="${Y}" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="translate(60 62) rotate(${a})"><path d="M52 0H36M43 -7L36 0L43 7"/></g>`).join('')}</g>`,
  filter: `<g fill="${P}">${dots(9, (i) => (i === 4 ? '' : `<circle cx="${24 + (i % 3) * 30}" cy="${24 + Math.floor(i / 3) * 30}" r="8.500"/>`))}</g><circle cx="54" cy="54" r="25" fill="${C.plum}"/><circle cx="54" cy="54" r="15" fill="${C.ink}"/><circle cx="54" cy="54" r="25" fill="none" stroke="${Y}" stroke-width="6.500"/><path d="M73 73L102 102" stroke="${Y}" stroke-width="11" stroke-linecap="round"/>`,
  discount: `<g transform="translate(58 34) rotate(16)"><path d="M0 -27L8 -9L27 -7L12.500 5.500L17 24L0 14L-17 24L-12.500 5.500L-27 -7L-8 -9Z" fill="${P}"/></g><path d="M26 60h68l-7 50H33z" fill="${Y}"/><path d="M20 58h80" stroke="${Y}" stroke-width="7" stroke-linecap="round"/><path d="M48 72l2 28M60 72v28M72 72l-2 28" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`,
  compare: `<path d="M62 48h42v60H62z" fill="${Y}"/>${pawn(83, 48, 1)}${pawn(32, 108, 1)}<path d="M10 108h100" stroke="${W}" stroke-width="4" stroke-linecap="round"/>`,
};
export const trapPic = (id, found = true) => pic('0 0 120 120', found ? TRAP_ART[id] : `<path d="M44 46a16 16 0 1 1 22 15c-4 2-6 5-6 10v3" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" opacity=".55"/><circle cx="60" cy="90" r="5" fill="currentColor" opacity=".55"/>`, null, 'trap-pic');

// ---------- 3. someone holding a sentence up ----------
// The heavier the wording, the lower they go.
export function carry(textEl, value, { shirt = C.plum, hair = 'short' } = {}) {
  const at = (v) => { const k = Math.max(0, Math.min(100, v)) / 100, up = Math.max(0, (18 - v) / 18), c = k ** 1.15; const y = -190 + 62 * c; const face = k > .5 ? FACES.Strain : FACES.Calm, m = Math.min(1, Math.abs(k - .5) * 2);
    const mix = Object.fromEntries(Object.keys(FACES.plain).map((q) => [q, FACES.plain[q] + ((face[q] ?? 0) - FACES.plain[q]) * m]));
    return { ...mix, crouch: c * .98, lean: 0, hx: 0, hy: 14 * c, tilt: 0, lx: -40 - 22 * c, ly: y + up * 126, rx: 40 + 22 * c, ry: y + up * 126, arm: 86, lift: -up * 26, top: y }; };
  const el = s('svg', { viewBox: '-130 -200 260 206', class: 'pic carrier', 'aria-hidden': 'true' });
  const body = s('g'); el.append(body);
  const root = h('div', { class: 'carry' }, textEl, el);
  const st = at(value);
  const go = mover(st, (p) => { body.innerHTML = bodyMarkup(p, { shirt, hair }); const k = (el.clientHeight || 206) / 206; textEl.style.setProperty('transform', `translateY(${f1((200 + p.top - 9 + p.lift) * k)}px)`); }, { ms: 480 });
  root.set = (v, ms) => { textEl.setWeight?.(v); go(at(v), ms); };
  requestAnimationFrame(() => go(at(value), 0));
  new ResizeObserver(() => go({ ...st }, 0)).observe(el);
  return root;
}

// ---------- 4. the balance ----------
export const KIND_ART = {
  fact: '<path d="M-13 0C-8 -8 8 -8 13 0C8 8 -8 8 -13 0Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle r="4" fill="currentColor"/>',
  feeling: '<path d="M0 11C-11 3 -13 -2 -12 -6C-10 -12 -3 -12 0 -5C3 -12 10 -12 12 -6C13 -2 11 3 0 11Z" fill="currentColor"/>',
  guess: '<path d="M-5.500 -5a5.700 5.700 0 1 1 8.500 5c-2 1.200 -3 2.400 -3 4.500" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/><circle cy="10" r="2.400" fill="currentColor"/>',
};
export const kindOf = (kind) => ({ observed: 'fact', reported: 'fact', feeling: 'feeling', guess: 'guess', prediction: 'guess' }[kind] || 'fact');
export const kindPic = (k) => pic('-16 -16 32 32', KIND_ART[k], null, 'kind');
const SIZE = { count: () => 44, weigh: (w) => [0, 30, 46, 64][w] };
function stack(items, mode) {
  let k = 1, out;
  for (;;) {
    out = []; let x = 0, y = 0, tall = 0; const width = 168; const rows = [[]];
    const list = [...items].sort((a, b) => (mode === 'weigh' ? b.w - a.w : 0));
    for (const it of list) { const z = SIZE[mode](it.w) * k; if (x + z > width && x) { y += tall + 3; x = 0; tall = 0; rows.push([]); } out.push({ it, z, x: x + z / 2, y: -(y + z / 2), row: rows.length - 1 }); rows.at(-1).push(z); x += z + 3; tall = Math.max(tall, z); }
    if (y + tall <= 132 || k < .35) { for (const o of out) { const r = rows[o.row]; o.x -= (r.reduce((a, b) => a + b, 0) + 3 * (r.length - 1)) / 2; } return out; }
    k *= .88;
  }
}
// items: [{ id, side: 'for' | 'against', w: 1..3, k: 'fact' | 'feeling' | 'guess', text }]
export function balance({ onpick } = {}) {
  const beam = s('g'), pans = { for: s('g'), against: s('g') }, blocks = new Map();
  const colour = { for: C.rose, against: C.teal };
  for (const side of ['for', 'against']) pans[side].append(g(`<path d="M0 0L-84 150M0 0L84 150" stroke="currentColor" stroke-width="3" stroke-opacity=".6" fill="none"/><path d="M-98 150H98C92 172 60 180 0 180C-60 180 -92 172 -98 150Z" fill="currentColor"/>`));
  const frame = g(`<path d="M300 66V338" stroke="currentColor" stroke-width="12"/><path d="M222 352C226 336 260 330 300 330C340 330 374 336 378 352Z" fill="currentColor"/>`);
  beam.append(g(`<path d="M-186 0H186" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><circle r="15" fill="${C.yellow}" stroke="currentColor" stroke-width="6"/><circle cx="-186" r="7" fill="currentColor"/><circle cx="186" r="7" fill="currentColor"/>`));
  const el = s('svg', { viewBox: '0 0 600 360', class: 'pic balance', role: 'img' }, frame, pans.for, pans.against, beam);
  const go = mover({ a: 0 }, ({ a }) => {
    const r = (a * Math.PI) / 180, dx = 186 * Math.cos(r), dy = 186 * Math.sin(r);
    beam.setAttribute('transform', `translate(300 66) rotate(${f1(a * 1)})`);
    pans.for.setAttribute('transform', `translate(${f1(300 - dx)} ${f1(66 - dy)})`);
    pans.against.setAttribute('transform', `translate(${f1(300 + dx)} ${f1(66 + dy)})`);
  }, { ms: 900, spring: 2.6 });
  el.set = (items, mode = 'weigh') => {
    const sum = (side) => items.filter((i) => i.side === side).reduce((a, i) => a + (mode === 'weigh' ? i.w : 1), 0);
    const F = sum('for'), A = sum('against'), live = new Set();
    for (const side of ['for', 'against']) for (const b of stack(items.filter((i) => i.side === side), mode)) {
      live.add(b.it.id);
      let e = blocks.get(b.it.id);
      if (!e || e.side !== side) {
        e?.node.remove();
        const node = s('g', { class: 'block-w', ...(onpick ? { onclick: () => onpick(b.it.id) } : {}) }, s('title', {}, b.it.text), s('rect', { x: -22, y: -22, width: 44, height: 44, rx: 6, fill: colour[side] }), g(KIND_ART[b.it.k], { color: C.paper }));
        pans[side].append(node);
        e = { side, node, move: mover({ x: b.x, y: 145 + b.y - 120, z: b.z / 44, o: 0 }, (q) => { node.setAttribute('transform', `translate(${f1(q.x)} ${f1(q.y)}) scale(${Math.max(.01, Math.round(q.z * 1000) / 1000)})`); node.setAttribute('opacity', f1(Math.min(1, Math.max(0, q.o)))); }, { ms: 560, spring: .8 }) };
        blocks.set(b.it.id, e);
      }
      e.move({ x: b.x, y: 149 + b.y, z: b.z / 44, o: 1 });
    }
    for (const [id, e] of blocks) if (!live.has(id)) { e.node.remove(); blocks.delete(id); }
    go({ a: F + A ? Math.max(-15, Math.min(15, ((A - F) / (F + A)) * 24)) : 0 });
    el.setAttribute('aria-label', `A balance. Supports it: ${F}. Doesn’t fit it: ${A}. ${F === A ? 'Level.' : F > A ? 'It tips towards the thought.' : 'It tips away from the thought.'}`);
    return [F, A];
  };
  el.set([]);
  return el;
}

// ---------- 5. three ways on ----------
const ROADS = {
  go: `<rect width="120" height="120" fill="${C.mint}"/><path d="M58 70C50 84 64 90 57 106" fill="none" stroke="${C.ink}" stroke-width="3.500" stroke-linecap="round"/><path d="M58 12C78 12 88 28 86 42C84 58 68 68 58 70C48 68 32 58 30 42C28 28 38 12 58 12Z" fill="${C.rose}"/><path d="M52 74L58 67L64 74Z" fill="${C.rose}"/>`,
  plan: `<rect width="120" height="120" fill="${C.yellow}"/><path d="M12 108V88H36V68H60V48H84V108Z" fill="${C.ink}"/><path d="M84 108V48" stroke="${C.ink}" stroke-width="6"/><path d="M78 48V12" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M80 12L108 22L80 33Z" fill="${C.rose}"/>`,
  find: `<rect width="120" height="120" fill="${C.sky}"/><circle cx="52" cy="50" r="28" fill="${C.paper}" stroke="${C.ink}" stroke-width="9"/><path d="M73 72L100 100" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/><path d="M45 43a8 8 0 1 1 11 8c-3 1.500 -4 3 -4 6" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="64" r="3" fill="${C.ink}"/>`,
};
export const roadPic = (k) => pic('0 0 120 120', ROADS[k], null, 'road');

// ---------- 6. the shadow ----------
const listener = (x, y, k, hair, turn) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-42 70C-42 34 -28 24 0 24C28 24 42 34 42 70Z" fill="${C.ink}"/><g fill="${C.ink}" transform="rotate(${turn})"><circle r="24"/>${HAIR[hair]}</g></g>`;
export function shadowStage() {
  const wall = g(`<rect width="900" height="470" fill="#e9b44c"/><rect y="372" width="900" height="98" fill="#b77a2c"/>`);
  const shade_ = s('g'), bubble = s('g'), table = g(`<path d="M150 402h600l58 68H92z" fill="${C.wine}"/>${listener(214, 402, 1.2, 'curly', -4)}${listener(446, 418, 1.28, 'bun', 0)}${listener(688, 402, 1.2, 'short', 4)}`);
  const you = puppet({ ...stance('Anxious'), ...POSES.stand }, { at: 'translate(450 384) scale(1.02)', shirt: C.teal, hair: 'short' });
  const el = pic('0 0 900 470', [wall, shade_, you.el, bubble, table], ' ', 'shadow-stage');
  const draw = mover({ b: 90 }, ({ b }) => {
    const k = .95 + (b / 100) * 1.3, big = Math.max(0, Math.min(1, (b - 34) / 40));
    // A shadow of the same person. The more the worry is believed, the more it has a face of its own.
    shade_.innerHTML = `<g transform="translate(${f1(450 + 62 * (1 - b / 160))} 384) scale(${f1(k * 100) / 100} ${f1(k * 100) / 100})" opacity=".9">${bodyMarkup({ ...POSES.stand, ...FACES.plain, lx: -34 - 26 * big, ly: -60 - 46 * big, rx: 34 + 26 * big, ry: -60 - 46 * big }, { flat: C.plum, hair: 'short' })}<g transform="translate(0 -151)" opacity="${f1(big)}"><path d="M-14 -7L-4 -2L-13 2ZM14 -7L4 -2L13 2Z" fill="${C.yellow}"/><path d="M-13 6Q0 11 13 6Q9 18 0 18Q-9 18 -13 6Z" fill="${C.yellow}"/><path d="M-7 8L-5 12L-2.500 9L0 13L2.500 9L5 12L7 8" fill="none" stroke="${C.plum}" stroke-width="1.500"/></g></g>`;
  }, { ms: 700 });
  el.set = (b, ms) => { draw({ b }, ms); el.setAttribute('aria-label', `You stand in a meeting. The shadow behind you is ${b} out of 100.`); };
  el.act = (kind) => {
    fillBubble(bubble, kind);
    you.to({ ...faceOf(kind === 'fine' ? 'Calm' : kind === 'bad' ? 'Embarrassed' : kind === 'avoid' ? 'Numb' : 'Anxious'), blush: 0, ...(kind === 'fine' ? { ...POSES.stand, rx: 52, ry: -128 } : kind === 'bad' ? { ...POSES.Guilty } : kind === 'avoid' ? { ...POSES.Anxious, lx: -7, ly: -132, rx: 7, ry: -132 } : POSES.stand) }, 380);
  };
  el.set(90, 0);
  return el;
}
function fillBubble(b, kind) {
  b.innerHTML = kind === 'fine' ? `<g transform="translate(540 214)"><path d="M12 0h84a12 12 0 0 1 12 12v36a12 12 0 0 1-12 12H26L4 76l5-20a12 12 0 0 1-9-12V12A12 12 0 0 1 12 0Z" fill="${C.paper}"/><path d="M20 22h66M20 38h44" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/></g>`
    : kind === 'bad' ? `<g transform="translate(540 214)"><path d="M12 0h84a12 12 0 0 1 12 12v36a12 12 0 0 1-12 12H26L4 76l5-20a12 12 0 0 1-9-12V12A12 12 0 0 1 12 0Z" fill="${C.paper}"/><path d="M20 22h30M58 22h10M20 38h12" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/></g><g fill="none" stroke="${C.paper}" stroke-width="7" stroke-linecap="round"><path d="M738 330q9 -9 4 -22M758 340q17 -13 13 -34M722 318q3 -5 2 -12"/></g>` : '';
}
// One small figure for each day, as tall as the worry was.
export function dayPic(b, kind) {
  const k = .3 + (b / 100) * .7;
  return pic('-48 -190 96 196', `<g transform="scale(${f1(k * 100) / 100})">${bodyMarkup({ ...POSES.stand, ...FACES.plain }, { flat: 'currentColor', hair: 'short' })}</g>`, null, 'day ' + kind);
}

// ---------- the small pictures for each experiment ----------
const box = (c, inner) => `<rect width="240" height="180" fill="${c}"/>${inner}`;
const bars = (x, y, w, c = C.ink) => `<g fill="${c}">${w.map(([a, b, l]) => `<rect x="${x + a}" y="${y + b}" width="${l}" height="15" rx="3"/>`).join('')}</g>`;
const mini = (x, y, id, c = C.plum) => `<g transform="translate(${x} ${y}) scale(.6)"><rect width="120" height="120" rx="12" fill="${c}"/>${TRAP_ART[id]}</g>`;
const THUMBS = {
  moment: () => ['Anxious', 'Calm', 'Angry', 'Sad'].map((n, i) => `<g transform="translate(${(i % 2) * 120} ${Math.floor(i / 2) * 90})"><rect width="120" height="90" fill="${MOODS[n]}"/><g transform="translate(60 50) scale(1.450)">${headMarkup({ ...FACES.plain, ...FACES[n] }, { hair: 'short' })}</g></g>`).join(''),
  traps: () => box(C.lilac, ['mindread', 'fortune', 'filter', 'emotional', 'compare', 'personal'].map((id, i) => mini(6 + (i % 3) * 78, 14 + Math.floor(i / 3) * 80, id)).join('')),
  defuse: () => box(C.yellow, `${bars(42, 22, [[0, 0, 92], [100, 0, 56], [22, 22, 112]])}<g transform="translate(120 172) scale(.94)">${bodyMarkup({ ...stance('Strain'), crouch: .7, hy: 5, lx: -52, ly: -114, rx: 52, ry: -114 }, { shirt: C.plum, hair: 'bun' })}</g>`),
  sort: () => box(C.sky, `<g stroke="${C.ink}" fill="none" stroke-linecap="round"><path d="M120 40V160" stroke-width="7"/><path d="M44 54L196 26" stroke-width="7"/><path d="M44 54L18 116M44 54L70 116M196 26L170 88M196 26L222 88" stroke-width="2.500"/></g><path d="M86 168q4 -12 34 -12t34 12z" fill="${C.ink}"/><path d="M10 116h68q-6 14 -34 14t-34 -14zM162 88h68q-6 14 -34 14t-34 -14z" fill="${C.ink}"/><circle cx="120" cy="40" r="8" fill="${C.yellow}" stroke="${C.ink}" stroke-width="4"/><g fill="${C.teal}"><rect x="17" y="84" width="30" height="30" rx="4"/><rect x="49" y="90" width="24" height="24" rx="4"/></g><g fill="${C.rose}">${dots(6, (i) => `<rect x="${171 + (i % 4) * 13}" y="${75 - Math.floor(i / 4) * 13}" width="11" height="11" rx="2"/>`)}</g>`),
  cases: () => box(C.mint, `${[['Sad', 'long', C.rose, C.skin], ['Anxious', 'curly', C.yellow, '#8a5636'], ['plain', 'short', C.plum, '#d29a6c']].map(([m, hair, shirt, skin], i) => `<g transform="translate(${46 + i * 74} 214) scale(.98)">${bodyMarkup({ ...stance('stand'), ...FACES[m] }, { shirt, hair, skin })}</g>`).join('')}`),
  avoid: () => box('#e9b44c', `<g transform="translate(136 196) scale(1.080)" opacity=".95">${bodyMarkup({ ...POSES.stand, ...FACES.plain, lx: -58, ly: -104, rx: 58, ry: -104 }, { flat: C.plum, hair: 'short' })}<g transform="translate(0 -151)"><path d="M-14 -7L-4 -2L-13 2ZM14 -7L4 -2L13 2Z" fill="${C.yellow}"/><path d="M-13 6Q0 11 13 6Q9 18 0 18Q-9 18 -13 6Z" fill="${C.yellow}"/></g></g><g transform="translate(92 176) scale(.5)">${bodyMarkup({ ...stance('Anxious') }, { shirt: C.teal, hair: 'short' })}</g>`),
  own: () => box(C.rose, `<path d="M78 14h118a20 20 0 0 1 20 20v28a20 20 0 0 1-20 20h-88L82 98l4-18a20 20 0 0 1-28-18V34a20 20 0 0 1 20-20Z" fill="${C.paper}"/><path d="M84 48h8M118 48h40M176 48h8" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/><g transform="translate(60 246) scale(1.080)">${bodyMarkup({ ...stance('plain'), ...FACES.plain, ly: -3 }, { shirt: C.yellow, hair: 'bun' })}</g>`),
};
export const thumb = (id) => pic('0 0 240 180', THUMBS[id](), null, 'thumb');
