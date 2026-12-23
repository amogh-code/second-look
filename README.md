# Second Look

Lift the thought. Six pictures you play with show how a painful thought works, then you take one of your own apart.

![Someone holding up a heavy sentence](docs/shots/lift.png)

**Open it: https://amogh-code.github.io/second-look/**

Second Look is six hands-on experiments about how thoughts work, followed by a CBT thought record for testing one of your own. A single rule engine runs both. It has no language model, no server and no account. Built by Amogh Sai Krishnan. More at [All my cool projects](https://amogh-code.github.io/).

It is a place to learn and a self-help worksheet. It is not therapy, a diagnosis or a crisis service. **If you need help now:** India 14416, US and Canada 988, UK and Ireland 116 123, Australia 13 11 14, New Zealand 1737, elsewhere [findahelpline.com](https://findahelpline.com).

## The six experiments

1. **One moment, four thoughts.** The same event, four readings of it, and the feeling each one leads to.
2. **The twelve traps.** Name the shape of a painful sentence. Ones you miss come round again.
3. **Defuse a sentence.** Rewrite it until no word is pushing, without changing the subject. Then type anything and see how the rules read it.
4. **Weigh, don't count.** Sort nine reasons by what they are, and watch 6 to 3 turn into 8 to 9.
5. **When the thought is right.** Switch evidence on and off for three people. One of the thoughts is true.
6. **Ten days with a worry.** Speak up or stay quiet, and see what each does to the belief. The numbers are made up to show the idea, and the page says so.

Their text is in `src/lessons.js`, their screens in `src/learn.js`, and every drawing in `src/pictures.js`. There are no image files in the page. `src/signature.js` is the shared orange dot. `test/lab.test.js` checks every example sentence against the engine, so the lessons can't drift away from the rules.

## How the engine works

| File in `src/engine` | What it decides |
| --- | --- |
| `safety.js` | Whether to stop and ask the person if they are safe |
| `thought.js` | What kind of sentence this is, and how to turn a question into a testable statement |
| `traps.js` | Which of 12 thinking traps the wording matches, and which words did it |
| `questions.js` | Which of about 50 questions to ask next, and why |
| `evidence.js` | What kind of evidence each answer is, and its starting weight |
| `balance.js` | Fairer thoughts built from the person's own words, and advice on their edits |
| `lab.js` | How hard a sentence pushes, whether an edit defused it, and how the belief moves over ten days |
| `experiment.js` | A real-life test or a problem-solving step |
| `insights.js` | Patterns across records, and when someone is re-testing the same thought |
| `helplines.js` | Numbers by country, with sources and the date they were checked |

If the evidence supports the painful thought, the engine does not argue with it. It switches to what the person can do next.

## Safety

- Everything typed into a record is checked before the worksheet moves on. A match stops it and asks a direct question. Text typed into an experiment is checked too, and shows a link to help beside the box.
- Very strong or hopeless feelings trigger the same question whatever was written, because wording alone misses too much.
- "Get help now" is on every screen, works while records are locked, and does not depend on the rules.
- **Known limit:** pattern matching misses things. In the last round of 26 new phrases, written to be indirect and tried before any tuning on them, it missed 5. Those were then fixed, so expect a similar share of new indirect phrases to slip through. The phrase sets are in `test/phrases.json`.
- It has not been reviewed by a clinician or tested in a study.
- Helpline numbers go out of date. Re-check them and update `CHECKED_ON` before each release.

## Privacy

Records stay in the browser's local storage. The page's security policy blocks network requests. An optional passcode encrypts records with AES-GCM, using a key derived by PBKDF2.

## Run it

```
npm install
npm run build        # writes docs/play.html, a single file
npm test             # rules, lessons and safety phrases
npm run test:browser # every experiment and a full record, needs Playwright and Chromium
```

MIT licence.

## The start page

`index.html` is the start page: what this is, how to use it, then Start. The project itself is `play.html` beside it. The start page is written by [`start/make.mjs`](https://github.com/amogh-code/amogh-code.github.io/tree/main/start) in the home page repo, so change it there. Links with a `?` or `#` skip straight to `play.html`.
