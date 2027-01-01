const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');
const vm = require('node:vm');
const base = process.env.TRACKER_URL || 'http://127.0.0.1:8765/';

// Run the repository's actual merge and serialization logic on an in-memory sheet.
function sheetSync() {
  let rows = [['dotlog:fixture', '"done"', 1]];
  const sheet = {
    getLastRow: () => rows.length + 1,
    getRange: () => ({
      getValues: () => structuredClone(rows),
      setValues: values => { rows = structuredClone(values); },
    }),
  };
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(require.resolve('../apps-script/Code.gs'), 'utf8'), context);
  context.sheet_ = () => sheet;
  return context.syncRoadmap_;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [320, 1280]) {
      const sync = sheetSync();
      const p = await browser.newPage({viewport:{width,height:800},serviceWorkers:'block'});
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.setDefaultTimeout(10000);
      const endpoint = new URL('sheet-fixture',base).href;
      let fail = false;
      await p.route('**/*', route => {
        const req = route.request();
        if (req.url().startsWith(endpoint)) {
          const call = req.method()==='POST' ? req.postDataJSON() : {};
          if (call.action === 'roadmap') {
            if (fail && call.entries.length) return route.abort();
            return route.fulfill({json:{ok:true,roadmap:sync(call.entries)}});
          }
          return route.fulfill({json:{ok:true,days:[],weeks:[],events:[]}});
        }
        return req.url().startsWith(base) ? route.continue() : route.abort();
      });
      await p.goto(base+'#today');
      await p.locator('#creatorToday').click();
      await p.locator('#storyConnect').waitFor();
      assert(await p.locator('#storyNew').isDisabled());
      await p.evaluate(url=>localStorage.setItem('nt_cfg',JSON.stringify({url,token:'fixture',lc:'',gh:''})),endpoint);
      await p.reload();
      const open = p.locator('#storyNew');
      await open.click();
      const field = name => p.locator('#storyForm [name='+name+']');
      const save = () => p.locator('#storySave').click();
      const body = 'Private fixture\n<script>alert(1)</script>';
      await field('title').fill('Fixture card');
      await field('body').fill(body);
      await field('source').fill('https://example.org/story');
      await field('date').fill('2027-01-01');
      assert(await p.locator('#storyDialog').evaluate(d=>d.scrollWidth<=d.clientWidth));
      fail = true;
      await save();
      await p.getByText(/Save unconfirmed/).waitFor();
      assert.equal(await field('body').inputValue(),body);
      fail = false;
      await save();
      for (const stage of ['Scripts','Posts']) {
        await p.locator('.story-title').click();
        assert.equal(await field('body').inputValue(),body);
        await field('stage').selectOption(stage);
        if (stage==='Posts') await field('published').fill('https://example.org/published');
        await save();
        await p.locator('#storyDialog').waitFor({state:'hidden'});
      }
      await p.reload();
      await p.locator('.story-column:last-child .story-title').waitFor();
      assert.deepEqual(await p.locator('.story-column h2').allTextContents(),['Ideas','Scripts','Posts']);
      assert.equal(await p.locator('.story-item a').count(),2);
      assert.equal(sync([]).length,2);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('Private fixture')));
      assert.deepEqual(errors,[]);
      console.log('Creator board passed',width,base);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
