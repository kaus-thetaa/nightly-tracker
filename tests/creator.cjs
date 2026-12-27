const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { weekStart, indiaNow, reelDays, nextReminder } = require('../creator.js');

assert.equal(weekStart('2027-01-01'), '2026-12-28');
assert.equal(weekStart('2027-01-03'), '2026-12-28');
assert.deepEqual(indiaNow(new Date('2027-01-03T18:40:00Z')), { date: '2027-01-04', hour: 0 });
assert.deepEqual(reelDays, [0, 0, 1, 1, 2, 2, 3, 3, 4, 5]);
assert.match(nextReminder({}, {}, '2026-12-28', { date: '2027-01-03', hour: 19 }), /^Due now: Publish on YouTube/);
assert.match(nextReminder({steps: { youtube: true, linkedin: true, x: true }}, {}, '2026-12-28', { date: '2027-01-03', hour: 19 }), /earlier this week/);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [360, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: width === 360 });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.setDefaultTimeout(8000);
      await p.clock.setFixedTime(new Date('2026-12-30T13:31:00Z'));
      await p.addInitScript(() => localStorage.setItem('nt_cfg', JSON.stringify({ gh: '', lc: '' })));
      const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
      await p.goto(base + '#today');
      await p.locator('#creatorToday').waitFor({ state: 'visible' });
      assert.match(await p.locator('#creatorToday').innerText(), /Due now: Pick the story/);
      await p.locator('#creatorToday').click();
      assert.match(p.url(), /#creator$/);
      assert(await p.locator('[data-view=creator]').isVisible());
      assert(await p.locator('#planNav').isVisible());
      assert.match(await p.locator('#creatorFirstReels').innerText(), /Jan 4–9/);
      assert.equal(await p.locator('#creatorSteps input').count(), 5);
      await p.locator('#creatorTopic').fill('Search mistakes worth showing');
      await p.getByRole('checkbox', { name: /Pick the story/ }).check();
      await p.locator('#creatorOpenFirstReels').click();
      assert.equal(await p.locator('#creatorReels li').count(), 10);
      await p.getByRole('textbox', { name: 'Reel 1 title' }).fill('One bad match');
      await p.getByRole('combobox', { name: 'Reel 1 status' }).selectOption('Live');
      await p.locator('#creatorNext').click();
      assert.equal(await p.getByRole('textbox', { name: 'Reel 1 title' }).inputValue(), '');
      await p.getByRole('textbox', { name: 'Reel 1 title' }).fill('Next week');
      await p.locator('#creatorPrev').click();
      assert.equal(await p.getByRole('textbox', { name: 'Reel 1 title' }).inputValue(), 'One bad match');
      await p.reload();
      assert.equal(await p.locator('#creatorTopic').inputValue(), 'Search mistakes worth showing');
      assert(await p.getByRole('checkbox', { name: /Pick the story/ }).isChecked());
      await p.locator('#creatorOpenFirstReels').click();
      assert.match(await p.locator('#creatorCount').innerText(), /1\/10 live/);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
      await p.evaluate(() => navigator.serviceWorker.ready);
      await p.waitForFunction(() => !!navigator.serviceWorker.controller);
      await p.context().setOffline(true);
      await p.reload();
      await p.locator('#creatorOpenFirstReels').click();
      assert.equal(await p.locator('#creatorReels li').count(), 10);
      assert.equal(await p.getByRole('textbox', { name: 'Reel 1 title' }).inputValue(), 'One bad match');
      assert.deepEqual(errors, []);
      console.log('Creator desktop/mobile and offline passed at width', width);
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
