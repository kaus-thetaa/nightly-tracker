(() => {
  'use strict';
  const items = Object.freeze([
    { id: 'internship-mail', label: 'Internship inbox', days: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'outreach-drafts', label: 'Outreach drafts', days: [1, 2, 3, 4, 5] },
    { id: 'creator-workflow', label: 'Creator workflow', days: [0, 3, 6] },
  ]);
  const zone = 'Asia/Kolkata';
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  function indiaDate(when = new Date()) {
    const p = Object.fromEntries(formatter.formatToParts(when).map(({ type, value }) => [type, value]));
    return [p.year, p.month, p.day].join('-');
  }
  function forDate(date) {
    const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
    return items.filter(item => item.days.includes(weekday));
  }
  function readCompletions(rows, date, now = Date.now()) {
    const done = new Map();
    if (!Array.isArray(rows)) return done;
    const expected = new Map(forDate(date).map(item => ['dotlog:' + date + ':' + item.id, item.id]));
    for (const row of rows) {
      if (!row || !expected.has(row.id) || row.value !== 'done' ||
          !Number.isSafeInteger(row.updated) || row.updated <= 0 || row.updated > now ||
          indiaDate(new Date(row.updated)) !== date) continue;
      const id = expected.get(row.id);
      if (!done.has(id) || row.updated > done.get(id)) done.set(id, row.updated);
    }
    return done;
  }
  if (typeof module === 'object' && module.exports) module.exports = { indiaDate, forDate, readCompletions };
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);
  let date = '', done = new Map(), state = 'idle', read = null, request = 0, lastFetch = 0;
  function draw() {
    const today = indiaDate();
    if (today !== date) {
      date = today;
      done.clear();
      state = 'idle';
      lastFetch = 0;
      request++;
    }
    const active = forDate(date);
    const ready = state === 'ready';
    const issue = state === 'disconnected' || state === 'unavailable' || state === 'error';
    $('dotDailyRefresh').disabled = state === 'loading';
    $('dotDailyStatus').textContent = ready ? done.size + ' of ' + active.length + ' done' : issue ? '' : 'Checking…';
    $('dotDailyNotice').hidden = !issue;
    $('dotDailyMessage').textContent = state === 'disconnected' ? 'Sheets disconnected.' : 'Couldn’t sync Sheets.';
    const list = $('dotDailyItems');
    list.hidden = !ready;
    list.replaceChildren();
    if (!ready) return;
    for (const item of active) {
      const row = document.createElement('li');
      const label = document.createElement('span');
      const status = document.createElement('span');
      const verified = done.has(item.id);
      label.textContent = item.label;
      if (verified) row.dataset.done = 'true';
      status.textContent = verified ? 'Done' : 'Not verified';
      row.append(label, status);
      list.append(row);
    }
  }
  function connect(reader) {
    read = reader;
    request++;
    lastFetch = 0;
    state = 'idle';
    done.clear();
    draw();
  }
  async function refresh(force = false) {
    if (indiaDate() !== date) draw();
    if (!read || state === 'loading' || (!force && lastFetch && Date.now() - lastFetch < 120000)) return;
    const token = ++request;
    const day = date;
    const keepResults = state === 'ready';
    state = 'loading';
    // Avoid collapsing Today during a background refresh of the same date.
    if (keepResults) $('dotDailyRefresh').disabled = true;
    else draw();
    try {
      const rows = await read();
      if (token !== request || indiaDate() !== day) return;
      if (rows === null) { state = 'disconnected'; done.clear(); }
      else if (!Array.isArray(rows)) { state = 'unavailable'; done.clear(); }
      else { state = 'ready'; done = readCompletions(rows, day); }
    } catch {
      if (token !== request || indiaDate() !== day) return;
      state = 'error';
      done.clear();
    } finally {
      if (token === request) { lastFetch = Date.now(); draw(); }
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('dotDailyRefresh').addEventListener('click', () => refresh(true));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && location.hash === '#today') refresh();
    });
    window.addEventListener('online', () => {
      if (location.hash === '#today') refresh(true);
    });
    setInterval(() => {
      if (!document.hidden && location.hash === '#today') refresh();
    }, 120000);
    draw();
  });
  window.DotDaily = { connect, refresh };
})();
