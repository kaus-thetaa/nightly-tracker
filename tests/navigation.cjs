// Serve the app locally and run with Playwright on NODE_PATH.
const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [360, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 840 }, hasTouch: width === 360 });
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.setDefaultTimeout(8000);
      await p.addInitScript(() => localStorage.setItem('nt_cfg', JSON.stringify({ gh: '', lc: '' })));
      await p.goto(base + '#today');
      const loc = (s) => p.locator(s),
        click = async (s) => (width === 360 ? loc(s).tap() : loc(s).click()),
        tab = async (name) => click('.tab[data-tab=' + name + ']');
      await click('#prev');
      assert(await loc('#backToday').isVisible());
      const previousDate = await loc('#dayPicker').inputValue();
      assert.notEqual(previousDate, await loc('#dayPicker').getAttribute('max'));
      await click('#backToday');
      await loc('#dayPicker').fill(previousDate);
      await p.waitForFunction(() => document.getElementById('title').textContent === 'Looking back');
      await click('#backToday');
      await click('[data-k=read]');
      assert.match(await loc('#count').innerText(), /^1\//);
      await click('#editToggle');
      await loc('#taskInput').fill('Practice music');
      await loc('#taskForm button').click();
      await click('#editToggle');
      await loc('#todoInput').fill('Practice coding');
      await loc('#todoInput').press('Enter');
      await loc('#todos [data-row]').waitFor();
      if (width === 1280) await loc('[data-row]').hover();
      await click('.task-focus');
      assert.equal(await loc('#timerTask').inputValue(), 'Practice coding');
      await click('#customTime');
      await loc('#tM').fill('15');
      await loc('#tSetForm button').click();
      assert(await loc('#tSetForm').isHidden());
      await click('#tStart');
      await tab('today');
      assert(await loc('#mini').isVisible());
      assert(await loc('.task-focus').isHidden());
      await click('#miniOpen');
      await click('#tStart');
      await click('#tReset');
      await tab('progress');
      await loc('#heat .now').focus();
      assert.match(await loc('#heatDetail').innerText(), /habits/);
      if (width === 1280) {
        await loc('.tab[data-tab=goals]').hover();
        await click('#links-goals [data-tab=learning]');
        await loc('[data-sprint-day="1"] summary').hover();
        await loc('[data-sprint-day="1"] .day-topics').waitFor({ state: 'visible' });
        await loc('.tab[data-tab=more]').focus();
        await p.keyboard.press('ArrowDown');
        await p.keyboard.press('ArrowDown');
        await p.keyboard.press('Enter');
        assert(await loc('[data-view=wishlist]').isVisible());
        await click('#shortcutHelp');
        await p.keyboard.press('Escape');
      }
      await tab('today');
      await click('#todayPlan > summary');
      assert(await loc('#todayPlanBody').isVisible());
      await click('#todayPlan > summary');
      await click('#openBackup');
      assert(await loc('#backupExport').isVisible());
      await p.evaluate(() => navigator.serviceWorker.ready);
      await p.waitForFunction(() => !!navigator.serviceWorker.controller);
      await p.context().setOffline(true);
      await p.reload();
      await tab('today');
      assert.equal(await loc('[data-k=read]').getAttribute('aria-pressed'), 'true');
      assert(await loc('[data-row]').isVisible());
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
      assert.deepEqual(errors, []);
      console.log(width, 'passed');
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
