// Everything lives in this browser. There is no server and no network call;
// the page's security policy blocks them outright.
const KEY = 'second-look';
const LOCK = 'second-look-locked';
const empty = () => ({ v: 1, records: [], draft: null, plan: {}, learn: { done: [], traps: [] }, settings: { country: null, keep: true } });

let db = empty();
let key = null, salt = null;
let writing = Promise.resolve();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const drop = (k) => { try { localStorage.removeItem(k); } catch { /* storage is off */ } };

export const data = () => db;
export const isLocked = () => !!read(LOCK) && !key;
export const hasPasscode = () => !!read(LOCK) || !!key;
export const canLock = () => !!globalThis.crypto?.subtle;
export let failed = false;

function clean(x) {
  const e = empty();
  if (!x || typeof x !== 'object') return e;
  const str = (v, n = 4000) => (typeof v === 'string' ? v.slice(0, n) : '');
  const num = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : undefined);
  const rec = (r) => r && typeof r === 'object' && ({
    id: str(r.id, 40) || newId(), started: Number(r.started) || Date.now(), done: Number(r.done) || undefined, step: str(r.step, 20) || undefined,
    situation: str(r.situation), thought: str(r.thought), chain: arr(r.chain).map((s) => str(s)).slice(0, 5), others: arr(r.others).map((s) => str(s)),
    emotions: arr(r.emotions).filter((m) => m && str(m.name)).map((m) => ({ name: str(m.name, 40), before: num(m.before) ?? 50, after: num(m.after) })),
    beliefBefore: num(r.beliefBefore), beliefAfter: num(r.beliefAfter), beliefBalanced: num(r.beliefBalanced),
    traps: arr(r.traps).map((s) => str(s, 20)), trapsSeen: !!r.trapsSeen, evidence: arr(r.evidence).filter((m) => m && str(m.text)).map((m) => ({ id: str(m.id, 40) || newId(), side: m.side === 'for' ? 'for' : 'against', text: str(m.text), weight: [1, 2, 3].includes(m.weight) ? m.weight : 2, kind: str(m.kind, 20), tip: str(m.tip, 200) })),
    asked: arr(r.asked).map((s) => str(s, 20)), friend: str(r.friend), balanced: str(r.balanced), askedDirect: !!r.askedDirect, cleared: arr(r.cleared).map((s) => str(s, 200)),
    plan: r.plan && typeof r.plan === 'object' ? { title: str(r.plan.title, 200), how: str(r.plan.how), ask: str(r.plan.ask, 300), prediction: str(r.plan.prediction), when: /^\d{4}-\d\d-\d\d$/.test(r.plan.when) ? r.plan.when : '', result: ['yes', 'partly', 'no'].includes(r.plan.result) ? r.plan.result : undefined, happened: str(r.plan.happened) } : undefined,
  });
  e.records = arr(x.records).map(rec).filter((r) => r && r.thought);
  e.draft = x.draft ? rec(x.draft) : null;
  if (x.plan && typeof x.plan === 'object') for (const k of Object.keys(x.plan)) if (/^[a-z]{2,12}$/.test(k)) e.plan[k] = str(x.plan[k]);
  for (const k of ['done', 'traps']) e.learn[k] = [...new Set(arr(x.learn?.[k]).map((s) => str(s, 20)))];
  e.settings.country = /^[A-Z]{2}$/.test(x.settings?.country) ? x.settings.country : null;
  e.settings.keep = x.settings?.keep !== false;
  return e;
}
const arr = (v) => (Array.isArray(v) ? v : []);
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function load() {
  if (isLocked()) return;
  try { db = clean(JSON.parse(read(KEY) || 'null')); } catch { db = empty(); }
}

export function save() {
  if (!db.settings.keep) return Promise.resolve();
  const body = JSON.stringify(db);
  writing = writing.then(async () => {
    try {
      if (key) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(body));
        localStorage.setItem(LOCK, JSON.stringify({ s: b64(salt), i: b64(iv), d: b64(ct) }));
        localStorage.removeItem(KEY);
      } else localStorage.setItem(KEY, body);
      failed = false;
    } catch { failed = true; }
  });
  return writing;
}

async function derive(pass, s) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: s, iterations: 600000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function setPasscode(pass) {
  salt = crypto.getRandomValues(new Uint8Array(16));
  key = await derive(pass, salt);
  await save();
}
export async function removePasscode() {
  key = null; salt = null;
  await save();
  if (!failed) drop(LOCK);
}
export async function unlock(pass) {
  try {
    const { s, i, d } = JSON.parse(read(LOCK));
    const k = await derive(pass, unb64(s));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(i) }, k, unb64(d));
    db = clean(JSON.parse(new TextDecoder().decode(pt)));
    key = k; salt = unb64(s);
    return true;
  } catch { return false; }
}

// "Don't keep" removes what was stored and works from memory until the tab closes.
export async function setKeep(on) {
  db.settings.keep = on;
  if (on) return save();
  await writing;
  drop(KEY); drop(LOCK); key = null;
}
export async function eraseAll() {
  await writing;
  drop(KEY); drop(LOCK); key = null; salt = null;
  const country = db.settings.country;
  db = empty(); db.settings.country = country;
}
export const exportJson = () => JSON.stringify({ app: 'second-look', ...db }, null, 2);
export function importJson(text) {
  const x = JSON.parse(text);
  if (!x || !Array.isArray(x.records)) throw new Error('not a backup');
  const inc = clean(x);
  const have = new Set(db.records.map((r) => r.id));
  const add = inc.records.filter((r) => !have.has(r.id));
  db.records.push(...add);
  for (const [k, v] of Object.entries(inc.plan)) db.plan[k] ||= v;
  save();
  return add.length;
}
