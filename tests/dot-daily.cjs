const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { indiaDate, forDate, readCompletions } = require('../dot-daily.js');
const now = Date.parse('2026-12-30T14:00:00Z');
const date = indiaDate(new Date(now));
const rows = [
  { id: 'dotlog:2026-12-30:internship-mail', value: 'done', updated: now - 60000 },
  { id: 'dotlog:2026-12-30:outreach-drafts', value: 'done', updated: now + 60000 },
  { id: 'dotlog:2026-12-29:creator-workflow', value: 'done', updated: now - 86400000 },
  { id: 'dotlog:2026-12-30:creator-workflow', value: 'not done', updated: now },
  { id: 'prof:cgpa', value: '123', updated: now },
];
assert.equal(indiaDate(new Date('2026-12-30T18:31:00Z')), '2026-12-31');
assert.equal(forDate('2026-12-28').length, 2);
assert.equal(forDate(date).length, 3);
assert.deepEqual(Array.from(readCompletions(rows, date, now).keys()), ['internship-mail']);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const colorScheme of ['dark', 'light']) for (const width of [320, 1280]) {
      const p = await browser.newPage({ colorScheme, serviceWorkers: 'block', viewport: { width, height: 820 } });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.setDefaultTimeout(9000);
      await p.route(/^https:/, route => route.abort());
      await p.clock.setFixedTime(now);
      const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
      const endpoint = new URL('dot-test', base).href;
      let complete = rows;
      await p.route(endpoint + '**', async route => {
        const request = route.request();
        const call = request.method() === 'POST' ? request.postDataJSON() : null;
        if (call?.action === 'roadmap' && complete === null) return route.fulfill({ status: 503, json: { ok: false } });
        const response = call?.action === 'roadmap' ? { ok: true, roadmap: complete } : { ok: true, days: [], weeks: [], config: null, events: [] };
        await route.fulfill({ json: response });
      });
      await p.addInitScript(url => !sessionStorage.skipConfig && localStorage.setItem('nt_cfg', JSON.stringify({ url, token: 'fixture', gh: '', lc: '' })), endpoint);
      await p.goto(base + '#today');
      const card = p.getByRole('region', { name: 'Dot checklist' });
      assert(await card.isVisible());
      await p.waitForFunction(() => document.getElementById('dotDailyStatus').textContent.includes('1 of 3'));
      assert.equal(await card.locator('#dotDailyStatus').innerText(), '1 of 3 done');
      assert.deepEqual(await card.locator('li span').allTextContents(), [
        'Internship inbox', 'Done', 'Outreach drafts', 'Not verified', 'Creator workflow', 'Not verified',
      ]);
      assert(await card.locator('li').evaluateAll(rows => rows.every(row => {
        const [a, b] = [...row.children].map(el => el.getBoundingClientRect());
        return Math.abs(a.y - b.y) < 4 && a.right < b.left && row.scrollWidth <= row.clientWidth;
      })));
      assert.equal(await card.locator('li[data-done=true]').count(), 1);
      assert.equal(await card.locator('input[type=checkbox]').count(), 0);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
      complete = rows.concat({ id: 'dotlog:2026-12-30:creator-workflow', value: 'done', updated: now - 500 });
      await card.getByRole('button', { name: 'Refresh' }).click();
      await p.waitForFunction(() => document.getElementById('dotDailyStatus').textContent.includes('2 of 3'));
      await p.clock.setFixedTime(Date.parse('2026-12-30T18:31:00Z'));
      await card.getByRole('button', { name: 'Refresh' }).click();
      await p.waitForFunction(() => document.getElementById('dotDailyStatus').textContent.includes('0 of 2'));
      assert.equal(await card.locator('li[data-done=true]').count(), 0);
      const thursday = Date.parse('2026-12-31T06:00:00Z');
      await p.clock.setFixedTime(thursday);
      complete = ['internship-mail', 'outreach-drafts'].map(id => ({
        id: 'dotlog:2026-12-31:' + id, value: 'done', updated: thursday - 1000,
      }));
      const refresh = () => card.getByRole('button', { name: 'Refresh' }).click();
      await refresh();
      await card.getByText('2 of 2 done').waitFor();
      assert.equal(await card.getByText('Done', { exact: true }).count(), 2);
      complete = null;
      await refresh();
      await card.getByText('Couldn’t sync Sheets.').waitFor();
      assert.equal(await card.locator('li').count(), 0);
      assert.equal(await card.locator('#dotDailyStatus').textContent(), '');
      await card.getByRole('link', { name: 'Sync settings' }).click();
      await p.locator('#cfgUrl').waitFor();
      await p.evaluate(() => { sessionStorage.skipConfig = 'yes'; localStorage.removeItem('nt_cfg'); });
      await p.goto(base + '#today');
      await p.reload();
      await card.getByText('Sheets disconnected.').waitFor();
      assert.equal(await card.locator('li').count(), 0);
      await card.getByRole('link', { name: 'Sync settings' }).click();
      await p.locator('#cfgUrl').waitFor();
      assert.deepEqual(errors, []);
      console.log('Dot card verified', width, colorScheme);
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
