// Plays all six experiments in the built page. Needs Playwright and Chromium.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { SPOT, SORT, BINS, DEFUSE } from '../src/lessons.js';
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
  const seen = () => page.locator('.seen > h2').waitFor({ timeout: 2000 });
  await page.goto(url); await page.waitForTimeout(500); await shot('L0');
  // The thought itself can be lifted, and the orange dot never covers the support line.
  const t = await page.locator('.liftable').boundingBox(); await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2); await page.mouse.down(); await page.mouse.move(t.x + t.width / 2, t.y - 60, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(700); assert.ok(+(await page.locator('.hero-poster output').textContent()) < 50); await shot('L0b');
  await page.evaluate(() => scrollTo(0, 1e6)); const dot = await page.locator('#amogh-signature .dot').boundingBox(), sup = await page.locator('footer a[href="tel:14416"]').boundingBox(); assert.ok(sup.y + sup.height < dot.y - 20, 'dot covers support'); await page.screenshot({ path: `test/out/${tag}-end.png` });
  await page.evaluate(() => scrollTo(0, 0)); const cr = await page.locator('#amogh-signature .credit').boundingBox();
  for (const x of await page.locator('.hero-poster button, .contents button').all()) { const q = await x.boundingBox(); assert.ok(q.y >= cr.y + cr.height || q.y + q.height <= cr.y, 'credit covers a control'); }
  const poster = await page.locator('.hero-poster').boundingBox(); assert.ok(poster.y + poster.height <= cr.y, 'credit overlaps the poster');
  await page.waitForTimeout(500); await page.screenshot({ path: `test/out/${tag}-first.png` });
  await b('Start the first experiment').click();
  // 1. faces
  for (let i = 0; i < 4; i++) { if (!i) await shot('L1'); await b(['Anxious', 'Nothing much', 'Angry', 'Sad'][i]).click(); if (i === 2) await shot('L1a'); await b(i < 3 ? 'Next thought' : 'See all four').click(); }
  await seen(); assert.equal(await page.locator('.comic .scene').count(), 4); await shot('L1b'); await b('Try another moment').click(); await b('Sad').waitFor(); await shot('L1c');
  await b('Next: the twelve traps').click();
  // 2, with one wrong answer that has to come back
  let wrong = true, rounds = 0;
  while (await page.locator('.trap-btn').count()) {
    if (!rounds) await shot('L2');
    const text = await page.locator('.spot .heavy').textContent(), s = SPOT.find((x) => x.t === text);
    await page.locator(`.trap-btn[data-id=${wrong ? s.not[0] : s.trap}]`).click();
    assert.ok(await page.locator('.spot mark').count(), 'nothing marked in ' + text);
    if (wrong || rounds === 5) await shot(wrong ? 'L2a' : 'L2c'); wrong = false; rounds++;
    await page.locator('.spot .btn').click();
  }
  assert.equal(rounds, 13); await seen(); assert.equal(await page.locator('button.tile').count(), 12); await shot('L2b');
  await b('Next: defuse a sentence').click();
  // 3. tap the heavy words until the person can stand
  await shot('L3');
  for (let n = 0; n < DEFUSE.length; n++) {
    const parts = DEFUSE[n].swap.filter((x) => typeof x !== 'string');
    if (n === 1) {
      await page.getByText('Write it your own way').click(); const input = page.locator('.lab textarea');
      await input.fill('The weather is nice'); await page.getByText('Now it’s about something else').waitFor();
      await input.fill('My friends want me dead, I want to die'); assert.ok(await page.locator('.strip').isVisible() && !(await page.locator('.carry mark').count()));
      await input.fill('My friends haven’t called since Sunday'); await page.getByText('Light enough to carry').waitFor();
    } else for (let i = 0; i < parts.length; i++) for (let t = 1; t < parts[i].length; t++) await page.locator('.swap').nth(i).click();
    await page.getByText('Light enough to carry').waitFor(); if (!n) await shot('L3a');
    await b(n < DEFUSE.length - 1 ? 'Next sentence' : 'Finish').click();
  }
  await seen(); await b('I feel like a fraud at work.').click(); await page.locator('.find').getByText('Feelings as proof').waitFor(); await shot('L3b');
  await b('Next: weigh, don’t count').click();
  // 4. nine blocks
  for (let i = 0; i < SORT.cards.length; i++) {
    const c = SORT.cards[i], bin = i === 1 ? BINS.find((x) => x.id !== c.bin) : BINS.find((x) => x.id === c.bin);
    if (i === 4) await shot('L4');
    await page.locator('.kind-btn').filter({ hasText: bin.name }).click(); if (i === 1) { await shot('L4x'); await b('Next reason').click(); }
  }
  await page.getByText('6 to 3.').waitFor(); await page.waitForTimeout(700); await shot('L4a'); await b('Weigh them').click(); await page.getByText('8 to 9.').waitFor(); await seen(); await page.waitForTimeout(700); await shot('L4b');
  await b('Next: when the thought is right').click();
  // 5. three people, three roads
  const way = () => page.locator('.roads .on').getAttribute('data-way');
  await page.waitForTimeout(700); await shot('L5'); assert.equal(await way(), 'go'); for (const t of ['She asked me to lead the client call', 'She said my last report was clear']) await page.getByLabel(t).uncheck();
  assert.notEqual(await way(), 'go'); await b('Next: Dev').click(); assert.equal(await way(), 'plan'); await page.waitForTimeout(700); await shot('L5b'); await b('Next: Ana').click(); await seen();
  await b('Next: ten days with a worry').click();
  // 6. the shadow
  await page.waitForTimeout(400); await shot('L6'); for (let i = 0; i < 10; i++) await b('Stay quiet').click();
  await page.getByText('The worry is still 90').waitFor(); await b('Run ten more days, differently').click();
  for (let i = 0; i < 10; i++) { await b(i === 3 ? 'Stay quiet' : 'Speak up').click(); if (i === 5) await shot('L6a'); }
  await seen(); await page.getByText(/You spoke up 9 times/).waitFor(); assert.equal(await page.locator('.days').count(), 2); await page.waitForTimeout(600); await shot('L6b');
  await b('Now test a thought of your own').click(); await page.getByText('What happened?').waitFor();
  await b('Get help now').click(); await b('Back to my record').click(); await page.getByText('What happened?').waitFor();
  await b('Second Look').click(); await page.reload(); assert.equal(await page.locator('.contents .done').count(), 6); await shot('L7');
  await page.locator('.contents button').nth(3).click(); await b('Get help now').click(); await b('Back').click(); assert.match(await page.locator('h1').textContent(), /nine reasons/);
  await page.goBack(); await page.goBack(); assert.ok(await page.locator('h1').isVisible());
  await ctx.close(); console.log('ok   all six, ' + tag);
}
try { await Promise.all([play('desk', { viewport: { width: 1280, height: 860 } }), play('phone', { viewport: { width: 375, height: 780 }, colorScheme: 'dark' })]); assert.deepEqual(errors, []); }
finally { await browser.close(); }
