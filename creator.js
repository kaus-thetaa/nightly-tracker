(() => {
  'use strict';

  const zone = 'Asia/Kolkata';
  const firstWeek = '2026-12-28';
  const firstReelWeek = '2027-01-04';
  const key = 'nightly_creator_v1'; // Deliberately outside the synced tracker data keys.
  const DAY = 86400000;
  const steps = [
    { id: 'topic', label: 'Pick the story', day: 2, detail: 'Choose one timely AI/ML story, your take, and a demo or project tie-in if it fits.' },
    { id: 'batch', label: 'Batch and queue', day: 5, detail: 'Record the long video, then cut 5 clips and make 5 quick originals for next week’s Reel queue.' },
    { id: 'youtube', label: 'Publish on YouTube', day: 6, detail: 'One long video with the full story.' },
    { id: 'linkedin', label: 'Post on LinkedIn', day: 6, detail: 'One post about your take and why it matters.' },
    { id: 'x', label: 'Post on X', day: 6, detail: 'One sharp observation or result.' },
  ];
  const reelDays = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5];
  const phases = ['', 'Idea', 'Recorded', 'Edited', 'Queued', 'Live'];
  const eligible = date => date >= firstWeek;
  function dateFromIso(iso) { return new Date(iso + 'T00:00:00Z'); }
  function shift(iso, days) { return new Date(+dateFromIso(iso) + days * DAY).toISOString().slice(0, 10); }
  function weekStart(iso) { return shift(iso, -((dateFromIso(iso).getUTCDay() + 6) % 7)); }
  const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
  const clockFmt = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
  function indiaNow(now = new Date()) {
    const p = Object.fromEntries(clockFmt.formatToParts(now).map(({type, value}) => [type, value]));
    return { date: [p.year, p.month, p.day].join('-'), hour: Number(p.hour) };
  }
  function isDone(state, id) { return state?.steps?.[id] === true; }
  function phase(state, i) { const value = state?.reels?.[i]?.phase; return phases.includes(value) ? value : ''; }
  function nextReminder(state, nextState, week, now) {
    const checkpoints = steps.filter(s => !isDone(state, s.id)).map(s => ({ date: shift(week, s.day), label: s.label, hour: 19 }));
    const reels = (week >= firstReelWeek ? reelDays : []).flatMap((day, i) => phase(state, i) === 'Live' ? [] : [{ date: shift(week, day), label: 'Reel ' + (i + 1), hour: null }]);
    const start = [...checkpoints, ...reels].filter(x => x.date === now.date);
    if (start.length) {
      const reelCount = start.filter(x => x.hour === null).length;
      const labels = start.filter(x => x.hour !== null).map(x => x.label);
      return [labels.length ? ((now.hour >= 19 ? 'Due now: ' : 'At 7 p.m. IST: ') + labels.join(' · ')) : '', reelCount ? reelCount + (reelCount === 1 ? ' Reel' : ' Reels') + ' to post today' : ''].filter(Boolean).join('. ') + '.';
    }
    const overdue = [...checkpoints, ...reels].filter(x => x.date < now.date).length;
    const upcoming = [...checkpoints, ...reels].filter(x => x.date > now.date).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (overdue) return overdue + (overdue === 1 ? ' incomplete item' : ' incomplete items') + ' from earlier this week.' + (upcoming ? ' Next: ' + upcoming.label + ' · ' + dayFmt.format(dateFromIso(upcoming.date)) + '.' : '');
    if (upcoming) return 'Next: ' + upcoming.label + ' · ' + dayFmt.format(dateFromIso(upcoming.date)) + (upcoming.hour !== null ? ' · 7 p.m. IST' : '') + '.';
    const nextWeek = shift(week, 7);
    const next = reelDays.findIndex((_, i) => phase(nextState, i) !== 'Live');
    return next !== -1 ? 'All caught up. Next: Reel ' + (next + 1) + ' · ' + dayFmt.format(dateFromIso(shift(nextWeek, reelDays[next]))) + '.' : 'All caught up this week.';
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { firstWeek, reelDays, weekStart, indiaNow, nextReminder };
  }
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);
  const view = $('creatorWeek');
  if (!view) return;
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || '{}');
      return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  }
  let store = load();
  let selected = null;
  const stages = $('creatorSteps');
  const reelList = $('creatorReels');
  const live = $('creatorSaved');
  const entry = (wk = selected) => store[wk] && typeof store[wk] === 'object' && !Array.isArray(store[wk]) ? store[wk] : {};
  function save(transform) {
    store = { ...store, [selected]: transform(entry()) };
    try {
      localStorage.setItem(key, JSON.stringify(store));
      live.textContent = 'Saved on this device';
    } catch { live.textContent = 'Not saved: this browser blocked local storage.'; }
    updateSummaries();
  }
  function currentWeek(now = indiaNow()) { const week = weekStart(now.date); return eligible(week) ? week : firstWeek; }
  function updateSummaries(now = indiaNow()) {
    const wk = currentWeek(now);
    const reminder = nextReminder(entry(wk), entry(shift(wk, 7)), wk, now);
    $('creatorTodayText').textContent = reminder;
    $('creatorDue').textContent = selected === wk ? reminder : 'Viewing another week. Today’s reminders are on the current week.';
    const completed = reelDays.filter((_, i) => phase(entry(), i) === 'Live').length;
    const ready = reelDays.filter((_, i) => ['Queued', 'Live'].includes(phase(entry(), i))).length;
    $('creatorCount').textContent = completed + '/10 live · ' + ready + '/10 queued or live';
    $('creatorToday').hidden = false;
  }
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function render() {
    const wk = selected ??= currentWeek();
    const state = entry();
    $('creatorWeekLabel').textContent = dayFmt.format(dateFromIso(wk)) + ' – ' + dayFmt.format(dateFromIso(shift(wk, 6)));
    $('creatorPrev').disabled = !eligible(shift(wk, -7));
    $('creatorTopic').value = typeof state.topic === 'string' ? state.topic : '';
    stages.replaceChildren(...steps.map(step => {
      const label = el('label', '', 'creator-check');
      const check = el('input');
      check.type = 'checkbox';
      check.checked = isDone(state, step.id);
      check.addEventListener('change', () => save(s => ({ ...s, steps: { ...s.steps, [step.id]: check.checked } })));
      const content = el('span');
      content.append(el('strong', step.label), el('small', dayFmt.format(dateFromIso(shift(wk, step.day))) + ' · 7 p.m. IST · ' + step.detail));
      label.append(check, content);
      return label;
    }));
    $('creatorReelQueue').hidden = wk < firstReelWeek;
    $('creatorFirstReels').hidden = wk >= firstReelWeek;
    reelList.replaceChildren(...(wk >= firstReelWeek ? reelDays : []).map((day, i) => {
      const row = el('li', '', 'creator-reel');
      const name = 'Reel ' + (i + 1);
      const tag = el('strong', name + ' · ' + dayFmt.format(dateFromIso(shift(wk, day))));
      const title = el('input');
      title.type = 'text';
      title.maxLength = 140;
      title.placeholder = i < 5 ? 'Clip from long video' : 'Quick original';
      title.setAttribute('aria-label', name + ' title');
      title.value = typeof state.reels?.[i]?.title === 'string' ? state.reels[i].title : '';
      const select = el('select');
      select.setAttribute('aria-label', name + ' status');
      for (const p of phases) { const option = el('option', p || 'Not started'); option.value = p; select.append(option); }
      select.value = phase(state, i);
      const saveReel = () => save(s => ({ ...s, reels: { ...s.reels, [i]: { title: title.value, phase: select.value } } }));
      title.addEventListener('input', saveReel);
      select.addEventListener('change', saveReel);
      row.append(tag, title, select);
      return row;
    }));
    updateSummaries();
  }
  $('creatorTopic').addEventListener('input', event => save(s => ({ ...s, topic: event.target.value })));
  function moveWeek(days) {
    const target = shift(selected, days);
    if (eligible(target)) { selected = target; render(); }
  }
  $('creatorPrev').addEventListener('click', () => moveWeek(-7));
  $('creatorNext').addEventListener('click', () => moveWeek(7));
  $('creatorOpenFirstReels').addEventListener('click', () => { selected = firstReelWeek; render(); $('creatorWeekLabel').focus(); });
  $('creatorCurrent').addEventListener('click', () => { selected = currentWeek(); render(); });
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) { store = load(); render(); } });
  let lastWeek = currentWeek();
  setInterval(() => {
    const latest = currentWeek();
    if (latest !== lastWeek && selected === lastWeek && !view.contains(document.activeElement)) { selected = latest; render(); }
    else updateSummaries();
    lastWeek = latest;
  }, 60000);
  render();
})();
