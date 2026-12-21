// Nightly Check-in backend. Paste into Extensions > Apps Script in your Google Sheet.
// 1. Change TOKEN below to any long random string and keep it private.
// 2. Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone.
const TOKEN = 'CHANGE_ME_TO_A_LONG_RANDOM_STRING';

const DAY_COLS  = ['date','read','skin','journal','wake','bed','git','focus','lc','win','commits','score','kept','updated','focusmin','todos','exam','focustags','extra'];
const WEEK_COLS = ['week','flute','guitar','harm','redo','updated','priority','fix'];
const CONFIG_COLS = ['key','value','updated'];
const MEDICINE_COLS = ['key','checked','updated'];

function sheet_(name, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  // Always keep the header row in step with the code, so older sheets pick up new columns.
  sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.getRange(1, 1, sh.getMaxRows(), 1).setNumberFormat('@');           // keep dates as plain text
  const w = cols.indexOf('win');
  if (w >= 0) sh.getRange(1, w + 1, sh.getMaxRows(), 1).setNumberFormat('@'); // stop text starting with = from becoming a formula
  ['todos', 'focustags', 'priority', 'fix', 'extra'].forEach(function (name) {
    const t = cols.indexOf(name);
    if (t >= 0) sh.getRange(1, t + 1, sh.getMaxRows(), 1).setNumberFormat('@');
  });
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  if (!e || !e.parameter || e.parameter.token !== TOKEN) return out_({ ok: false, error: 'bad token' });
  if (e.parameter.action === 'stats') return out_({ ok: true, leetcode: leetcode_(e.parameter.lc, Number(e.parameter.since) || 0) });
  if (e.parameter.action === 'events') return out_({ ok: true, events: events_(Number(e.parameter.since) || 0, Number(e.parameter.until) || 0) });
  return out_({ ok: true, days: read_('days', DAY_COLS), weeks: read_('weeks', WEEK_COLS), config: readConfig_() });
}
function readConfig_() {
  const rows = read_('config', CONFIG_COLS);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].key === 'config') {
      try { const c = JSON.parse(rows[i].value); c.u = Number(rows[i].updated) || 0; return c; } catch (err) { return null; }
    }
  }
  return null;
}
function read_(name, cols) {
  const sh = sheet_(name, cols), n = sh.getLastRow();
  if (n < 2) return [];
  const tz = Session.getScriptTimeZone();
  return sh.getRange(2, 1, n - 1, cols.length).getValues().map(r => {
    const o = {};
    cols.forEach((c, i) => { let v = r[i]; if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd'); o[c] = v; });
    return o;
  });
}
function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  if (b.token !== TOKEN) return out_({ ok: false, error: 'bad token' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (b.action === 'internships') return out_({ ok: true, events: syncInternships_(b.events) });
    if (b.action === 'roadmap') return out_({ ok: true, roadmap: syncRoadmap_(b.entries) });
    if (b.action === 'medicine') {
      return out_({ ok: true, medicine: syncMedicine_(b.entries), routine: syncRoutine_(b.routine) });
    }
    (b.days || []).forEach(r => upsert_('days', DAY_COLS, r, 'date'));
    (b.weeks || []).forEach(r => upsert_('weeks', WEEK_COLS, r, 'week'));
    if (b.config) {
      const existing = readConfig_();
      const plan = Object.prototype.hasOwnProperty.call(b.config, 'plan') ? b.config.plan : existing && existing.plan;
      upsert_('config', CONFIG_COLS, { key: 'config', value: JSON.stringify({ tasks: b.config.tasks || [], targets: b.config.targets || [], labels: b.config.labels || [], pipe: b.config.pipe || [], exam: b.config.exam ? 1 : 0, plan, wish: b.config.wish || null, sched: b.config.sched || [] }), updated: b.config.u || Date.now() }, 'key');
    }
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
  return out_({ ok: true });
}
function syncInternships_(events) {
  const cols = ['id','company','action','day','next_check','reply_or_note','timestamp'];
  const actions = ['Contacted','Applied','Followed up','Reply received','Interview','Offer received','Accepted','Closed','Deferred'];
  const date = /^\d{4}-\d{2}-\d{2}$/;
  if (!Array.isArray(events) || events.some(e => !e || !/^[a-zA-Z0-9-]{1,80}$/.test(e.id) ||
      typeof e.company !== 'string' || !e.company || e.company.length > 150 ||
      !actions.includes(e.action) || !date.test(e.day) || (e.due !== '' && !date.test(e.due)) ||
      typeof e.note !== 'string' || e.note.length > 500 || !Number.isSafeInteger(e.time))) {
    throw new Error('Invalid internship update');
  }
  const sheet = sheet_('internship_updates', cols);
  const last = sheet.getLastRow();
  const rows = last > 1 ? sheet.getRange(2,1,last-1,cols.length).getDisplayValues() : [];
  const ids = new Set(rows.map(row => row[0]));
  const added = [];
  for (const e of events) {
    if (ids.has(e.id)) continue;
    ids.add(e.id);
    added.push([e.id,e.company,e.action,e.day,e.due,e.note,String(e.time)]);
  }
  if (added.length) {
    if (last + added.length > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(),last+added.length-sheet.getMaxRows());
    const range = sheet.getRange(last+1,1,added.length,cols.length);
    range.setNumberFormat('@');
    // Rich text stores even a reply beginning with "=" as literal text.
    range.setRichTextValues(added.map(row => row.map(value => SpreadsheetApp.newRichTextValue().setText(value).build())));
  }
  return rows.concat(added).map(([id,company,action,day,due,note,time]) => ({id,company,action,day,due,note,time:Number(time)}));
}
function syncRoadmap_(entries) {
  const sh = sheet_('roadmap', ['id', 'value', 'updated']);
  const count = sh.getLastRow() - 1;
  const rows = count ? sh.getRange(2, 1, count, 3).getValues() : [];
  const indexes = new Map(rows.map((row, i) => [row[0], i]));
  const idPattern = /^(?:(?:note|answer|date|confirmed)\.[a-z][a-z0-9_]{0,47}|tick\.[a-z][a-z0-9_]{0,47}\.\d{1,2}|lane\.(?:ms|gate|cat|af|research)|dsa:\d{1,4}(?::redo)?|cgpa:s[1-8]:(?:credits|actual|target)|prof:(?:dob|cgpa|package|conversion|goal|research-result|research-submitted)|(?:ms|def):[a-z]{2,14}(?::(?:status|funding|date|confirmed|tick\d{1,2}))?|(?:sgpa|credits)\.[1-8]|line\.(?:cgpa|package|dob))$/;
  let changed = false;
  (Array.isArray(entries) ? entries : []).forEach(entry => {
    if (!entry || typeof entry.id !== 'string' || !idPattern.test(entry.id) ||
        typeof entry.value !== 'string' || entry.value.length > 4000 ||
        !Number.isSafeInteger(entry.updated) || entry.updated <= 0) return;
    const i = indexes.get(entry.id);
    if (i !== undefined && Number(rows[i][2]) >= entry.updated) return;
    // JSON strings preserve empty resets, numeric text and literal formula-like notes.
    const row = [entry.id, JSON.stringify(entry.value), entry.updated];
    if (i === undefined) { indexes.set(entry.id, rows.length); rows.push(row); }
    else rows[i] = row;
    changed = true;
  });
  if (changed) sh.getRange(2, 1, rows.length, 3).setValues(rows);
  return rows.map(([id, value, updated]) => ({ id, value: JSON.parse(value), updated }));
}
function syncMedicine_(entries) {
  const sh = sheet_('medicine', MEDICINE_COLS);
  const size = sh.getLastRow() - 1;
  const rows = size ? sh.getRange(2, 1, size, MEDICINE_COLS.length).getValues() : [];
  const indexes = new Map(rows.map((row, index) => [row[0], index]));
  (Array.isArray(entries) ? entries : []).forEach(entry => {
    if (!entry || typeof entry.key !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}\/[a-zA-Z0-9_-]{1,48}$/.test(entry.key) ||
        typeof entry.checked !== 'boolean' || !Number.isSafeInteger(entry.updated) || entry.updated < 0) return;
    const index = indexes.get(entry.key);
    const row = [entry.key, entry.checked, entry.updated];
    if (index === undefined) {
      indexes.set(entry.key, rows.length);
      rows.push(row);
      sh.appendRow(row);
    } else if (entry.updated > Number(rows[index][2])) {
      rows[index] = row;
      sh.getRange(index + 2, 1, 1, MEDICINE_COLS.length).setValues([row]);
    }
  });
  return rows.map(([key, checked, updated]) => ({ key, checked, updated }));
}
function syncRoutine_(incoming) {
  const key = 'medicine-routine';
  const stored = read_('config', CONFIG_COLS).find(row => row.key === key);
  const updated = stored ? Number(stored.updated) || 0 : 0;
  if (incoming && Number.isSafeInteger(incoming.updated) && incoming.updated > updated &&
      Array.isArray(incoming.items) && incoming.items.length <= 100) {
    const value = JSON.stringify(incoming.items);
    if (value.length <= 45000) {
      upsert_('config', CONFIG_COLS, { key, value, updated: incoming.updated }, 'key');
      return { items: incoming.items, updated: incoming.updated };
    }
  }
  return stored ? { items: JSON.parse(stored.value), updated } : null;
}
function upsert_(name, cols, row, key) {
  const sh = sheet_(name, cols), n = sh.getLastRow();
  const keys = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : [];
  const idx = keys.indexOf(String(row[key]));
  const extra = cols.indexOf('extra');
  const previousExtra = idx >= 0 && extra >= 0 && row.extra === undefined
    ? sh.getRange(idx + 2, extra + 1).getValue() : '';
  const vals = cols.map(c => c === 'extra' && row[c] === undefined ? previousExtra : row[c] === undefined ? '' : row[c]);
  if (idx < 0) sh.appendRow(vals); else sh.getRange(idx + 2, 1, 1, cols.length).setValues([vals]);
}

// LeetCode stats, fetched here because browsers are blocked from leetcode.com.
// Needs the "connect to an external service" permission: re-authorize when you redeploy.
function leetcode_(user, since) {
  if (!user) return { error: 'Add your LeetCode username in Setup' };
  const query = 'query q($u:String!){matchedUser(username:$u){submitStats{acSubmissionNum{difficulty count}}} recentAcSubmissionList(username:$u,limit:20){title titleSlug timestamp}}';
  try {
    const res = UrlFetchApp.fetch('https://leetcode.com/graphql', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Referer: 'https://leetcode.com' },
      payload: JSON.stringify({ query: query, variables: { u: user } })
    });
    if (res.getResponseCode() !== 200) return { error: 'LeetCode answered ' + res.getResponseCode() };
    const d = (JSON.parse(res.getContentText()) || {}).data || {};
    if (!d.matchedUser) return { error: 'LeetCode user not found: ' + user };
    const n = {};
    d.matchedUser.submitStats.acSubmissionNum.forEach(function (x) { n[x.difficulty] = x.count; });
    const seen = {}, recent = [];
    (d.recentAcSubmissionList || []).forEach(function (s) {
      if (Number(s.timestamp) >= since) seen[s.titleSlug] = 1;
      recent.push({ title: s.title, slug: s.titleSlug, ts: Number(s.timestamp) });
    });
    return { total: n.All || 0, easy: n.Easy || 0, medium: n.Medium || 0, hard: n.Hard || 0, today: Object.keys(seen).length, recent: recent };
  } catch (err) { return { error: 'Could not reach LeetCode' }; }
}

