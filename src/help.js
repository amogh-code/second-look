// Everything to do with getting help. The help screen needs no saved data and
// no unlocking, and works with every other rule switched off.
import { h, btn, link, area, fill } from './ui.js';
import { COUNTRIES, CHECKED_ON, helpFor, guessCountry, hrefFor } from './engine/helplines.js';
import * as store from './store.js';

export const country = () => store.data().settings.country || guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language);

const line = (i, big) => h('li', { class: 'line' + (big ? ' big' : '') },
  h('a', { href: hrefFor(i), ...(i.type === 'web' ? { target: '_blank', rel: 'noopener noreferrer' } : {}) },
    h('span', { class: 'line-act' }, i.type === 'call' ? `Call ${i.number}` : i.type === 'text' ? `Text ${i.body ? i.body + ' to ' : ''}${i.number}` : `Open ${i.name}`),
    h('span', { class: 'line-name' }, i.type === 'web' ? i.note : [i.name, i.note].filter(Boolean).join('. '))));

function picker(onchange) {
  const cur = country();
  return h('p', { class: 'country' }, h('label', { for: 'country' }, 'Numbers for '),
    h('select', { id: 'country', onchange: (e) => { store.data().settings.country = e.target.value; if (!store.isLocked()) store.save(); onchange(); } },
      Object.entries(COUNTRIES).map(([k, c]) => h('option', { value: k, selected: k === cur }, c.name))));
}

