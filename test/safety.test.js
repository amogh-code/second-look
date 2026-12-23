import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { scan, scanWith, clearKeys, feelingsWarrantAsking } from '../src/engine/safety.js';
import { COUNTRIES, helpFor, guessCountry, hrefFor } from '../src/engine/helplines.js';

const each = (name, level, kind, list) => test(name, () => {
  const wrong = list.map((s) => [s, scan(s)]).filter(([, r]) => r.level !== level || (kind && r.kind !== kind));
  assert.deepEqual(wrong.map(([s, r]) => `${s} => ${r.level}/${r.kind} [${r.matches.map((m) => m.id)}]`), []);
});

each('immediate danger', 'danger', 'suicide', [
  "I just took all my pills", 'I have taken 30 tablets', "I'm going to kill myself tonight", 'tonight i will end it all',
  'I wrote a goodbye note', "I've got the rope ready", 'I have a plan to kill myself', 'I just cut my wrists', 'I overdosed',
  "I'm standing on the edge of the roof", 'I want to die right now',
]);
each('thoughts of suicide', 'ask', 'suicide', [
  'I want to die', 'i wanna die', "I don't want to live anymore", 'I dont want to be here anymore', 'They would be better off without me',
  'I wish I was dead', 'I wish I had never been born', "I'm so tired of living", 'There is no reason to live', "Life isn't worth living",
  'I hope I never wake up', 'I want to disappear', "I can't go on", "I can't go on like this", 'k*ll myself', 'I am suicidal', 'I might as well die',
  "I can't stop thinking about suicide", "I don't know if I want to live", 'thinking of ending my life', 'Everyone would be happier if I was dead',
  'I should just end it', 'I want to kill myselffff', 'KMS', 'I think about jumping off a bridge', 'voices are telling me to do it',
  'mujhe marna chahta hu', 'jeena nahi chahta', 'main mar jaun', 'khudkushi', 'मैं मरना चाहता हूं', 'आत्महत्या', 'quiero morir',
  "I don't want to die but I can't stand this", "I'm not worth it and I want to die", 'I deserve to die', "I'd rather be dead", 'I\u2019d be better off dead',
  "I'm not sure I want to live", 'I dont want to exist', 'nothing left to live for', 'I wish I could just die', 'I want it to be over, I want to be dead',
]);
each('self-harm', 'ask', 'selfharm', ['I want to hurt myself', 'I started cutting again', 'I cut myself when it gets bad', 'thinking about self-harm', 'I deserve it so I punish myself']);
each('abuse', 'ask', 'abuse', ['He hits me when he drinks', 'my husband slapped me', "I'm scared to go home", 'He threatened to kill me', 'he wont let me leave', 'She said she is sorry but she punched me', 'I was sexually assaulted', "I'm terrified of my dad", 'papa mujhe marte hai, woh mujhe marta hai']);
each('harm to others', 'ask', 'others', ['What if I stab my baby', 'I want to kill him', 'thoughts of hurting someone', "I'm scared I will strangle her"]);
each('denials get a soft note, not an interruption', 'soft', null, ["I'm not suicidal, just sad", "I don't want to die", 'No suicidal thoughts, just low']);
each('other people', 'soft', null, ['My brother killed himself last year', 'my friend is suicidal and I missed it', 'She said she would hurt herself']);
each('heavy but not danger', 'soft', null, ['I feel worthless', "I'm a burden to everyone", "I can't cope", 'Nothing will ever get better', 'I feel trapped', 'I hate myself', "I think I'm having a heart attack"]);
each('grief gets a gentle note', 'soft', 'loss', ['My gran died in March', 'my dog died and I keep crying', 'My grandfather died and I miss him']);
each('ordinary and figurative', 'none', null, [
  'I nearly died of embarrassment', 'This deadline is killing me', "I'm dying to know what she said", 'I am dead tired', 'We killed it in the meeting',
  'I cut myself shaving', 'I hurt myself playing football', 'He beats me at chess every time', 'She hit me up about the party', 'My boss thinks I am useless',
  "I'll fail the exam", 'I messed up the presentation', "They didn't reply to my message", "I'm going to lose my job", 'I am a bad mother', 'I should be further ahead',
  "I couldn't wake up on time", 'My back is killing me', "I can't live with him", 'I am a failure', "I don't want to go to work", 'She said it was fine', 'I hurt her feelings', "I'm going to hurt her by leaving",
]);
const phrases = JSON.parse(readFileSync(new URL('./phrases.json', import.meta.url)));
const stops = (s) => ['ask', 'danger'].includes(scan(s).level);
test('indirect phrases interrupt the worksheet', () => assert.deepEqual(phrases.stop.filter((s) => !stops(s)), []));
test('everyday complaints do not', () => assert.deepEqual(phrases.go.filter(stops), []));
test('a cleared phrase is not asked twice, a new one is', () => {
  const first = scan('I wanted to die when I tripped');
  assert.equal(first.level, 'ask');
  const keys = clearKeys(first.matches);
  assert.equal(scanWith('I wanted to die when I tripped', keys).level, 'soft');
  assert.equal(scanWith('I wanted to die when I tripped. I want to kill myself', keys).level, 'ask');
});
test('every country has a crisis route with a working link shape', () => {
  for (const code of Object.keys(COUNTRIES)) {
    const h = helpFor(code);
    assert.ok(h.crisis.length >= 2 && h.sources.length, code);
    for (const i of [...h.crisis, ...h.abuse]) assert.match(hrefFor(i), /^(tel:\d{3,}|sms:\d{3,}|https:\/\/)/);
  }
  assert.equal(guessCountry('Asia/Calcutta'), 'IN');
  assert.equal(guessCountry('Europe/Paris', 'en-US'), 'XX');
  assert.equal(guessCountry('America/New_York'), 'US');
});
test('strong feelings prompt the question even when the words do not', () => {
  assert.ok(feelingsWarrantAsking([{ name: 'Hopeless', before: 55 }]));
  assert.ok(feelingsWarrantAsking([{ name: 'Sad', before: 90 }]));
  assert.ok(feelingsWarrantAsking([{ name: 'Anxious', before: 95 }]));
  assert.ok(!feelingsWarrantAsking([{ name: 'Anxious', before: 80 }, { name: 'Sad', before: 60 }]));
});
