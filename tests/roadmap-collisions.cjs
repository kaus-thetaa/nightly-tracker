// Serve the tracker locally. Run with Playwright available in NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
const routes = ['ms', 'gate', 'cat', 'af'];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [360, 768, 1040, 1280]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
        hasTouch: true,
      });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await page.addInitScript(() => localStorage.setItem('nt_cfg', JSON.stringify({ gh: '', lc: '' })));
      await page.goto(base + '#roadmap');
      await page.evaluate(() => document.fonts.ready);
      const click = (selector) => page.locator(selector).first().click();
      const route = (lane) => click(`#rmFilters [data-filter="${lane}"]`);
      const settle = () =>
        page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
      const shot = async (label) => {
        if (process.env.RM_RIVER) {
          await settle();
          await page.screenshot({ path: path.join(process.env.RM_RIVER, width + '-' + label + '.png') });
        }
      };
      const check = async (label) => {
        await settle();
        const result = await page.evaluate(() => {
          const svg = document.querySelector('#rmEdges'),
            bounds = svg.getBoundingClientRect();
          const rects = [...document.querySelectorAll('.rm-node:not([hidden]) .rm-label')].map((el) => {
            const { left, right, top, bottom } = el.getBoundingClientRect();
            return {
              left: left - bounds.left,
              right: right - bounds.left,
              top: top - bounds.top,
              bottom: bottom - bounds.top,
              id: el.closest('article').id,
            };
          });
          const inside = (x, y, r) => x > r.left && x < r.right && y > r.top && y < r.bottom;
          if (document.documentElement.scrollWidth > innerWidth) return 'horizontal overflow';
          for (const [i, a] of rects.entries())
            for (const b of rects.slice(i + 1))
              if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
                return a.id + ' overlaps ' + b.id;
          for (const line of svg.querySelectorAll('path')) {
            const length = line.getTotalLength();
            const count = Math.ceil(length / 1.5);
            for (let i = 0; i <= count; i++) {
              const p = line.getPointAtLength((i / count) * length);
              const hit = rects.find((r) => inside(p.x, p.y, r));
              if (hit) return 'line overlaps ' + hit.id;
            }
          }
        });
        assert.equal(result, undefined, [width, label, result].join(' '));
      };
      await page.waitForFunction(() => document.activeElement.id === 'rmHere');
      await shot('first-open');
      await check('all folded');
      for (const first of routes) {
        await route(first);
        await check(first);
        if (width >= 900)
          for (const second of routes.filter((r) => r !== first)) {
            await route(second);
            await check(first + ' + ' + second);
            await route(second);
          }
        await route(first);
      }
      await route('ms');
      await page.locator('[data-bud=ms]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await shot('one-route');
      await route('gate');
      await page.locator('[data-bud=gate]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await shot(width >= 900 ? 'two-routes' : 'route-replaced');
      const opened = await page.locator('.rm-bud[aria-expanded=true]').count();
      assert.equal(opened, width >= 900 ? 2 : 1);
      const decision = page.locator('[data-node=d_intern27]');
      await decision.focus();
      await page.keyboard.press('ArrowLeft');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.value), 'yes');
      await page.keyboard.press('Enter');
      await shot('answer-yes');
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.value), 'no');
      await page.keyboard.press('Enter');
      await shot('answer-no');
      await click('#rmWhat');
      await decision.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await shot('what-if');
      await click('[data-exit]');
      if (width === 1280) {
        const nodes = await page.evaluate(() =>
          Roadmap.data.nodes.map((n) => ({
            id: n.id,
            lane: n.lane,
            binary: n.type === 'decision' && !n.review && n.id !== 'd_final',
          })),
        );
        for (const node of nodes) {
          const target = page.locator(`[data-node="${node.id}"]`);
          if (!(await target.isVisible())) await route(node.lane);
          assert(await target.getAttribute('aria-label'));
          for (const keyboard of [true, false]) {
            if ((await target.getAttribute('aria-expanded')) === 'true') await target.click();
            if (keyboard) {
              await target.focus();
              await page.keyboard.press('Enter');
            } else await target.tap();
            if (node.binary) {
              const details = page.locator(`#rm-${node.id} [data-open="${node.id}"]`);
              if (keyboard) {
                for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
                assert.equal(await page.evaluate(() => document.activeElement.dataset.open), node.id);
                await page.keyboard.press('Enter');
              } else await details.tap();
            }
            await page.locator('#rmSheet[open]').waitFor();
            await click('#rmClose');
          }
        }
      }
      assert.deepEqual(errors, []);
      console.log(width + 'px passed label and path clearance, route limits, and keyboard decisions.');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