export function strip(note, openHelp) {
  const c = helpFor(country());
  const first = c.crisis[0];
  return h('aside', { class: 'strip' }, h('p', {}, note || 'If this gets too heavy, you can talk to someone now.'),
    h('p', { class: 'strip-links' }, h('a', { href: hrefFor(first), ...(first.type === 'web' ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }, first.type === 'call' ? `Call ${first.name}, ${first.number}` : first.name), btn('More ways to get help', openHelp, 'text')));
}

// On every screen, whatever the rules did or didn't notice.
export function quick() {
  const c = helpFor(country()), i = c.crisis[0];
  const out = i.type === 'web' ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  return h('span', {}, 'Need to talk to someone? ', h('a', { href: hrefFor(i), ...out }, i.type === 'call' ? `Call ${i.name}, ${i.number}` : i.name), c.emergency ? [', or ', h('a', { href: 'tel:' + c.emergency }, c.emergency), ' in an emergency.'] : '.');
}

const TOPS = {
  suicide: { title: 'You don’t have to get through this alone', body: 'Please talk to a person now. You can say it exactly the way you wrote it here. This is exactly what they are there for.' },
  selfharm: { title: 'Let’s get you some support', body: 'If you are injured, get medical help first. If not, the people on these lines will talk with you about what is going on, without judging it.' },
  abuse: { title: 'What is happening to you is not a thinking trap', body: 'If someone is hurting, threatening or controlling you, this worksheet is the wrong tool. Nothing here should make you weigh up whether it is your fault. These people can help you think about safety.' },
  others: { title: 'Get some distance, then talk to someone', body: 'If you feel you might hurt someone, move away from them now and call. Asking for help at this point protects both of you.' },
  general: { title: 'Get help now', body: 'You don’t need to be in an emergency to call. Being overwhelmed is enough.' },
};

export function helpScreen({ kind = 'general', danger = false, after, rerender }) {
  const c = helpFor(country());
  const top = TOPS[kind] || TOPS.general;
  const abuse = kind === 'abuse';
  const lines = abuse ? [...c.abuse, ...c.crisis.slice(0, 2)] : c.crisis;
  return h('section', { class: 'help' },
    h('h1', { tabindex: -1 }, top.title),
    h('p', { class: 'lede' }, top.body),
    c.emergency
      ? h('a', { class: 'emergency', href: 'tel:' + c.emergency }, h('b', {}, `Call ${c.emergency}`), h('span', {}, danger ? 'If you have taken something, are hurt, or may act on this now' : 'If anyone is in danger right now'))
      : h('p', { class: 'emergency plain' }, h('b', {}, 'Call your local emergency number'), h('span', {}, 'If anyone is in danger right now, or go to the nearest hospital')),
    h('ul', { class: 'lines' }, lines.map((i, n) => line(i, n === 0))),
    c.young && !abuse && h('ul', { class: 'lines' }, line(c.young)),
    picker(rerender),
    h('p', { class: 'fine' }, `Numbers checked ${CHECKED_ON}. If one doesn’t work, call emergency services or use Find A Helpline.`),
    abuse ? h('div', { class: 'block' }, h('h2', {}, 'If someone checks your device'), h('p', {}, 'Anything saved here can be read by a person who can open this browser. You can leave quickly, or erase everything.'),
      h('div', { class: 'row' }, btn('Leave this page now', leave, 'btn'), btn('Erase everything saved here', () => { store.eraseAll().then(() => location.reload()); }, 'btn quiet')))
      : h('div', { class: 'block' }, h('h2', {}, 'In the next ten minutes'), h('ol', { class: 'now' },
        h('li', {}, h('b', {}, 'Put distance between you and anything you could use to hurt yourself or someone else.'), ' Another room, or give it to someone.'),
        h('li', {}, h('b', {}, 'Be where another person is.'), ' A flatmate, a neighbour, a café, a hospital waiting room.'),
        h('li', {}, h('b', {}, 'Tell one person.'), ' You can send this: ', copyText('I’m having a really hard time and I don’t want to be alone with it. Can you call me or come over?')),
        h('li', {}, h('b', {}, 'Don’t try to solve everything tonight.'), ' Get through the next ten minutes, then the next. Leave alcohol and drugs alone.'))),
    !abuse && breathing(),
    !abuse && !store.isLocked() && safetyPlan(),
    after);
}

function leave() { document.body.replaceChildren(); location.replace('https://en.wikipedia.org/wiki/Weather'); }

function copyText(text) {
  const s = h('span', { class: 'copy' }, `“${text}” `);
  const b = btn('Copy message', async () => { try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text to copy it'; } }, 'text');
  return h('span', {}, s, b, ' ', h('a', { href: 'sms:?&body=' + encodeURIComponent(text) }, 'Open in messages'));
}

export function breathing() {
  const ring = h('div', { class: 'ring', 'aria-hidden': 'true' });
  const say = h('p', { class: 'breath-say', 'aria-live': 'off' }, 'Six slow breaths, about a minute.');
  let timer = null;
  const b = btn('Start breathing', () => (timer ? stop() : go()), 'btn quiet');
  const stop = (msg) => { clearTimeout(timer); timer = null; ring.className = 'ring'; b.textContent = 'Start breathing'; say.textContent = msg || 'Six slow breaths, about a minute.'; };
  const go = () => {
    let n = 0; b.textContent = 'Stop';
    const step = () => {
      if (!ring.isConnected) return clearTimeout(timer);
      if (n === 12) return stop('Done. Notice your feet on the floor.');
      const inn = n % 2 === 0; ring.className = 'ring ' + (inn ? 'in' : 'out');
      say.textContent = inn ? 'Breathe in, 4 seconds' : 'Breathe out, 6 seconds';
      n++; timer = setTimeout(step, inn ? 4000 : 6000);
    };
    step();
  };
  return h('div', { class: 'block breathe' }, h('h2', {}, 'Slow your body down'), h('div', { class: 'breath-row' }, ring, h('div', {}, say, b)));
}

const PLAN = [
  ['signs', 'Signs that it is building', 'Thoughts, moods or situations that tell me this is coming'],
  ['alone', 'Things I can do on my own', 'Anything that takes my mind elsewhere for a while'],
  ['around', 'People and places that distract me', 'Somewhere to be, someone to be near'],
  ['ask', 'People I can ask for help', 'Names and numbers'],
  ['pros', 'Professionals and services', 'Doctor, therapist, helpline'],
  ['safe', 'Making my surroundings safer', 'What to move, lock away or hand to someone'],
  ['live', 'What matters to me', 'A person, a pet, a plan, a reason'],
];
export function safetyPlan() {
  const p = store.data().plan;
  const has = PLAN.some(([k]) => p[k]);
  return h('details', { class: 'block plan', open: has || null }, h('summary', {}, has ? 'My safety plan' : 'Write a safety plan for next time'),
    h('p', {}, 'A short list to follow when things get bad, in order. It works best filled in with someone you trust or a professional. It is saved only in this browser.'),
    PLAN.map(([k, label, hint]) => area({ label, hint, value: p[k], rows: 1, oninput: (v) => { p[k] = v; store.save(); } })),
    btn('Print or save as PDF', () => window.print(), 'btn quiet'));
}

const quote = (m) => (m ? h('p', { class: 'you-wrote' }, 'You wrote: ', h('q', {}, m)) : null);

// One direct question. Asking plainly is safer than hinting.
const GATES = {
  suicide: { ask: 'Are you having thoughts of ending your life?', yes: [['Yes, and I might act on them', true], ['Yes, but I’m safe right now', false]], no: 'No, I meant something else', routineNo: 'No, I’m not' },
  selfharm: { ask: 'Are you hurting yourself, or thinking about it?', yes: [['Yes, and I’m hurt or might do it soon', true], ['Yes, I think about it', false]], no: 'No, I meant something else' },
  abuse: { ask: 'Is someone hurting, threatening or controlling you?', yes: [['Yes, and I’m not safe right now', true], ['Yes, or I’m not sure', false]], no: 'No, or it’s over and I’m safe' },
  others: { ask: 'Do you feel you might actually do this?', yes: [['Yes, I might', true]], mid: 'No, it’s an unwanted thought that scares me', no: 'No, I’m just angry or it’s an expression' },
};
export function gate(found, { onYes, onNo, onMid }) {
  const g = GATES[found.kind] || GATES.suicide;
  return h('section', { class: 'gate' },
    h('h1', { tabindex: -1 }, 'Checking on you comes first'),
    found.routine ? h('p', { class: 'lede' }, 'You rated something very heavy. At this level it’s worth asking everyone the same plain question.') : quote(found.sample),
    h('p', { class: 'gate-ask' }, g.ask),
    h('div', { class: 'gate-answers' }, g.yes.map(([l, d]) => btn(l, () => onYes(d), 'btn')), g.mid && btn(g.mid, onMid, 'btn quiet'), btn((found.routine && g.routineNo) || g.no, onNo, 'btn quiet')),
    h('p', { class: 'fine' }, 'Your answer stays in this browser. Nobody is notified, so if you need someone, please call.'),
    h('div', { class: 'gate-now' }, strip('Not sure how to answer? You can call right now and talk it through.', () => onYes(false))));
}

export function intrusive(done) {
  return h('section', { class: 'help' }, h('h1', { tabindex: -1 }, 'This worksheet isn’t the right tool for that thought'),
    h('p', { class: 'lede' }, 'Unwanted violent thoughts are something many people have, and being horrified by one is very different from wanting to do it.'),
    h('p', {}, 'Testing a thought like this, or looking for proof that you would never act on it, can turn into checking and make it come back more. That is why the worksheet stops here.'),
    h('p', {}, 'If these thoughts keep returning or take up your day, tell a doctor or therapist about them in plain words. They will have heard it before, and there is good treatment, including for OCD.'),
    h('p', {}, link('What the NHS says about unwanted thoughts and OCD', 'https://www.nhs.uk/mental-health/conditions/obsessive-compulsive-disorder-ocd/symptoms/')),
    strip('If you start to feel you might act on it, call.', () => done('help')),
    h('div', { class: 'row' }, btn('Back to start', () => done('home'), 'btn')));
}
export { fill };
