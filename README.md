# Second Look

Test a painful thought against the evidence, one step at a time.

**Open it: https://amogh-code.github.io/second-look/**

Second Look is a CBT thought record with a rule engine behind it. It has no language model, no server and no account. Built by Amogh Sai Krishnan. More at [All my cool projects](https://amogh-code.github.io/).

It is a self-help worksheet. It is not therapy, a diagnosis or a crisis service. **If you need help now:** India 14416, US and Canada 988, UK and Ireland 116 123, Australia 13 11 14, New Zealand 1737, elsewhere [findahelpline.com](https://findahelpline.com).

## How the engine works

| File in `src/engine` | What it decides |
| --- | --- |
| `safety.js` | Whether to stop and ask the person if they are safe |
| `thought.js` | What kind of sentence this is, and how to turn a question into a testable statement |
| `traps.js` | Which of 12 thinking traps the wording matches, and which words did it |
| `questions.js` | Which of about 50 questions to ask next, and why |
| `evidence.js` | What kind of evidence each answer is, and its starting weight |
| `balance.js` | Fairer thoughts built from the person's own words, and advice on their edits |
| `experiment.js` | A real-life test or a problem-solving step |
| `insights.js` | Patterns across records, and when someone is re-testing the same thought |
| `helplines.js` | Numbers by country, with sources and the date they were checked |

If the evidence supports the painful thought, the engine does not argue with it. It switches to what the person can do next.

## Safety

- Everything typed into a record is checked before the worksheet moves on. A match stops it and asks a direct question.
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
npm run build        # writes docs/index.html, a single file
npm test             # rules and safety phrases
npm run test:browser # full walkthrough, needs Playwright and Chromium
```

MIT licence.
