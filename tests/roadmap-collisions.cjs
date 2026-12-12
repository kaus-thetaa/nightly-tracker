// Run against the local server with Playwright available in NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto((process.env.TRACKER_URL || 'http://127.0.0.1:8765/') + '#roadmap');
    await page.evaluate(() => document.fonts.ready);
    const decisions = await page.evaluate(() =>
      Roadmap.data.nodes
        .filter((node) => node.type === 'decision' && Object.hasOwn(node.next, 'yes') && !node.review)
        .map(({ id }) => id),
    );
    await page.evaluate(() => {
      // A repeated path and card layout need only be sampled once. Every state still checks layout.
      const sampled = new Set();
      window.checkRoadmapCollision = () => {
        const svg = document.querySelector('#rmEdges').getBoundingClientRect();
        const cards = [...document.querySelectorAll('.rm-card')].map((card) => {
          const box = card.getBoundingClientRect();
          return {
            id: card.id.slice(3),
            left: box.left - svg.left,
            right: box.right - svg.left,
            top: box.top - svg.top,
            bottom: box.bottom - svg.top,
          };
        });
        const layout = JSON.stringify(cards);
        if (document.documentElement.scrollWidth > innerWidth) return 'Horizontal overflow';
        for (const group of document.querySelectorAll('#rmRoutes [data-from]')) {
          const { from, to } = group.dataset,
            path = group.querySelector('path');
          const key = from + to + path.getAttribute('d') + layout;
          if (sampled.has(key)) continue;
          sampled.add(key);
          const length = path.getTotalLength();
          const count = Math.ceil(length / 2);
          for (let i = 0; i <= count; i++) {
            const { x, y } = path.getPointAtLength((length * i) / count);
            const hit = cards.find(
              (c) => c.id !== from && c.id !== to && x > c.left && x < c.right && y > c.top && y < c.bottom,
            );
            if (hit) return from + ' → ' + to + ' hit ' + hit.id;
          }
        }
      };
    });
    // Two animation frames allow the geometry invalidation to settle even with reduced motion.
    const check = async (width, filter, choice) => {
      const error = await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.checkRoadmapCollision()))),
          ),
      );
      assert.equal(error, undefined, [width, filter, choice, error].join(' '));
    };
    const click = (selector) =>
      page
        .locator(selector)
        .first()
        .evaluate((el) => el.click());
    await click('#rmWhat');
    for (const width of [360, 768, 1040, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const filter of ['all', 'job', 'ms', 'gate', 'cat', 'af']) {
        await click('[data-filter="' + filter + '"]');
        await check(width, filter, 'initial');
        for (const id of decisions) {
          for (const value of ['yes', 'no']) {
            await click('#rm-' + id + ' [data-value="' + value + '"]');
            await check(width, filter, id + '=' + value);
          }
          await click('#rm-' + id + ' [data-value=no]');
        }
      }
      console.log(width + 'px passed all six filters and both answers at every binary decision.');
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
