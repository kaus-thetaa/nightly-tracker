// Run from the repository root with node tests/roadmap.cjs.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const load = (file) => fs.readFileSync(file, 'utf8');
const contextData = vm.runInNewContext(
  load('roadmap-data.js') + '\n' + load('roadmap.js') + '\n({Roadmap, RoadmapData})',
);
const { Roadmap, RoadmapData } = contextData;
const { nodes, forks, roots } = Roadmap.data;
const index = new Map(nodes.map((n) => [n.id, n]));
assert.equal(index.size, nodes.length);
const visited = new Set();
function visit(id, ancestors = []) {
  if (id === 'closed') return;
  assert(index.has(id), 'Missing ' + id);
  assert(!ancestors.includes(id), 'Cycle at ' + id);
  visited.add(id);
  const { next, via, requiresYes } = index.get(id);
  if (requiresYes) assert.equal(index.get(requiresYes)?.type, 'decision');
  if (via) visit(via, [...ancestors, id]);
  if (!next) return assert(id.startsWith('o_') && ancestors.includes('d_final'));
  const targets = typeof next === 'string' ? [next] : Object.values(next);
  for (const target of targets) visit(target, [...ancestors, id]);
}
visit('start');
roots.forEach((id) => visit(id));
for (const fork of forks) {
  assert(visited.has(fork.from));
  if (fork.trunkTo) assert(index.has(fork.trunkTo));
  visit(fork.to);
}
assert.equal(visited.size, nodes.length);

const triggers = {
  d_intern27: 'j_apply27',
  d_cgpa4: 'j_intern27',
  d_intern28: 'j_apply28',
  d_ppo: 'j_intern28',
  d_placed: 'j_place',
  d_late: 'j_late',
  d_ms_scores: 'ms_english',
  d_ms_admit: 'ms_apply',
  d_gate28: 'gate28',
  d_gate29: 'gate29',
  d_mtech: 'gate_apply',
  d_cat: 'cat28',
  d_mba: 'cat_pi',
};
Object.assign(triggers, {
  research_result: 'research_writeup',
});
for (const entry of ['tgc', 'cds', 'ssc', 'navy', 'afcat_a', 'afcat_b']) {
  for (const [result, source] of [
    ['result', 'exam'],
    ['fit', 'board'],
    ['merit', 'fit'],
  ])
    if (entry.startsWith('afcat')) {
      const suffix = entry.slice(-1);
      triggers[`def_afcat_${result}_${suffix}`] = `def_afcat_${source}_${suffix}`;
    } else triggers['def_' + entry + '_' + result] = 'def_' + entry + '_' + source;
}
for (const node of nodes) {
  assert(
    !/should (?:i|you) (?:take|sit|keep)|keep this route|take this exam/i.test(
      node.title + ' ' + node.detail,
    ),
  );
  if (node.type !== 'decision' || node.id === 'd_final') continue;
  const trigger = index.get(triggers[node.id]);
  assert(trigger, node.id + ' needs a result trigger');
  assert(
    node.start >= (trigger.type === 'exam' ? trigger.end : trigger.start),
    node.id + ' precedes ' + trigger.id,
  );
}

const retired = ['af_apply_a', 'af_exam_a', 'd_af_a', 'afsb_a', 'd_afsb_a',
  'af_apply_b', 'af_exam_b', 'd_af_b', 'afsb_b', 'd_afsb_b'];
for (const id of retired) assert(!index.has(id));
for (const node of nodes.filter(node => node.board)) assert.equal(node.via, 'def_ssb');
for (const node of nodes.filter(node => /^sem[4-8]_result$/.test(node.id))) {
  assert.equal(node.type, 'info');
  assert.equal(node.next, 'closed');
}
const counts = Object.keys(Roadmap.data.lanes).map(lane => {
  const route = nodes.filter(node => node.lane === lane);
  console.log(lane + ' · ' + route.map(node => node.id).join(', '));
  return { lane, exams: route.filter(node => node.type === 'exam').length,
    decisions: route.filter(node => node.type === 'decision').length };
});
console.table(counts);

