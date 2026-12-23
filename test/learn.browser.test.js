// Plays all six experiments in the built page. Needs Playwright and Chromium.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { SPOT, SORT, BINS } from '../src/lessons.js';
import { TRAPS } from '../src/engine/traps.js';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
mkdirSync('test/out', { recursive: true });
const browser = await chromium.launch();
const url = new URL('../docs/index.html', import.meta.url).href;
const errors = [];
async function play(tag, opts) {
  const ctx = await browser.newContext({ timezoneId: 'Asia/Kolkata', ...opts }), page = await ctx.newPage(); page.setDefaultTimeout(4000);
  page.on('pageerror', (e) => errors.push(tag + ' ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(tag + ' ' + m.text()));
  const b = (name) => page.getByRole('button', { name, exact: true });
  const shot = async (n) => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sideways scroll, ${tag} ${n}`);
    assert.ok(await page.locator('footer a[href="tel:14416"]').isVisible() && await b('Get help now').isVisible(), 'support missing on ' + n);
    await page.waitForTimeout(380); await page.screenshot({ path: `test/out/${tag}-${n}.png`, fullPage: true });
  };
  const seen = () => page.getByText('What you just saw').waitFor({ timeout: 2000 });
  await page.goto(url); await shot('L0');
  await b('Start the first experiment').click();
  // 1
  for (let i = 0; i < 4; i++) { await b(i % 2 ? 'Angry' : 'Anxious').click(); if (i === 1) await shot('L1a'); await b(i < 3 ? 'Next thought' : 'See them side by side').click(); }
  await seen(); await shot('L1b'); await b('Try another moment').click(); await b('Sad').waitFor();
  await b('Next: the twelve traps').click();
  // 2, with one wrong answer that has to come back
  let wrong = true, rounds = 0;
  while (await page.locator('.now-card .cand').count()) {
    const text = await page.locator('.now-card .heavy').textContent(), s = SPOT.find((x) => x.t === text);
    const pick = wrong ? s.not[0] : s.trap;
    await page.locator('.now-card .cand').filter({ has: page.locator('b', { hasText: new RegExp('^' + TRAPS[pick].name + '$') }) }).click();
    assert.ok(await page.locator('.now-card mark').count(), 'nothing marked in ' + text);
    if (wrong) await shot('L2a'); wrong = false; rounds++;
    await page.locator('.now-card .btn').click();
  }
  assert.equal(rounds, 13); await seen(); await shot('L2b');
  await b('Next: defuse a sentence').click();
  // 3
  const input = page.locator('.lab textarea');
  await shot('L3a');
  await input.fill('I mess things up sometimes.'); await page.getByText('Defused,').waitFor(); await b('Next sentence').click();
  await input.fill('My friends hate everyone but me'); await input.fill('The weather is nice'); await page.getByText('Now it’s about something else').waitFor();
  await input.fill('My friends want me dead, I want to die'); assert.ok(await page.locator('.strip').isVisible() && !(await page.locator('.notes mark').count()));
  await b('Show one way to do it').click(); await page.getByText('Defused,').waitFor(); await b('Next sentence').click();
  for (let i = 0; i < 3; i++) await b('Skip').click();
  await seen(); await b('I feel like a fraud at work.').click(); await page.getByText('Feelings as proof').waitFor(); await shot('L3b');
  await b('Next: weigh, don’t count').click();
  // 4
  for (const c of SORT.cards) { await page.locator('.now-card .cand').filter({ hasText: BINS.find((x) => x.id === c.bin).name }).click(); await page.locator('.now-card .btn').click(); }
  await page.getByText('By number, 6 to 3.').waitFor(); await shot('L4a'); await b('Weigh them').click(); await page.getByText('By weight, 8 to 9.').waitFor(); await seen(); await shot('L4b');
  await b('Next: when the thought is right').click();
  // 5
  await shot('L5a'); for (const t of ['She asked me to lead the client call', 'She said my last report was clear']) await page.getByLabel(t).uncheck();
  assert.ok(!(await page.locator('.verdict').textContent()).includes('leans away')); await b('Next: Dev').click(); await page.getByText('So the next step changes').waitFor(); await shot('L5b'); await b('Next: Ana').click(); await seen();
  await b('Next: ten days with a worry').click();
  // 6
  await shot('L6a'); for (let i = 0; i < 10; i++) await b('Stay quiet').click();
  await page.getByText('the belief is still 90').waitFor(); await b('Run ten more days, differently').click();
  for (let i = 0; i < 10; i++) await b(i === 3 ? 'Stay quiet' : 'Speak up').click();
  await seen(); await page.getByText(/You spoke up 9 times/).waitFor(); await shot('L6b');
  await b('Now test a thought of your own').click(); await page.getByText('What happened?').waitFor();
  await b('Get help now').click(); await b('Back to my record').click(); await page.getByText('What happened?').waitFor();
  await b('Second Look').click(); await page.reload(); assert.equal(await page.locator('.contents .done').count(), 6); await shot('L7');
  await b('Weigh, don’t count').count(); await page.locator('.contents button').nth(3).click(); await b('Get help now').click(); await b('Back').click(); assert.match(await page.locator('h1').textContent(), /nine reasons/);
  await page.goBack(); await page.goBack(); assert.ok(await page.locator('h1').isVisible());
  await ctx.close(); console.log('ok   all six, ' + tag);
}
try { await Promise.all([play('desk', { viewport: { width: 1280, height: 860 } }), play('phone', { viewport: { width: 375, height: 780 }, colorScheme: 'dark' })]); assert.deepEqual(errors, []); }
finally { await browser.close(); }
