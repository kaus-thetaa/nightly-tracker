// Serve the tracker locally. Run with Playwright available in NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
const routes = ['ms', 'gate', 'cat', 'af', 'research'];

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
      await page.addInitScript(() => {
        localStorage.setItem('nt_cfg', JSON.stringify({ gh: '', lc: '' }));
        localStorage.setItem('nt_roadmap_motion', JSON.stringify('off'));
      });
      await page.goto(base + '#roadmap');
      await page.evaluate(() => document.fonts.ready);
      const click = (selector) => page.locator(selector).first().click();
      const route = (lane) => click(`[data-bud="${lane}"]`);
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
          const rects = [...document.querySelectorAll('.rm-node:not([hidden]):not(.quiet-node) .rm-label')].map((el) => {
            const { left, right, top, bottom } = el.getBoundingClientRect();
            const node = el.closest('article');
            const dot = node.querySelector('.rm-glyph').getBoundingClientRect();
            const stem = node.querySelector('.rm-stem').getBoundingClientRect();
            return {
              left: left - bounds.left,
              right: right - bounds.left,
              top: top - bounds.top,
              bottom: bottom - bounds.top,
              id: node.id,
              dot: {
                left: dot.left - bounds.left,
                right: dot.right - bounds.left,
                top: dot.top - bounds.top,
                bottom: dot.bottom - bounds.top,
              },
              stem: {
                left: stem.left - bounds.left,
                right: stem.right - bounds.left,
                top: stem.top - bounds.top,
                bottom: stem.bottom - bounds.top,
              },
              lane: node.dataset.route,
              anchor: el.closest('article').getBoundingClientRect().top - bounds.top + 24,
            };
          });
          if (document.documentElement.scrollWidth > innerWidth) return 'horizontal overflow';
          const paths = [...svg.querySelectorAll('path')].map((line) => {
            const length = line.getTotalLength(),
              count = Math.max(1, Math.ceil(length / 2));
            return {
              lane: line.dataset.route,
              start: line.dataset.forkStart === '' ? undefined : +line.dataset.forkStart,
              points: Array.from({ length: count + 1 }, (_, i) =>
                line.getPointAtLength((length * i) / count),
              ),
            };
          });
          const starts = new Map(paths.map((path) => [path.lane, path.start]));
          for (const time of [null, 0, 3, 6, 9]) {
            const bend = (y, lane) =>
              time === null
                ? 0
                : Roadmap.displacement(y, time, innerHeight, innerWidth >= 900 ? 14 : 9, starts.get(lane));
            const shifted = rects.map((r) => {
              const dx = bend(r.anchor, r.lane);
              return {
                ...r,
                left: r.left + dx,
                right: r.right + dx,
                dot: { ...r.dot, left: r.dot.left + dx, right: r.dot.right + dx },
                stem: { ...r.stem, left: r.stem.left + dx, right: r.stem.right + dx },
              };
            });
            for (const a of shifted)
              if (
                a.left < a.dot.right &&
                a.right > a.dot.left &&
                a.top < a.dot.bottom &&
                a.bottom > a.dot.top
              )
                return a.id + ' overlaps its dot at ' + time;
            for (const a of shifted)
              for (const b of shifted) {
                const stem = b.stem;
                if (
                  stem?.right > stem?.left &&
                  a.left < stem.right &&
                  a.right > stem.left &&
                  a.top < stem.bottom &&
                  a.bottom > stem.top
                )
                  return a.id + ' overlaps a connector at ' + time;
              }
            for (const [i, a] of shifted.entries())
              for (const b of shifted.slice(i + 1))
                if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
                  return a.id + ' overlaps ' + b.id + ' at ' + time;
            for (const line of paths)
              for (const p of line.points) {
                const x = p.x + bend(p.y, line.lane);
                const hit = shifted.find((r) => x > r.left && x < r.right && p.y > r.top && p.y < r.bottom);
                if (hit) return 'line overlaps ' + hit.id + ' at ' + time;
              }
          }
        });
        assert.equal(result, undefined, [width, label, result].join(' '));
      };
      await page.waitForFunction(() => document.activeElement.id === 'rmHere');
      await shot('first-open');
      await check('all folded');
      const missing = await page.evaluate(() =>
        [...document.querySelectorAll('.rm-node, .rm-fork')]
          .filter(
            (el) =>
              !el.querySelector('.rm-kicker')?.textContent.trim() ||
              !el.querySelector('strong')?.textContent.trim(),
          )
          .map((el) => el.id || el.dataset.fork),
      );
      console.log(width + 'px missing tags or titles:', JSON.stringify(missing));
      assert.deepEqual(missing, []);
      for (const first of routes) {
        await route(first);
        await check(first);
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
      await shot('two-routes');
      const opened = await page.locator('.rm-bud[aria-expanded=true]').count();
      assert.equal(opened, 2);
      await click('[data-view-mode=full]');
      await check('full');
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
          Roadmap.data.nodes
            .filter((n) => !['research_result', 'ms_gate_use'].includes(n.id))
            .map((n) => ({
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
