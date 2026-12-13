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
      if (!localStorage.getItem('nt_roadmap_view')) localStorage.setItem('nt_roadmap_view', JSON.stringify('full'));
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
    const reveal = async (id) => {
      const node = el('#rm-' + id);
      if (!(await node.isVisible()))
        await click('#rmFilters [data-filter="' + (await node.getAttribute('data-route')) + '"]');
    };
    const openNode = async (id) => {
      await reveal(id);
      const node = el('[data-node="' + id + '"]');
      if ((await node.getAttribute('aria-expanded')) !== 'true') await node.click();
      if (!(await el('#rmSheet').isVisible())) await click('#rm-' + id + ' .rm-orbs [data-open]');
    };
    const pick = async (id) => {
      await reveal(id);
      const node = el('[data-node="' + id + '"]');
      if ((await node.getAttribute('aria-expanded')) !== 'true') await node.click();
    };
    const answer = async (id, v) => {
      if (id === 'd_final') {
        await openNode(id);
        await click('#rmSheetBody [data-value="' + v + '"]');
        await click('#rmClose');
      } else {
        await pick(id);
        await click('#rm-' + id + ' [data-value="' + v + '"]');
      }
    };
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
    for (const [id, tag] of Object.entries({
      cat28: 'Clashes with end-sems',
      gate28: 'During Sem 6',
      gate29: 'During Sem 8',
      def_afcat_exam_a: 'During Sem 7',
      def_afcat_board_a: 'During Sem 7',
    })) {
      await reveal(id);
      assert((await el('#rm-' + id).innerText()).includes(tag));
      await openNode(id);
      assert((await el('#rmSheetBody').innerText()).includes(tag));
      await click('#rmClose');
    }
    for (const n of nodes.filter((n) => n.type === 'exam'))
      assert((await el('#rm-' + n.id).innerText()).includes('projected'));
    assert.equal(await el('#rm-ms_gre .amber').count(), 0);
    // Lock reachable upstream choices, try both branches, and reset between routes.
    for (const n of nodes.filter(
      (n) => n.type === 'decision' && !['d_final', 'research_result'].includes(n.id),
    )) {
      assert(await live(n.id), n.id + ' initially reachable');
      for (const v of ['yes', 'no']) {
        await answer(n.id, v);
        const next = n.next[v];
        if (next !== 'closed') assert(await live(next));
        await page.waitForFunction(
          ([id, v]) =>
            document
              .querySelector('#rmEdges [data-decision="' + id + '"][data-choice="' + v + '"]')
              ?.classList.contains('taken'),
          [n.id, v],
        );
        await page.waitForFunction(
          ([id, v]) =>
            document
              .querySelector(
                '#rmEdges [data-decision="' + id + '"][data-choice="' + (v === 'yes' ? 'no' : 'yes') + '"]',
              )
              ?.classList.contains('closed'),
          [n.id, v],
        );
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
    await openNode('d_final');
    assert.deepEqual(
      await el('#rmSheetBody [data-value]').evaluateAll((es) => es.map((e) => e.dataset.value)),
      ['regroup'],
    );
    await click('#rmClose');
    for (const [id, v] of [
      ['d_intern28', 'yes'],
      ['d_ppo', 'yes'],
      ['d_ms_scores', 'yes'],
      ['d_ms_admit', 'yes'],
      ['d_gate28', 'yes'],
      ['d_mtech', 'yes'],
      ['d_cat', 'yes'],
      ['d_mba', 'yes'],
      ['def_afcat_result_a', 'yes'],
      ['def_afcat_fit_a', 'yes'],
      ['def_afcat_merit_a', 'yes'],
    ])
      await answer(id, v);
    for (const v of ['job', 'ms', 'mtech', 'mba', 'defence']) {
      await answer('d_final', v);
      assert(await live('o_' + v));
    }
    await click('[data-planner=rmGrades]');
    for (const i of [1, 2, 3]) await fill('cgpa:s' + i + ':actual', '7.0');
    assert.match(await el('.rm-stats').innerText(), /8\.88/);
    assert.match(await el('.rm-stats').innerText(), /8\.60/);
    await click('#rmPlanClose');
    await click('[data-planner=rmLines]');
    await fill('prof:cgpa', '9.0');
    await click('#rmPlanClose');
    await click('[data-planner=rmGrades]');
    assert.match(await el('.rm-goals-list').first().innerText(), /Not reachable · needs 10\.200/);
    await click('#rmPlanClose');
    await click('[data-planner=rmLines]');
    await fill('prof:cgpa', '8');
    await click('#rmPlanClose');
    await click('[data-planner=rmGrades]');
    await fill('cgpa:s4:actual', '10');
    await click('#rmPlanClose');
    await pick('d_cgpa4');
    assert.equal(await el('#rm-d_cgpa4 [data-value=no]').getAttribute('aria-pressed'), 'true');
    await click('[data-planner=rmGrades]');
    await fill('cgpa:s4:credits', '30');
    for (const i of [1, 2, 3]) await fill('cgpa:s' + i + ':credits', '10');
    await click('#rmPlanClose');
    await pick('d_cgpa4');
    assert.equal(await el('#rm-d_cgpa4 [data-value=yes]').getAttribute('aria-pressed'), 'true');
    await answer('d_cgpa4', 'no');
    await openNode('d_cgpa4');
    await click('[data-auto=d_cgpa4]');
    await click('#rmClose');
    assert.equal(await el('#rm-d_cgpa4 [data-value=yes]').getAttribute('aria-pressed'), 'true');
    await reveal('gate28');
    if (!(await el('#rm-start.dimmed').count())) {
      await click('#rmFilters [data-filter=gate]');
      await click('#rmFilters [data-filter=gate]');
    }
    assert.equal(await el('#rm-start.dimmed').count(), 1);
    await openNode('ms_gre');
    await fill('note.ms_gre', 'Keep this note');
    await field('tick.ms_gre.0').check();
    await fill('date.ms_gre', '2028-07-06');
    await field('confirmed.ms_gre').check();
    await click('#rmClose');
    await click('[data-planner=rmLines]');
    await click('#rmLines [data-lane=ms]');
    assert(await live('ms_gre'));
    await click('#rmLines [data-lane=ms]');
    assert(await live('ms_gre'));
    await click('#rmPlanClose');
    assert.equal(await el('#rm-research_result').count(), 0);
    await openNode('research_writeup');
    await field('prof:research-submitted').check();
    await fill('prof:research-result', '2027-08-01');
    await click('#rmClose');
    await openNode('research_result');
    assert.match(await el('#rmSheetTitle').innerText(), /Paper result/);
    await click('#rmClose');
    await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+05:30'));
    await route('today');
    await el('#todayPlan').evaluate((el) => (el.open = true));
    assert.match(await el('#todayPlan').innerText(), /Day 1/);
    await el('[data-plan-field="dsa:217"]').check();
    await page.clock.setFixedTime(new Date('2026-12-20T12:00:00+05:30'));
    await route('today');
    assert.match(await el('#todayPlan').innerText(), /Day 6/);
    assert.match(await el('#todayPlan').innerText(), /Carried over/);
    await page.clock.setFixedTime(new Date('2027-01-02T12:00:00+05:30'));
    await route('today');
    assert.match(await el('#todayPlan').innerText(), /Sprint summary/);
    await route('roadmap');
    await click('[data-planner=rmGrades]');
    await fill('cgpa:s4:target', '8.5');
    await click('#rmPlanClose');
    await click('[data-planner=rmMs]');
    await click('[data-entry="ms:tum"] summary');
    await field('ms:tum').selectOption('Applied');
    await click('#rmPlanClose');
    await click('[data-planner=rmDefence]');
    await click('[data-entry="def:afcat"] summary');
    assert.match(await el('[data-entry="def:afcat"]').innerText(), /Not open to you yet/);
    await click('#rmPlanClose');
    const before = await state();
    await click('#rmWhat');
    await answer('d_ms_scores', 'no');
    assert(await live('ms_apply'));
    await click('[data-exit]');
    assert(await live('ms_apply'));
    assert.deepEqual(await state(), before);
    await page.reload();
    await page.waitForSelector('.rm-node');
    assert.deepEqual(await state(), before);
    await openNode('ms_gre');
    assert.equal(await field('note.ms_gre').inputValue(), 'Keep this note');
    await click('#rmClose');
    await route('setup');
    const download = page.waitForEvent('download');
    await el('#backupExport').evaluate((e) => e.click());
    const file = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'roadmap-backup-')), 'backup.json');
    await (await download).saveAs(file);
    const backup = JSON.parse(await fs.readFile(file, 'utf8'));
    const archived = JSON.parse(backup.entries.nt_roadmap);
    archived['note.af_apply_a'] = { value: 'Legacy backup fixture', updated: 1 };
    backup.entries.nt_roadmap = JSON.stringify(archived);
    await fs.writeFile(file, JSON.stringify(backup));
    await page.evaluate(() => localStorage.removeItem('nt_roadmap'));
    await el('#backupFile').setInputFiles(file);
    await page.waitForFunction(() => !document.querySelector('#backupPreview').hidden);
    await el('#backupImport').evaluate((e) => e.click());
    await Promise.all([page.waitForEvent('load'), click('#backupOpen')]);
    await route('roadmap');
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('nt_roadmap') || '{}')['note.af_apply_a']);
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
      const rows = [...body.entries, { id: 'note.af_apply_a', value: 'Remote legacy fixture', updated: 2 }];
      await r.fulfill({ json: legacy ? { ok: true } : { ok: true, roadmap: rows } });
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
    for (const id of ['dsa:217', 'cgpa:s4:target', 'ms:tum'])
      assert(requests[0].some((row) => row.id === id));
    assert.deepEqual(requests[0], requests[1]);
    assert.equal((await state())['note.af_apply_a'], undefined);
    await context.setOffline(true);
    await openNode('ms_gre');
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