const sheets = new Map();
function sheet() {
  const data = [];
  return {
    getLastRow: () => data.length,
    getMaxRows: () => 1000,
    setFrozenRows() {},
    getRange(r, c, h, w) {
      return {
        getValues: () => data.slice(r - 1, r - 1 + h).map((row) => row.slice(c - 1, c - 1 + w)),
        setFontWeight() {},
        setNumberFormat() {},
        setValues(values) {
          values.forEach((valuesRow, i) => {
            const row = (data[r - 1 + i] ||= []);
            valuesRow.forEach((v, j) => (row[c - 1 + j] = v));
          });
          return this;
        },
      };
    },
  };
}
let locked = false;
const context = vm.createContext({
  SpreadsheetApp: {
    getActiveSpreadsheet: () => ({
      getSheetByName: (key) => sheets.get(key),
      insertSheet: (key) => {
        const sh = sheet();
        sheets.set(key, sh);
        return sh;
      },
    }),
    flush() {
      assert(locked);
    },
  },
  LockService: {
    getScriptLock: () => ({
      waitLock() {
        assert(!locked);
        locked = true;
      },
      releaseLock() {
        locked = false;
      },
    }),
  },
  ContentService: { createTextOutput: (s) => ({ setMimeType: () => s }), MimeType: { JSON: 'json' } },
});
const post = vm.runInContext(
  load('apps-script/Code.gs') +
    '\nentries => doPost({postData:{contents:JSON.stringify({action:"roadmap",token:TOKEN,entries})}})',
  context,
);
const row = (value, updated, id = 'note.start') => ({ id, value, updated });
const send = (entries) => JSON.parse(post(entries)).roadmap;
assert.deepEqual(send([row('first', 10)]), [row('first', 10)]);
assert.deepEqual(send([row('=literal', 20), row('other', 11, 'note.ms_gre')]), [
  row('=literal', 20),
  row('other', 11, 'note.ms_gre'),
]);
assert.deepEqual(
  send([row('stale', 15), row('bad', 40, '__proto__'), row('x'.repeat(4001), 41)])[0],
  row('=literal', 20),
);
assert.deepEqual(send([row('', 30)])[0], row('', 30));
assert.equal(send([]).length, 2);
console.log(
  nodes.length + ' nodes reachable; all branches terminate; two-device merge, validation, and reset passed.',
);

// Fixtures are synthetic inputs, never planner defaults.
const readPreset =
  (label) =>
  (id, fallback = '') => {
    const [, sem, field] = id.split(':');
    if (field === 'actual' && +sem.slice(1) <= 3) return '7.33';
    if (field === 'target') return String(RoadmapData.CGPA_PRESETS[label][+sem.slice(1) - 4]);
    return fallback;
  };
const steady = Roadmap.grades(8, readPreset('Steady'));
const push = Roadmap.grades(8, readPreset('Push'));
assert.equal(steady.predicted.toFixed(2), '8.25');
assert.equal(push.predicted.toFixed(2), '8.37');
assert.equal(push.neededFor(8.5).toFixed(1), '9.2');
assert.equal(push.neededFor(9).toFixed(3), '10.002');
assert.equal(push.steps.findIndex((x) => x >= 8) + 1, 6);
assert.equal(Roadmap.percentage('(CGPA - 0.5) * 10', 8.5), 80);
assert.equal(Roadmap.percentage('window.alert(1)', 8.5), null);
const blank = () => '';
assert.equal(Roadmap.sprint('2026-12-14', blank).phase, 'preview');
assert.equal(Roadmap.sprint('2026-12-15', blank).items.length, 6);
assert.equal(Roadmap.sprint('2026-12-20', blank).items.length, 36);
assert.equal(Roadmap.sprint('2027-01-02', blank).phase, 'summary');
for (const entry of RoadmapData.DEFENCE_ENTRIES) {
  const fixture = '2007-01-02';
  for (const { track, dates } of Roadmap.projectedAttempts(entry, fixture, '2028-01-01')) {
    const [, min, max] = entry.ages.find((rule) => rule[0] === track);
    for (const date of dates) {
      const year = +date.slice(0, 4),
        month = +date.slice(5, 7);
      const [, course, offset] = entry.cycles.find((cycle) => cycle[0] === month);
      const age = year + offset - 2007 - (course === 1 ? 1 : 0);
      assert(date >= entry.first && age >= min && age < max);
    }
  }
}
for (const [id, value] of [
  ['dsa:217', '2026-12-15'],
  ['cgpa:s4:target', '8.5'],
  ['ms:tum', 'Applied'],
  ['def:navy', 'Tracking'],
]) {
  send([row(value, 60, id)]);
  assert.deepEqual(
    send([row('stale', 59, id)]).find((r) => r.id === id),
    row(value, 60, id),
  );
}
console.log('Sprint dates, weighted CGPA forecasts, age windows and integration sync prefixes passed.');
