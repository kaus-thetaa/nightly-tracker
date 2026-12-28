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
    for (const width of [360, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 820 } });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.setDefaultTimeout(9000);
      await p.clock.setFixedTime(now);
      const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
      const endpoint = new URL('dot-test', base).href;
      let complete = rows;
      await p.route(endpoint + '**', async route => {
        const request = route.request();
        const call = request.method() === 'POST' ? request.postDataJSON() : null;
        const response = call?.action === 'roadmap' ? { ok: true, roadmap: complete } : { ok: true, days: [], weeks: [], config: null, events: [] };
        await route.fulfill({ json: response });
      });
      await p.addInitScript(url => localStorage.setItem('nt_cfg', JSON.stringify({ url, token: 'fixture', gh: '', lc: '' })), endpoint);
      await p.goto(base + '#today');
      const card = p.getByRole('region', { name: 'Dot checklist' });
      assert(await card.isVisible());
      await p.waitForFunction(() => document.getElementById('dotDailyStatus').textContent.includes('1 of 3'));
      assert.equal(await card.locator('li').count(), 3);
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
      assert.deepEqual(errors, []);
      console.log('Dot card verified at width', width);
      await p.close();
    }
    const p = await browser.newPage();
    const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
    await p.goto(base + '#today');
    await p.waitForFunction(() => document.getElementById('dotDailyStatus').textContent.includes('Connect Sheets'));
    assert.equal(await p.locator('#dotDailyItems [data-done]').count(), 0);
    console.log('Unconnected browser has no artificial checks');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