// Today's events from your own Google Calendar (needs the Calendar permission when you redeploy).
function events_(since, until) {
  if (!since || !until) return { error: 'Missing time range' };
  try {
    const cal = CalendarApp.getDefaultCalendar();
    return cal.getEvents(new Date(since), new Date(until)).slice(0, 25).map(function (e) {
      return { title: e.getTitle(), start: e.getStartTime().getTime(), end: e.getEndTime().getTime(), allDay: e.isAllDayEvent(), loc: e.getLocation() };
    });
  } catch (err) { return { error: 'Allow Calendar access: redeploy Code.gs and approve the permission' }; }
}

// ---- Reminders by email (to your own Google account) ----
// Run installReminder once from the Apps Script editor (select it in the toolbar, press Run, approve).
// Check Project Settings > Time zone is Asia/Kolkata, or the hours below will be off.
const REMIND_HOURS = [21, 23];   // 9 PM nudge, 11 PM last call

function installReminder() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nightlyReminder') ScriptApp.deleteTrigger(t); });
  REMIND_HOURS.forEach(function (h) { ScriptApp.newTrigger('nightlyReminder').timeBased().everyDays(1).atHour(h).create(); });
}
function removeReminder() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nightlyReminder') ScriptApp.deleteTrigger(t); });
}
function testReminder() { nightlyReminder(true); }

