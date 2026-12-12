// Serve the repo locally, then run with Playwright available in NODE_PATH.
// CHROME_PATH can select an installed Chromium. RM_SHOTS optionally saves the three screenshots.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
  const errors = [];
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 850 },
  });
  try {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    // Optional unrelated services use no credentials or handles in this fixture.
    await page.addInitScript(() => {
      if (!localStorage.getItem('nt_cfg')) localStorage.setItem('nt_cfg', JSON.stringify({ gh: '', lc: '' }));
    });
    await page.goto(base + '#roadmap');
    const el = (s) => page.locator(s);
    const click = (s) => el(s).first().click();
    const field = (id) => el('[data-field="' + id + '"]');
    const fill = async (id, v) => {
      await field(id).fill(v);
      await field(id).press('Tab');
    };
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('nt_roadmap') || '{}'));
    const route = async (tab) => {
      await page.evaluate((t) => showTab(t), tab);
      assert.equal(await el('.view:not([hidden])').getAttribute('data-view'), tab);
    };
    const answer = (id, v) => click('#rm-' + id + ' [data-value="' + v + '"]');
    const live = async (id) => (await el('#rm-' + id).getAttribute('data-state')) !== 'closed';
    const nodes = await page.evaluate(() => Roadmap.data.nodes);
    await page.waitForFunction(() => document.activeElement.id === 'rmHere');
    assert.deepEqual(await page.evaluate(() => Roadmap.bands().map((b) => [b.label, b.start, b.end])), [
      ['Vacation', '2026-12-01', '2026-12-31'],
      ['Sem 4', '2027-01-01', '2027-05-31'],
      ['Vacation', '2027-06-01', '2027-07-31'],
      ['Sem 5', '2027-08-01', '2027-11-30'],
      ['Vacation', '2027-12-01', '2027-12-31'],
      ['Sem 6', '2028-01-01', '2028-05-31'],
      ['Vacation', '2028-06-01', '2028-07-31'],
      ['Sem 7', '2028-08-01', '2028-11-30'],
      ['Vacation', '2028-12-01', '2028-12-31'],
      ['Sem 8', '2029-01-01', '2029-05-31'],
      ['After', '2029-06-01', '9999-12-31'],
    ]);
    for (const width of [360, 768, 1040, 1280]) {
      await page.setViewportSize({ width, height: 850 });
      await el('#rm-af_exam_a').evaluate((e) => e.closest('section').scrollIntoView());
      await page.waitForTimeout(150);
      const problems = await page.evaluate(() => {
        const issues = [],
          articles = [...document.querySelectorAll('.rm-card')];
        if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
        const rects = articles.map((c) => c.getBoundingClientRect());
        for (let i = 0; i < rects.length; i++) {
          const a = rects[i];
          if (!a.width || !a.height || +getComputedStyle(articles[i]).opacity === 0) issues.push('invisible');
          if (
            rects
              .slice(i + 1)
              .some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
          )
            issues.push('overlap');
        }
        const svg = document.querySelector('#rmEdges'),
          box = svg.getBoundingClientRect();
        for (const g of svg.querySelectorAll('[data-from]')) {
          const p = g.querySelector('path');
          for (const [id, length] of [
            [g.dataset.from, 0],
            [g.dataset.to, p.getTotalLength()],
          ]) {
            if (length === 0 && g.querySelector('circle')) {
              const circle = g.querySelector('circle'),
                target = p.getPointAtLength(0);
              if (
                Math.hypot(+circle.getAttribute('cx') - target.x, +circle.getAttribute('cy') - target.y) > 1.2
              )
                issues.push('fork disconnected');
              continue;
            }
            const r = document.querySelector('#rm-' + id + ' .rm-port').getBoundingClientRect(),
              point = p.getPointAtLength(length);
            if (
              Math.hypot(
                point.x + box.left - r.left - r.width / 2,
                point.y + box.top - r.top - r.height / 2,
              ) > 1.2
            )
              issues.push(id + ' disconnected');
          }
        }
        return issues;
      });
      assert.deepEqual(problems, [], String(width));
      if (process.env.RM_SHOTS)
        await page.screenshot({ path: path.join(process.env.RM_SHOTS, width + '.png') });
    }
    for (const [id, tag] of Object.entries({
      cat28: 'Clashes with end-sems',
      gate28: 'During Sem 6',
      gate29: 'During Sem 8',
      af_exam_a: 'During Sem 7',
      afsb_a: 'During Sem 7',
    })) {
      assert((await el('#rm-' + id).innerText()).includes(tag));
      await click('#rm-' + id + ' .rm-open');
      assert((await el('#rmSheetBody').innerText()).includes(tag));
      await click('#rmClose');
    }
    for (const n of nodes.filter((n) => n.type === 'exam'))
      assert((await el('#rm-' + n.id).innerText()).includes('projected'));
    assert.equal(await el('#rm-ms_gre .amber').count(), 0);
    // Lock reachable upstream choices, try both branches, and reset between routes.
    for (const n of nodes.filter((n) => n.type === 'decision' && !n.review && n.id !== 'd_final')) {
      assert(await live(n.id), n.id + ' initially reachable');
      for (const v of ['yes', 'no']) {
        await answer(n.id, v);
        const next = n.next[v];
        if (next !== 'closed') {
          await page.waitForFunction(
            ([from, to]) =>
              document
                .querySelector('#rmEdges [data-from="' + from + '"][data-to="' + to + '"]')
                .classList.contains('solid'),
            [n.id, next],
          );
          assert(await live(next));
        }
        const other = n.next[v === 'yes' ? 'no' : 'yes'];
        if (other !== 'closed' && other !== next) {
          await page.waitForFunction(
            ([from, to]) =>
              document
                .querySelector('#rmEdges [data-from="' + from + '"][data-to="' + to + '"]')
                .classList.contains('closed'),
            [n.id, other],
          );
        }
      }
      await answer(n.id, 'no');
    }
    await answer('d_intern28', 'yes');
    assert(await live('j_intern28'));
    assert(!(await live('j_alt28')));
    await answer('d_intern28', 'no');
    assert(!(await live('j_intern28')));
    assert(await live('j_alt28'));
    await answer('d_intern28', 'no');
    assert.deepEqual(
      await el('#rm-d_final [data-value]').evaluateAll((es) => es.map((e) => e.dataset.value)),
      ['regroup'],
    );
    for (const [id, v] of [
      ['d_intern28', 'yes'],
      ['d_ppo', 'yes'],
      ['d_ms_go', 'yes'],
      ['d_ms_admit', 'yes'],
      ['d_gate28', 'yes'],
      ['d_mtech', 'yes'],
      ['d_cat', 'yes'],
      ['d_mba', 'yes'],
      ['d_med', 'yes'],
      ['d_af_a', 'yes'],
      ['d_afsb_a', 'yes'],
    ])
      await answer(id, v);
    for (const v of ['job', 'ms', 'mtech', 'mba', 'iaf']) {
      await answer('d_final', v);
      assert(await live('o_' + v));
    }
    await click('#rmGrades summary');
    for (const i of [1, 2, 3]) await fill('sgpa.' + i, '7.0');
    assert.match(await el('.rm-stats').innerText(), /8\.88/);
    assert.match(await el('.rm-stats').innerText(), /8\.60/);
    await click('#rmLines summary');
    await fill('line.cgpa', '9.0');
    assert.match(await el('.rm-stats').innerText(), /10\.20 · not reachable/);
    await fill('line.cgpa', '8');
    await fill('sgpa.4', '10');
    assert.equal(await el('#rm-d_cgpa4 [data-value=no]').getAttribute('aria-pressed'), 'true');
    await fill('credits.4', '30');
    for (const i of [1, 2, 3]) await fill('credits.' + i, '10');
    assert.equal(await el('#rm-d_cgpa4 [data-value=yes]').getAttribute('aria-pressed'), 'true');
    await answer('d_cgpa4', 'no');
    await click('#rm-d_cgpa4 .rm-open');
    await click('[data-auto=d_cgpa4]');
    await click('#rmClose');
    assert.equal(await el('#rm-d_cgpa4 [data-value=yes]').getAttribute('aria-pressed'), 'true');
    await click('#rmFilters [data-filter=gate]');
    assert.equal(await el('#rm-start.dimmed').count(), 1);
    await click('#rmFilters [data-filter=all]');
    await click('#rm-d_pick .rm-open');
    await click('#rmSheetBody [data-lane=cat]');
    await click('#rmSheetBody [data-lane=af]');
    assert.equal(await el('#rmWarning').innerText(), '');
    await click('#rmSheetBody [data-lane=cat]');
    await click('#rmSheetBody [data-lane=af]');
    await click('#rmClose');
    await click('#rm-ms_gre .rm-open');
    await fill('note.ms_gre', 'Keep this note');
    await field('tick.ms_gre.0').check();
    await fill('date.ms_gre', '2028-07-06');
    await field('confirmed.ms_gre').check();
    await click('#rmClose');
    await click('#rmLines [data-lane=ms]');
    assert(!(await live('ms_gre')));
    await click('#rmLines [data-lane=ms]');
    assert(await live('ms_gre'));
    const before = await state();
    await click('#rmWhat');
    await answer('d_ms_go', 'no');
    assert(!(await live('ms_apply')));
    await click('[data-exit]');
    assert(await live('ms_apply'));
    assert.deepEqual(await state(), before);
    await page.reload();
    await page.waitForSelector('.rm-card');
    assert.deepEqual(await state(), before);
    await click('#rm-ms_gre .rm-open');
    assert.equal(await field('note.ms_gre').inputValue(), 'Keep this note');
    await click('#rmClose');
    await route('setup');
    const download = page.waitForEvent('download');
    await el('#backupExport').evaluate((e) => e.click());
    const file = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'roadmap-backup-')), 'backup.json');
    await (await download).saveAs(file);
    await page.evaluate(() => localStorage.removeItem('nt_roadmap'));
    await el('#backupFile').setInputFiles(file);
    await page.waitForFunction(() => !document.querySelector('#backupPreview').hidden);
    await el('#backupImport').evaluate((e) => e.click());
    await click('#backupOpen');
    await page.waitForLoadState();
    assert.deepEqual(await state(), before);
    for (const tab of ['today', 'timer', 'progress', 'goals', 'more', 'goals', 'learning', 'roadmap']) {
      const nav = ['learning', 'roadmap'].includes(tab) ? '#planNav' : '#tabbar';
      await click(nav + ' [data-tab="' + tab + '"]');
      assert.equal(await el('.view:not([hidden])').getAttribute('data-view'), tab);
    }
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('#rmHere');
    assert.deepEqual(await state(), before);
    await context.setOffline(false);
    const requests = [];
    let legacy = true;
    await page.route('**/fake-exec*', async (r) => {
      if (r.request().method() === 'GET') return r.fulfill({ json: { ok: true, days: [], weeks: [] } });
      const body = r.request().postDataJSON();
      requests.push(body.entries);
      await r.fulfill({ json: legacy ? { ok: true } : { ok: true, roadmap: body.entries } });
    });
    await page.evaluate(() => {
      cfg.url = location.origin + '/fake-exec';
      cfg.token = 'test';
      Roadmap.open();
    });
    await page.waitForFunction(() => document.querySelector('#rmStatus').textContent.includes('Redeploy'));
    legacy = false;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForFunction(() => document.querySelector('#rmStatus').textContent.includes('Synced'));
    assert(requests[0].length > 0);
    assert.deepEqual(requests[0], requests[1]);
    await context.setOffline(true);
    await click('#rm-ms_gre .rm-open');
    await fill('note.ms_gre', '');
    await click('#rmClose');
    await page.waitForTimeout(650);
    assert.equal(requests.length, 2);
    await context.setOffline(false);
    await page.waitForFunction(
      () =>
        document.querySelector('#rmStatus').textContent.includes('Synced') ||
        document.querySelector('#rmStatus').textContent.includes('pending'),
    );
    assert.deepEqual(
      requests.at(-1).map((r) => [r.id, r.value]),
      [['note.ms_gre', '']],
    );
    assert.deepEqual(errors, []);
    console.log('Browser acceptance checks passed.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
