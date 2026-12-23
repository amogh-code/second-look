// Drives the built page the way a person would. Needs Playwright and Chromium.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
mkdirSync('test/out', { recursive: true });
const html = readFileSync('docs/index.html');
const server = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html); }).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, timezoneId: 'Asia/Kolkata' });
const page = await ctx.newPage(); page.setDefaultTimeout(4000);
const errors = [], requests = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('request', (r) => { if (!r.url().startsWith('data:') && r.url() !== url) requests.push(r.url()); });
const seen = new Set();
const supported = async () => { const v = await page.evaluate(() => document.body.dataset.view); seen.add(v); assert.ok(await page.locator('footer a[href="tel:14416"]').isVisible() && await page.locator('footer').getByText('can miss things').isVisible(), 'no support line on ' + v); assert.ok(v === 'help' || await page.getByRole('button', { name: 'Get help now', exact: true }).isVisible(), 'no help button on ' + v); };
const shot = async (n) => { await supported(); return page.screenshot({ path: `test/out/${n}.png`, fullPage: true }); };
const b = (name) => page.getByRole('button', { name, exact: true });
const next = async (name = 'Continue') => { await b(name).click(); await page.waitForTimeout(120); };
const h1 = () => page.locator('h1').first().textContent();
const step = async (name, fn) => { try { await fn(); console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n' + e.message); await shot('fail'); process.exitCode = 1; throw e; } };
const slide = async (label, v) => { const s = page.getByLabel(label, { exact: false }).first(); await s.fill(String(v)); };

try {
  await page.goto(url);
  await step('home', async () => { await page.waitForTimeout(500); await shot('01-home'); assert.match(await h1(), /painful thought works/); assert.ok(await page.getByText('Built by Amogh Sai Krishnan').isVisible()); assert.equal(await page.getByRole('link', { name: 'All my cool projects' }).getAttribute('href'), 'https://amogh-code.github.io/'); });
  await step('situation, with a judgement pointed out', async () => {
    await b('Start a record').click();
    await next(); assert.ok(await page.getByText('Write a sentence about what happened').isVisible());
    await page.locator('textarea').fill('My boss ignored me in Monday’s meeting and looked at her phone while I spoke');
    await page.waitForTimeout(800); assert.ok(await page.getByText('What would a camera have recorded?').isVisible()); await shot('02-situation'); await next();
  });
  await step('feelings', async () => { await b('Anxious').click(); await b('Ashamed').click(); await slide('Anxious', 80); await slide('Ashamed', 70); await shot('03-feelings'); await next(); });
  await step('question becomes a statement', async () => {
    await page.locator('textarea').first().fill('What if my boss fires me?'); await page.waitForTimeout(700);
    assert.ok(await b('Use “My boss will fire me”').isVisible());
    await page.locator('textarea').first().fill('My boss thinks I’m useless. I’ll never get promoted.'); await page.waitForTimeout(700);
    await b('My boss thinks I’m useless.').click(); await page.waitForTimeout(600); await slide('How true did it feel', 85); await shot('04-thought'); await next();
  });
  await step('wording', async () => { assert.match(await h1(), /worded/); assert.ok(await page.locator('mark').count() >= 1); await shot('05-wording'); await next(); });
  await step('evidence', async () => {
    await next(); assert.ok(await page.getByText('Add at least one thing that supports').isVisible());
    const ans = async (t, how) => { await page.locator('.asker textarea').fill(t); await b(how).click(); await page.waitForTimeout(100); };
    await ans('She looked at her phone while I was speaking', 'Add as support');
    await ans('She asked me to lead the client call next week', 'Add as not fitting');
    await page.locator('.asker').getByRole('button', { name: /^(Add as|Keep)/ }).waitFor();
    if (await b('Keep these words').count()) await ans('You did your best and you are allowed to be nervous', 'Keep these words');
    for (let i = 0; i < 12 && !(await b('Keep these words').count()); i++) await b('Skip').click();
    if (await b('Keep these words').count()) await ans('You prepared well and one glance at a phone proves nothing', 'Keep these words');
    await page.locator('.asker textarea').fill('She told me my last report was clear'); await page.locator('.asker .btn').first().click();
    assert.equal(await page.locator('.col li').count(), 3); await shot('06-evidence'); await next();
  });
  await step('fairer thought', async () => {
    await page.locator('.cand').first().click(); await page.waitForTimeout(600); await slide('How much do you believe', 70); await shot('07-balance'); await next();
  });
  await step('check again', async () => { await slide('How true does it feel now', 40); await slide('Anxious, was', 45); await slide('Ashamed, was', 40); await shot('08-after'); await next(); });
  await step('next step', async () => { assert.match(await h1(), /lighter/); await page.locator('.cand').first().click(); await page.getByLabel('What do you expect them to say').fill('That I should prepare better'); await shot('09-next'); await next('Finish'); });
  await step('finished record', async () => { await page.waitForTimeout(400); await shot('10-record'); assert.ok(await b('Test another thought from this moment').isVisible()); });
  await step('it survives a reload', async () => { await page.reload(); assert.ok(await page.getByText('My boss thinks I’m useless.').first().isVisible()); await shot('11-home-return'); });
  await step('prediction check', async () => { await page.locator('.records button').first().click(); await page.getByText('Already know how it went?').click(); await page.getByLabel('What actually happened?').fill('She said it was good'); await b('It didn’t happen').click(); assert.ok(await page.getByText('It didn’t happen.').isVisible()); await b('Records').click(); await shot('12-records'); });

  await step('suicidal thought stops the worksheet and asks', async () => {
    await b('Second Look').click(); await b('Start a new record').click();
    await page.locator('textarea').fill('Lying in bed and I don’t want to be here anymore'); await page.waitForTimeout(700);
    assert.ok(await page.locator('.strip').isVisible()); await next();
    assert.ok(await page.getByText('Are you having thoughts of ending your life?').isVisible()); await shot('13-gate');
    await b('Yes, but I’m safe right now').click();
    assert.equal(await page.getByRole('link', { name: /Call 14416/ }).getAttribute('href'), 'tel:14416');
    assert.equal(await page.getByRole('link', { name: /^Call 112/ }).getAttribute('href'), 'tel:112'); await shot('14-help');
  });
  await step('saying yes never lets the worksheet carry on past it', async () => {
    await b('Back to start').click(); await b('Continue your record').click(); await next();
    assert.ok(await page.getByText('Are you having thoughts of ending your life?').isVisible());
    await b('No, I meant something else').click(); assert.match(await h1(), /What did you feel/); assert.ok(await page.locator('.strip').isVisible());
  });
  await step('strong feelings ask the question whatever was written', async () => {
    await b('Second Look').click(); await b('Start a new one').click(); await b('Start a new one').click();
    await page.locator('textarea').fill('Sat in my room after the call'); await next(); await b('Hopeless').click(); await next();
    assert.ok(await page.getByText('Are you having thoughts of ending your life?').isVisible()); await b('No, I’m not').click(); assert.match(await h1(), /through your mind/);
    await b('Back').click(); await next(); assert.match(await h1(), /through your mind/); await b('Back').click(); await b('Hopeless').click(); 
  });
  await step('safety check covers later boxes too', async () => {
    await b('Sad').click(); await next(); await page.locator('textarea').first().fill('He hits me when I get home late'); await page.waitForTimeout(600); await next();
    assert.ok(await page.getByText('Is someone hurting, threatening or controlling you?').isVisible()); await b('Yes, or I’m not sure').click(); assert.ok(await page.getByRole('link', { name: /Call 181/ }).isVisible()); await shot('15-abuse');
    await b('Back to start').click(); await b('Continue your record').click(); await page.locator('textarea').first().fill('What if I stab my baby'); await page.waitForTimeout(600); await b('Use “I will stab my baby”').waitFor({ timeout: 300 }).catch(() => {});
    await next(); assert.ok(await page.getByText(/Do you feel you might actually do this/).isVisible()); await b('No, it’s an unwanted thought that scares me').click(); assert.match(await h1(), /isn’t the right tool/); await shot('16-intrusive');
  });
  await step('passcode locks, help still works, unlock restores', async () => {
    await b('Privacy').click(); await page.getByLabel('Passcode', { exact: true }).fill('moonlight'); await page.getByLabel('Again').fill('moonlight'); await b('Set passcode').click(); await page.getByText('encrypted with your passcode').waitFor();
    const raw = await page.evaluate(() => JSON.stringify(localStorage)); assert.ok(!raw.includes('useless') && !raw.includes('boss'));
    await page.reload(); assert.match(await h1(), /locked/); await shot('17-lock');
    await b('Get help now').click(); assert.ok(await page.getByRole('link', { name: /Call 14416/ }).isVisible()); await page.goBack();
    await page.getByLabel('Passcode').fill('wrong'); await b('Unlock').click(); await page.getByText('doesn’t open').waitFor();
    await page.getByLabel('Passcode').fill('moonlight'); await b('Unlock').click(); await b('Records').waitFor(); await b('Records').click(); assert.ok(await page.getByText('My boss thinks I’m useless.').isVisible());
  });
  await step('support is on every kind of screen', async () => { await b('Privacy').click(); await supported(); assert.deepEqual([...seen].sort(), ['gate', 'help', 'home', 'intrusive', 'lock', 'record', 'records', 'settings', 'step']); });
  await step('erase', async () => { await b('Privacy').click(); await b('Erase everything').click(); await b('Press again to erase for good').click(); await b('Start a record').waitFor(); assert.equal(await page.evaluate(() => Object.keys(localStorage).length), 0); });
  await step('how it works', async () => { await b('How it works').click(); await shot('18-about'); });
  await step('no errors, no network', async () => { assert.deepEqual(errors, []); assert.deepEqual(requests, []); });

  for (const [n, o] of [['m', { viewport: { width: 375, height: 780 }, timezoneId: 'America/New_York' }], ['d', { viewport: { width: 1280, height: 860 }, colorScheme: 'dark' }]]) {
    const c = await browser.newContext(o), p = await c.newPage(); await p.goto(url); await p.waitForTimeout(400); await p.screenshot({ path: `test/out/${n}1-home.png`, fullPage: true });
    const B = (x) => p.getByRole('button', { name: x, exact: true });
    const wide = async (w) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sideways scroll on ' + n + ' ' + w);
    await wide('home'); await B('Start a record').click(); await p.locator('textarea').fill('My friend did not reply to my message for two days'); await B('Continue').click(); await B('Lonely').click(); await wide('feelings'); await B('Continue').click();
    await p.locator('textarea').first().fill('Nobody really likes me and I’m always the one left out'); await p.waitForTimeout(600); await wide('thought'); await p.screenshot({ path: `test/out/${n}2-thought.png`, fullPage: true }); await B('Continue').click(); await wide('wording'); await p.screenshot({ path: `test/out/${n}3-wording.png`, fullPage: true }); await B('Continue').click();
    await p.locator('.asker textarea').fill('She did not reply for two days'); await B('Add as support').click(); await p.locator('.asker textarea').fill('Priya invited me to her birthday last month'); await B('Add as not fitting').click(); await wide('evidence'); await p.screenshot({ path: `test/out/${n}4-evidence.png`, fullPage: true });
    await B('Get help now').click(); await wide('help'); await p.screenshot({ path: `test/out/${n}5-help.png`, fullPage: true }); await c.close();
  }
  console.log('ok   phone and dark mode');
} finally { await browser.close(); server.close(); }