function reminderStreak_(byDate, today) {
  const kept = key => Number(byDate[key] && byDate[key].kept) === 1;
  const first = Object.keys(byDate).filter(key => key <= today && /^\d{4}-\d{2}-\d{2}$/.test(key) && kept(key)).sort()[0];
  let current = 0, spent = false;
  if (first) {
    const date = new Date(first + 'T00:00:00Z');
    for (let key = first; key <= today; date.setUTCDate(date.getUTCDate() + 1), key = date.toISOString().slice(0, 10)) {
      if (date.getUTCDay() === 1) spent = false;
      if (kept(key)) current++;
      else if (key < today) {
        if (current && !spent) spent = true;
        else current = 0;
      }
    }
  }
  return { current, restAvailable: current > 0 && !spent };
}

function nightlyReminder(force) {
  const tz = Session.getScriptTimeZone(), now = new Date();
  const today = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  const rows = read_('days', DAY_COLS), byDate = {};
  rows.forEach(function (r) { byDate[String(r.date)] = r; });
  const row = byDate[today];
  const { current: streak, restAvailable } = reminderStreak_(byDate, today);
  if (!force && ((row && Number(row.kept) === 1) || restAvailable)) return;
  const score = row ? Number(row.score) || 0 : 0;
  const late = Number(Utilities.formatDate(now, tz, 'H')) >= 22;
  const subject = (late ? 'Last call: ' : 'Nightly check-in: ') + (streak ? 'protect your ' + streak + ' day streak' : 'day not kept yet');
  const body = 'You have ' + score + ' ticks logged today and the day is not kept yet.' + (streak ? '\nStreak at risk: ' + streak + ' days.' : '') + '\n\nOpen your tracker and tick what you did.';
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, body);
}
