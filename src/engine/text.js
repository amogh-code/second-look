// Shared text handling. Nothing here guesses at meaning; it only cleans,
// splits and compares strings so the rule files can stay readable.

// Lowercases without changing length, so a match index in the result
// points at the same character in what the person typed.
export function fold(s) {
  let out = '';
  for (const ch of String(s ?? '')) {
    let c = ch;
    if ('\u2018\u2019\u02BC\u0060'.includes(ch)) c = "'";
    else if ('\u201C\u201D'.includes(ch)) c = '"';
    else {
      const l = ch.toLowerCase();
      if (l.length === ch.length) c = l;
    }
    out += c;
  }
  return out;
}

export const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export function upperFirst(s) {
  const t = tidy(s);
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}

const KEEP_CAPITAL = /^(I|I'm|I’m|I'll|I’ll|I've|I’ve|I'd|I’d|Mum|Mom|Dad|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/;
const COMMON_STARTERS = new Set(('a an the my his her their our your he she they we you it this that these those there everyone everybody nobody ' +
  'someone somebody people if when because no not nothing everything everybody all some most last yesterday today sometimes one two three ' +
  'in on at after before during both other others another what why how who which even only just never always maybe perhaps so but and or').split(' '));

// Lowercases the first letter only when the first word is a common word.
// An unknown capitalised word is probably a name, so it is left alone.
export function lowerFirst(s) {
  const t = tidy(s);
  const first = t.split(' ')[0];
  if (KEEP_CAPITAL.test(first)) return t;
  return COMMON_STARTERS.has(fold(first).replace(/[^a-z']/g, '')) ? t[0].toLowerCase() + t.slice(1) : t;
}

export const stripEnd = (s) => tidy(s).replace(/[\s.!?…,;:]+$/u, '');

export function sentence(s) {
  const t = upperFirst(s);
  return !t || /[.!?…]["')\]]?$/.test(t) ? t : t + '.';
}

export function splitSentences(s) {
  return tidy(String(s ?? '').replace(/([.!?…]?)[ \t]*\n+/g, (m, end) => (end || '.') + ' '))
    .split(/(?<=[.!?…])\s+/u)
    .map((x) => x.replace(/^[\s.]+/, '').trim())
    .filter((x) => /[\p{L}]/u.test(x));
}

const STOP = new Set(('i im ive ill id a an the my me mine to of and or but in on at is am are was were be been being it its this that so for with as if ' +
  'do does did dont doesnt didnt have has had will would can could just very really he she they them his her their we our you your').split(' '));

export function keywords(s) {
  return fold(s).replace(/'/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w));
}

// Overlap of meaningful words, 0 to 1.
export function similarity(a, b) {
  const A = new Set(keywords(a)), B = new Set(keywords(b));
  if (!A.size || !B.size) return tidy(fold(a)) === tidy(fold(b)) && tidy(a) ? 1 : 0;
  let hit = 0;
  for (const w of A) if (B.has(w)) hit++;
  return hit / (A.size + B.size - hit);
}

export function clip(s, n = 90) {
  const t = tidy(s);
  if (t.length <= n) return t;
  return t.slice(0, n).replace(/\s+\S*$/, '') + '…';
}

// Second person to first person: "You did your best" becomes "I did my best".
export function toFirstPerson(s) {
  let t = ' ' + tidy(s) + ' ';
  t = t.replace(/^\s*(i would|i'd|i’d|i would just|id) (tell|say to|remind) (them|him|her|a friend|my friend|you)( that)?[,:]?\s+/i, ' ');
  // "I'm proud of you" is the friend talking about themselves; drop that clause.
  const parts = t.split(/(?<=[.!?])\s+|,?\s+and\s+(?=i\b)/i).filter((x) => !/^\s*(i|i['’]m|i['’]d|i['’]ll|i am) .*\byou\b/i.test(x));
  if (parts.length) t = ' ' + parts.join(' ') + ' ';
  const pairs = [
    [/\byou are\b/gi, 'I am'], [/\byou['’]re\b/gi, "I'm"], [/\byou were\b/gi, 'I was'], [/\byou['’]ve\b/gi, "I've"],
    [/\byou['’]ll\b/gi, "I'll"], [/\byou['’]d\b/gi, "I'd"], [/\bare you\b/gi, 'am I'], [/\byou aren['’]t\b/gi, "I'm not"], [/\byou weren['’]t\b/gi, "I wasn't"],
    [/\byourself\b/gi, 'myself'], [/\byours\b/gi, 'mine'], [/\byour\b/gi, 'my'],
    [/\b(to|for|with|about|at|of|on|from|like|love|loves|help|helps|know|knows|told|gave|give|let|than|by) you\b/gi, '$1 me'],
    [/\byou\b/gi, 'I'],
  ];
  for (const [a, b] of pairs) t = t.replace(a, b);
  return upperFirst(t);
}
