// Small DOM helpers. Text always goes in as text nodes, never as HTML.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
export function add(el, kids) {
  for (const k of [kids].flat(9)) if (k != null && k !== false && k !== '') el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}
export const fill = (el, ...kids) => { el.replaceChildren(); return add(el, kids); };
export const btn = (label, onclick, cls = 'btn', props = {}) => h('button', { type: 'button', class: cls, onclick, ...props }, label);

let ids = 0;
export const uid = (p = 'f') => p + ++ids;

export function area({ label, hint, value, placeholder, rows = 3, oninput, id = uid(), hideLabel }) {
  const t = h('textarea', { id, rows, placeholder, value: value || '', 'aria-describedby': hint ? id + 'h' : null, autocomplete: 'off', maxlength: 3000 });
  const grow = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  t.addEventListener('input', () => { grow(); oninput?.(t.value); });
  requestAnimationFrame(grow);
  return h('div', { class: 'field' }, h('label', { for: id, class: hideLabel ? 'sr' : 'label' }, label), hint && h('p', { id: id + 'h', class: 'hint' }, hint), t);
}

export function slider({ label, value, low, high, oninput, hideLabel, cls = '' }) {
  const id = uid();
  const out = h('output', { for: id, class: 'num' }, String(value));
  const r = h('input', { type: 'range', id, min: 0, max: 100, step: 1, value });
  const wedge = h('div', { class: 'wedge' }, r);
  const paint = () => wedge.style.setProperty('--v', r.value + '%');
  r.addEventListener('input', () => { out.textContent = r.value; paint(); oninput(+r.value); });
  paint();
  return h('div', { class: 'slider ' + cls },
    h('div', { class: 'slider-top' }, h('label', { for: id, class: hideLabel ? 'sr' : 'label' }, label), out),
    wedge, (low || high) && h('div', { class: 'ends' }, h('span', {}, low), h('span', {}, high)));
}

// The signature: belief is written as weight. 0 is hairline, 100 is black.
export const weightFor = (belief) => Math.round(200 + (Math.max(0, Math.min(100, belief ?? 50)) / 100) * 600);
export function heavy(text, belief, { tag = 'p', size = '', parts } = {}) {
  const n = text.length;
  const el = h(tag, { class: `heavy ${size} ${n > 150 ? 'long' : n > 70 ? 'mid' : ''}` });
  add(el, parts || text);
  el.style.fontWeight = weightFor(belief);
  el.setWeight = (b) => { el.style.fontWeight = weightFor(b); };
  return el;
}
export const nowYouKnow = () => h('now-you-know', {}, h('p', {}, 'A thought is a guess, not a fact.'), h('p', {}, 'Worried reasons pile up. Things that happened weigh more.'), h('p', {}, 'Stay away from a worry and it stays the same size.'));
export const link = (label, href, cls = '') => h('a', { href, class: cls, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }, label);
export const when = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const isoIn = (days) => { const d = new Date(Date.now() + days * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function download(name, text, type = 'application/json') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
