(() => {
  'use strict';
  const items = Object.freeze([
    { id: 'internship-mail', label: 'Internship inbox', days: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'outreach-drafts', label: 'Outreach drafts', days: [1, 2, 3, 4, 5] },
    { id: 'creator-workflow', label: 'Creator check-in', days: [0, 3, 6] },
  ]);
  const zone = 'Asia/Kolkata';
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const time = new Intl.DateTimeFormat('en-IN', { timeZone: zone, hour: 'numeric', minute: '2-digit' });
  const headingDate = new Intl.DateTimeFormat('en-IN', { timeZone: zone, weekday: 'long', month: 'short', day: 'numeric' });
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
    $('dotDailyDate').dateTime = date;
    $('dotDailyDate').textContent = headingDate.format(new Date(date + 'T00:00:00+05:30')) + ' · IST';
    const live = {
      idle: 'Waiting to check the private log.',
      loading: 'Checking the private log…',
      disconnected: 'Connect Sheets to see checkmarks.',
      unavailable: 'Dot log unavailable on this connection.',
      error: 'Could not verify today. Try Refresh.',
      ready: done.size + ' of ' + active.length + ' verified today.',
    };
    $('dotDailyStatus').textContent = live[state];
    $('dotDailySetup').hidden = state !== 'disconnected';
    $('dotDailyRefresh').disabled = state === 'loading';
    $('dotDailyItems').replaceChildren(...active.map(item => {
      const row = document.createElement('li');
      const icon = document.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      const label = document.createElement('strong');
      const status = document.createElement('span');
      label.textContent = item.label;
      const updated = done.get(item.id);
      icon.textContent = updated ? '✓' : '○';
      if (updated) row.dataset.done = 'true';
      status.textContent = updated ? 'Verified at ' + time.format(new Date(updated)) + ' IST' : 'Not verified';
      row.append(icon, label, status);
      return row;
    }));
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
    state = 'loading';
    draw();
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
