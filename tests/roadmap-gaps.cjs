// Serve the tracker locally and run with Playwright on NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [360, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      await page.addInitScript(() => {
        if (localStorage.getItem('roadmap-test-fixture')) return;
        localStorage.setItem('roadmap-test-fixture', 'yes');
        localStorage.setItem('nt_cfg', JSON.stringify({ gh: '', lc: '' }));
        const row = value => ({ value, updated: 123456789 });
        localStorage.setItem('nt_roadmap', JSON.stringify({
          'answer.d_af_a': row('yes'),
          'note.afsb_b': row('Retired fixture'),
          'note.start': row('Preserved fixture'),
        }));
      });
      await page.clock.setFixedTime(new Date(2026, 11, 13, 12));
      await page.goto(base + '#roadmap');
      await page.waitForFunction(() => document.activeElement.id === 'rmHere');
      const el = selector => page.locator(selector);
      const first = selector => el(selector).first();
      const settle = () => page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const shot = async name => {
        await settle();
        if (process.env.RM_GAPS) await page.screenshot({ path: path.join(process.env.RM_GAPS, width + '-' + name + '.png') });
      };
      const center = selector => first(selector).evaluate(node => node.scrollIntoView({ block: 'center' }));
      const top = selector => first(selector).evaluate(node => node.getBoundingClientRect().top);
      const checkCleanDensity = async () => {
        const max = await page.evaluate(() => {
          const rows = Array.from(document.querySelectorAll('.rm-node:not([hidden], .quiet-node) .rm-label'), node => {
            const box = node.getBoundingClientRect();
            return [box.top, box.bottom];
          });
          return Math.max(0, ...rows.map(([, bottom]) => {
            const y = bottom - 0.01;
            return rows.filter(([start, end]) => start < y + innerHeight && end > y).length;
          }));
        });
        assert(max <= 8, 'Clean shows ' + max + ' labelled rows at ' + width);
        return max;
      };
      assert.equal(await el('[data-view-mode=clean]').getAttribute('aria-pressed'), 'true');
      assert.equal(await el('#rmFilters [data-filter]').count(), 6);
      assert.equal(await el('[data-bud][aria-expanded=false]').count(), 5);
      assert.equal(await el('.rm-month').count(), 1);
      assert.equal(await el('.rm-watermark').count(), 0);
      assert.deepEqual(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('nt_roadmap')))),
        ['note.start']);
      const initial = await checkCleanDensity();
      await page.evaluate(() => scrollTo(0, 0));
      await shot('route-strip');

      const anchor = '#rm-d_intern27';
      const setMode = mode => el('[data-view-mode=' + mode + ']').click();
      await center(anchor);
      const before = await top(anchor);
      await shot('clean');
      await setMode('full');
      await settle();
      const full = await top(anchor);
      assert(Math.abs(before - full) <= 8, 'Clean to Full drift ' + (full - before));
      await shot('full');
      await setMode('clean');
      await settle();
      const clean = await top(anchor);
      assert(Math.abs(clean - before) <= 8, 'Double switch drift ' + (clean - before));
      assert.equal(await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        !Array.from(document.querySelectorAll('#rmBands *')).some(node => node.getAnimations().length)),
        true);

      await el('#rmFilters [data-filter=af]').click();
      assert.equal(await el('[data-bud=af]').getAttribute('aria-expanded'), 'true');
      assert.equal(await el('[data-route=af].rm-node:not([hidden])').count(), 2);
      await shot('buds');
      await el('[data-expand-route=af]').click();
      const defenceMax = await checkCleanDensity();
      await el('[data-node=def_afcat_exam_a]').click();
      assert.match(await el('#rmSheetTitle').innerText(), /AFCAT written exam/);
      await el('#rmClose').click();
      await el('#rmFilters [data-filter=ms]').click();
      assert.equal(await el('[data-bud][aria-expanded=true]').count(), 2);
      const band4 = '[data-band="2027-01-01"]';
      const band7 = '[data-band="2028-08-01"]';
      await el(band4).click();
      await el('[data-node=sem4_mid]').click();
      assert.match(await el('#rmSheetBody').innerText(), /Projected about eight weeks.*Clashes with:.*Revision plan.*Past papers/s);
      assert(await el('#rmSheetBody .rm-tag').first().isVisible());
      assert.match(await el('#rmSheetBody .rm-tags').innerText(), /Mar 2027.*projected/s);
      await shot('college-exam');
      await el('#rmClose').click();
      await el(band7).click();
      assert.equal(await el(band4).getAttribute('aria-expanded'), 'false');
      assert.equal(await el('#rm-sem7_end.quiet-node:not([hidden])').count(), 1);
      assert.equal(await el('#rm-sem7_result .rm-orbs').count(), 0);
      await checkCleanDensity();
      await el('[data-planner=rmExams]').click();
      const exams = await page.evaluate(() => Roadmap.data.nodes.filter(node => node.type === 'exam').length);
      assert.equal(await el('#rmExams .rm-exam-row').count(), exams);
      await shot('all-exams');
      await first('#rmExams [data-open=sem7_end]').click();
      assert.match(await el('#rmSheetBody').innerText(), /Clashes with:.*CAT 2028/s);
      await el('#rmClose').click();

      await setMode('full');
      assert.equal(await el('.rm-bud[aria-expanded=true]').count(), 5);
      assert.equal(await el('.rm-planner-buttons [data-planner]').count(), 4);
      await el('[data-node=def_afcat_result_a]').click();
      await el('#rm-def_afcat_result_a [data-value=yes]').click();
      assert.equal(await el('#rm-def_afcat_board_a').getAttribute('data-state'), 'upcoming');
      await el('[data-node=def_afcat_board_a]').click();
      await el('#rmSheetBody [data-open=def_ssb]').click();
      assert.match(await el('#rmSheetTitle').innerText(), /SSB \/ AFSB/);
      await el('#rmClose').click();
      await center('#rm-def_afcat_exam_a');
      await shot('defence');
      await el('[data-node=def_tgc_later]').click();
      assert.match(await el('#rmSheetBody').innerText(), /Enter your date of birth to see attempts left/);
      await el('#rmClose').click();

      await center('#rm-o_regroup');
      const lastTop = await top('#rm-o_regroup');
      await setMode('clean');
      await settle();
      assert(Math.abs((await top('#rm-o_regroup')) - lastTop) <= 8, 'Terminal anchor drift');
      await setMode('full');

      await page.reload();
      await el('#rmCount').waitFor();
      assert.equal(await el('[data-view-mode=full]').getAttribute('aria-pressed'), 'true');
      assert.equal(await el('#rm-ms_gate_use').count(), 0);
      await el('[data-node=d_gate28]').click();
      await el('#rm-d_gate28 [data-value=yes]').click();
      assert.equal(await el('#rm-ms_gate_use:not([hidden])').count(), 1);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.deepEqual(errors, []);
      console.log(`${width}px: Clean ${initial} initially and ${defenceMax} with Defence expanded; switch drift ${Math.abs(full - before).toFixed(1)}px / ${Math.abs(clean - before).toFixed(1)}px; ${exams} exams; legacy rows dropped; Full survived reload.`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
