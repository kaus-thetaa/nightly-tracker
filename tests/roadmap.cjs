// Run from the repository root with node tests/roadmap.cjs.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const load = (file) => fs.readFileSync(file, 'utf8');
const { nodes, forks } = vm.runInNewContext(load('roadmap.js') + '\nRoadmap.data');
const index = new Map(nodes.map((n) => [n.id, n]));
assert.equal(index.size, nodes.length);
const visited = new Set();
function visit(id, ancestors = []) {
  if (id === 'closed') return;
  assert(index.has(id), 'Missing ' + id);
  assert(!ancestors.includes(id), 'Cycle at ' + id);
  visited.add(id);
  const { next } = index.get(id);
  if (!next) return assert(id.startsWith('o_') && ancestors.includes('d_final'));
  const targets = typeof next === 'string' ? [next] : Object.values(next);
  for (const target of targets) visit(target, [...ancestors, id]);
}
visit('start');
for (const fork of forks) {
  assert(visited.has(fork.from));
  visit(fork.to);
}
assert.equal(visited.size, nodes.length);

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
