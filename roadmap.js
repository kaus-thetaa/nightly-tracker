// Month-only boundaries expand to the first / last day of that month.
const Roadmap = (() => {
  const {
    ROADMAP,
    DSA_SPRINT,
    MS_PROGRAMMES,
    DEFENCE_ENTRIES,
    RESEARCH,
    CGPA_PRESETS,
    iso,
    lastDay,
    begin,
    finish,
  } = RoadmapData;
  const { nodes, lanes } = ROADMAP;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const sides = Object.keys(lanes).filter((l) => l !== 'job');
  const DAY = 86400000;
  function bands() {
    const c = ROADMAP.calendar,
      result = [];
    let sem = c.firstSemester;
    for (let month = c.first; month < c.after;) {
      const m = +month.slice(5);
      const term = [c.even, c.odd].some(([a, b]) => m >= a && m <= b);
      const label = term ? 'Sem ' + sem : 'Vacation';
      const last = result.at(-1);
      if (last && last.term === term) last.end = lastDay(month);
      else {
        result.push({ label, term, start: begin(month), end: lastDay(month), free: !term && m === 6 });
        if (term) sem++;
      }
      month = iso(new Date(Date.parse(lastDay(month)) + DAY)).slice(0, 7);
    }
    return [...result, { label: 'After', start: begin(c.after), end: '9999-12-31' }];
  }
  const calendar = bands();
  let saved = {},
    preview = null,
    filter = 'all',
    sheetId = '',
    opened = false;
  let timer,
    busy = false,
    rerun = false;
  const ackKey = 'nightly-roadmap-ack'; // Transport metadata stays outside JSON backups.
  let storeReady = false,
    sprintFilter = 'All';
  const legacyKey = (id) => {
    const parts = id.split(':');
    if (parts[0] === 'cgpa' && parts[2] !== 'target')
      return (parts[2] === 'actual' ? 'sgpa.' : 'credits.') + parts[1].slice(1);
    if (parts[0] === 'prof' && ['dob', 'package', 'cgpa'].includes(parts[1])) return 'line.' + parts[1];
    return id;
  };
  function get(id, fallback = '') {
    if (preview && Object.hasOwn(preview, id)) return preview[id] || fallback;
    const legacy = legacyKey(id);
    let row = saved[id];
    if (legacy !== id && (!row || saved[legacy]?.updated > row.updated)) row = saved[legacy];
    return row?.value || fallback;
  }
  function ensureStore() {
    if (storeReady) return;
    const local = lsRead('nt_roadmap', {});
    saved = validState(local) ? local : {};
    storeReady = true;
    window.addEventListener('online', sync);
    window.addEventListener('storage', (e) => {
      if (e.key !== 'nt_roadmap') return;
      const state = lsRead(e.key, {});
      if (validState(state)) {
        saved = state;
        refresh();
      }
    });
  }
  function refresh() {
    renderPlan();
    if (opened) render();
  }
  const on = (lane) => get('lane.' + lane, 'on') !== 'off';
  // Retired IDs can still arrive in an older backup or from another device.
  const retired = { d_pick: 1, d_med: 1, d_ms_go: 1, o_iaf: 1 };
  const validDate = (v) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && iso(new Date(v)) === v;
  function validValue(id, v) {
    if (typeof id !== 'string' || typeof v !== 'string' || v.length > 4000) return false;
    if (id.includes(':')) {
      const [prefix, key, field, ...extra] = id.split(':');
      if (extra.length) return false;
      if (prefix === 'dsa')
        return (
          DSA_SPRINT.some((item) => String(item.lc) === key) &&
          (field === 'redo' ? ['', 'yes'].includes(v) : field === undefined && (!v || validDate(v)))
        );
      if (prefix === 'cgpa')
        return (
          /^s[1-8]$/.test(key) &&
          ['actual', 'credits', 'target'].includes(field) &&
          (field !== 'target' || Number(key.slice(1)) >= 4) &&
          (!v || (Number.isFinite(+v) && (field === 'credits' ? +v > 0 && +v <= 1000 : +v >= 0 && +v <= 10)))
        );
      if (prefix === 'prof' && field === undefined) {
        if (['dob', 'research-result'].includes(key)) return !v || validDate(v);
        if (key === 'research-submitted') return ['', 'yes'].includes(v);
        if (['goal', 'cgpa'].includes(key)) return !v || (Number.isFinite(+v) && +v >= 0 && +v <= 10);
        if (key === 'package') return v.length <= 100;
        if (key === 'conversion') return v.length <= 100;
      }
      const collection = prefix === 'ms' ? MS_PROGRAMMES : prefix === 'def' ? DEFENCE_ENTRIES : [];
      const item = collection.find((entry) => entry.id === key);
      if (!item) return false;
      if (field === 'date') return !v || validDate(v);
      if (field === 'confirmed') return ['', 'yes'].includes(v);
      if (field === 'funding') return prefix === 'ms';
      if (field?.startsWith('tick'))
        return (
          /^tick\d+$/.test(field) && Number(field.slice(4)) < item.checklist.length && ['', 'yes'].includes(v)
        );
      return field === undefined && ['', ...entryStatuses(prefix)].includes(v);
    }
    const [kind, key, idx, ...extra] = id.split('.');
    if (extra.length || (kind !== 'tick' && idx !== undefined)) return false;
    if (Object.hasOwn(retired, key)) {
      if (kind === 'note') return true;
      if (kind === 'date') return !v || validDate(v);
      if (kind === 'confirmed') return ['', 'yes'].includes(v);
      if (kind === 'answer') return ['', 'yes', 'no'].includes(v);
      if (kind === 'tick') return idx === '0' && ['', 'yes'].includes(v);
    }
    if (key === 'd_final' && kind === 'answer' && v === 'iaf') return true;
    if (key === 'd_cgpa6' && kind === 'answer') return ['', 'yes', 'no'].includes(v);
    const n = Object.hasOwn(byId, key) && byId[key];
    switch (kind) {
      case 'note':
        return !!n;
      case 'tick':
        return !!n && /^\d+$/.test(idx) && +idx < n.checklist.length && ['', 'yes'].includes(v);
      case 'answer':
        return n?.type === 'decision' && (v === '' || Object.hasOwn(n.next, v));
      case 'date':
        return !!n && (!v || validDate(v));
      case 'confirmed':
        return !!n && ['', 'yes'].includes(v);
      case 'lane':
        return sides.includes(key) && ['on', 'off', ''].includes(v);
      case 'sgpa':
      case 'credits':
        return (
          /^[1-8]$/.test(key) &&
          (!v || (Number.isFinite(+v) && (kind === 'sgpa' ? +v >= 0 && +v <= 10 : +v > 0 && +v <= 1000)))
        );
      case 'line':
        return key === 'dob'
          ? !v || validDate(v)
          : key === 'package'
            ? v.length <= 100
            : key === 'cgpa' && (!v || (Number.isFinite(+v) && +v >= 0 && +v <= 10));
      default:
        return false;
    }
  }
  const validRow = (id, r) =>
    r && validValue(id, r.value) && Number.isSafeInteger(r.updated) && r.updated > 0;
  const validState = (obj) =>
    obj &&
    typeof obj === 'object' &&
    !Array.isArray(obj) &&
    Object.entries(obj).every(([id, r]) => validRow(id, r));
  function store(id, value) {
    if (!validValue(id, value)) return false;
    if (preview) preview[id] = value;
    else {
      const next = {
        ...saved,
        [id]: {
          value,
          updated: Math.max(
            Date.now(),
            1 + Math.max(saved[id]?.updated || 0, saved[legacyKey(id)]?.updated || 0),
          ),
        },
      };
      if (!lsWrite('nt_roadmap', next)) {
        syncStatus('Could not save on this device');
        return false;
      }
      saved = next;
      syncStatus('Saved on this device');
      clearTimeout(timer);
      timer = setTimeout(sync, 550);
    }
    return true;
  }
  function syncStatus(message) {
    if ($('rmStatus')) $('rmStatus').textContent = message;
  }
  async function sync() {
    if (!storeReady || !configured() || !navigator.onLine) return;
    if (busy) {
      rerun = true;
      return;
    }
    busy = true;
    const connection = cfg;
    const ack = lsRead(ackKey, {});
    // A different endpoint (or a restored backup) needs its own acknowledgement.
    const stamps = ack.url === cfg.url ? ack.stamps || {} : {};
    const entries = Object.entries(saved)
      .filter(([id, r]) => r.updated !== stamps[id])
      .map(([id, r]) => ({ id, ...r }));
    try {
      const response = await fetch(connection.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'roadmap', token: connection.token, entries }),
        signal: AbortSignal.timeout(30000),
      });
      const data = await response.json();
      if (cfg !== connection) {
        rerun = true;
        return;
      }
      if (!response.ok || !data.ok) throw Error('Sync failed');
      if (!Array.isArray(data.roadmap)) {
        syncStatus('Redeploy Code.gs to sync the roadmap');
        return;
      }
      const merged = { ...saved },
        seen = {};
      let changed = false;
      for (const row of data.roadmap) {
        if (!validRow(row.id, row)) continue;
        if (!merged[row.id] || row.updated > merged[row.id].updated) {
          merged[row.id] = { value: row.value, updated: row.updated };
          changed = true;
        }
        seen[row.id] = row.updated;
      }
      if (changed && !lsWrite('nt_roadmap', merged)) throw Error('Storage unavailable');
      saved = merged;
      lsWrite(ackKey, { url: connection.url, stamps: seen });
      syncStatus(
        Object.entries(saved).every(([id, r]) => seen[id] === r.updated)
          ? 'Synced with Google Sheets'
          : entries.some((row) => row.id.includes(':') && !Object.hasOwn(seen, row.id))
            ? 'New fields saved locally · redeploy Code.gs to sync'
            : 'Local changes pending',
      );
      if (changed && !preview) refresh();
    } catch {
      syncStatus('Saved here · Sync will retry');
    } finally {
      busy = false;
      if (rerun) {
        rerun = false;
        sync();
      }
    }
  }
  function grades(count = 8, read = get) {
    const rows = Array.from({ length: count }, (_, i) => {
      const key = 'cgpa:s' + (i + 1) + ':';
      return {
        actual: read(key + 'actual'),
        credits: +read(key + 'credits'),
        target: i >= 3 ? read(key + 'target', String(CGPA_PRESETS.Push[i - 3])) : '',
      };
    });
    const known = rows.filter((r) => r.credits);
    const typical = known.length ? known.reduce((sum, r) => sum + r.credits, 0) / known.length : 1;
    let points = 0,
      taken = 0,
      left = 0,
      projection = 0,
      weight = 0,
      unknown = false,
      actualThrough = 0;
    const steps = rows.map(({ actual, target, credits }, i) => {
      const w = credits || typical,
        value = actual || target;
      weight += w;
      if (actual === '') left += w;
      else {
        points += +actual * w;
        taken += w;
        if (actualThrough === i) actualThrough++;
      }
      if (value === '') unknown = true;
      else projection += +value * w;
      return unknown ? null : projection / weight;
    });
    return {
      current: taken ? points / taken : null,
      predicted: steps.at(-1),
      steps,
      actualThrough,
      left,
      highest: (points + left * 10) / weight,
      neededFor: (goal) => (left ? Math.max(0, (goal * weight - points) / left) : null),
    };
  }
  function answer(n) {
    const manual = get('answer.' + n.id);
    if (manual || !n.semesters) return manual;
    const g = grades(n.semesters);
    return g.predicted === null ? '' : g.predicted >= +get('prof:cgpa', '8') ? 'yes' : 'no';
  }
  function evaluate() {
    const live = new Set(),
      edges = new Map(),
      success = new Set();
    const edge = (a, b, state) =>
      edges.set(a + '>' + b, state === 'solid' || edges.get(a + '>' + b) === 'solid' ? 'solid' : state);
    function walk(id, confirmedOffer = false) {
      if (id === 'closed') return '';
      if (id === 'd_final') {
        live.add(id);
        return '';
      }
      const n = byId[id];
      live.add(id);
      if (n.via) {
        live.add(n.via);
        edge(id, n.via, 'solid');
        edge(n.via, n.next, 'solid');
      }
      const decision = n.type === 'decision',
        choice = decision && answer(n);
      const choices = decision ? Object.entries(n.next) : [['', n.next]];
      const results = [];
      for (const [key, to] of choices) {
        if (decision && choice && key !== choice) continue;
        if (to !== 'closed') edge(id, to, decision && !choice ? 'possible' : 'solid');
        const result = walk(to, decision && choice === 'yes');
        const succeeded = n.success && (decision ? choice === 'yes' : n.id !== 'j_locked' || confirmedOffer);
        results.push(succeeded ? n.success : result);
      }
      return results.every((r) => r === results[0]) ? results[0] : '';
    }
    for (const root of ['start', ...ROADMAP.roots, ...ROADMAP.forks.map((f) => f.to)]) {
      const result = walk(root);
      if (result) success.add(result);
    }
    for (const f of ROADMAP.forks) if (live.has(f.from) && live.has(f.to)) edge(f.from, f.to, 'solid');
    // The final review is available even if every line has closed.
    live.add('d_final');
    const choices = success.size ? [...success] : ['regroup'];
    const selected = answer(byId.d_final);
    const selection = choices.includes(selected === 'iaf' ? 'defence' : selected)
      ? selected === 'iaf'
        ? 'defence'
        : selected
      : '';
    for (const k of choices)
      if (!selection || k === selection) {
        live.add('o_' + k);
        edge('d_final', 'o_' + k, selection ? 'solid' : 'possible');
      }
    return { live, edges, choices, selection };
  }
  function windowOf(n, graph) {
    if (n.id === 'research_result' && get('prof:research-result')) {
      const date = get('prof:research-result');
      return { start: date, end: date, deadline: date };
    }
    const override = get('date.' + n.id);
    if (override) return { start: override, end: override, deadline: override };
    if (n.id === 'j_locked') {
      const source = ['d_ppo', 'd_placed', 'd_late'].find(
        (id) => graph.live.has(id) && answer(byId[id]) === 'yes',
      );
      if (source) return windowOf(byId[source], graph);
    }
    return n;
  }
  function clashes(n, w) {
    if (n.type !== 'exam') return [];
    return calendar
      .filter((b) => b.term && w.start <= b.end && w.end >= b.start)
      .flatMap((b) => [
        'During ' + b.label,
        ...(Date.parse(w.end) >= Date.parse(b.end) - (ROADMAP.calendar.examWeeks * 7 - 1) * DAY
          ? ['Clashes with end-sems']
          : []),
      ]);
  }
  const dateFormats = new Map();
  function format(s, options) {
    const key = Object.keys(options).join('.');
    if (!dateFormats.has(key))
      dateFormats.set(key, new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }));
    return dateFormats.get(key).format(new Date(s));
  }
  const month = (s) => format(s, { month: 'short' });
  function span(w) {
    if (w.start === w.end) return format(w.start, { day: 'numeric', month: 'short', year: 'numeric' });
    const a = w.start.slice(0, 7),
      b = w.end.slice(0, 7);
    return (
      (a === b ? '' : month(w.start) + (a.slice(0, 4) !== b.slice(0, 4) ? ' ' + a.slice(0, 4) : '') + '–') +
      month(w.end) +
      ' ' +
      b.slice(0, 4)
    );
  }
  const icon = (l) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + lanes[l].icon + '"/></svg>';
  const laneName = (l) => icon(l) + lanes[l].name;
  const button = (label, attrs, cls = 'ghost') =>
    '<button type="button" class="' + cls + '" ' + attrs + '>' + label + '</button>';
  const tag = (t, cls = '') => '<span class="rm-tag ' + cls + '">' + esc(t) + '</span>';
  const statusOf = (n) => (get('confirmed.' + n.id) ? 'confirmed' : n.dateStatus);
  const checklistDone = (n) => n.checklist.every((_, i) => get('tick.' + n.id + '.' + i) === 'yes');
  function nodeState(n, w, g) {
    if (!g.live.has(n.id)) return 'closed';
    if ((n.type === 'decision' && (n.id === 'd_final' ? g.selection : answer(n))) || checklistDone(n))
      return 'done';
    if (w.start <= todayStr() && w.end >= todayStr()) return 'current';
    return w.end < todayStr() ? 'done' : 'upcoming';
  }
  function controls(n, g) {
    if (n.type !== 'decision') return '';
    const opts = n.id === 'd_final' ? g.choices : ['yes', 'no'];
    const selected = n.id === 'd_final' ? g.selection : answer(n);
    return (
      '<div class="rm-answers">' +
      opts
        .map((v) =>
          button(
            n.id === 'd_final'
              ? esc(byId['o_' + v].title)
              : v === 'yes'
                ? '<span aria-hidden="true">✓</span> Yes'
                : '<span aria-hidden="true">×</span> No',
            'data-answer="' +
              n.id +
              '" data-value="' +
              v +
              '" aria-label="' +
              esc(n.title + ' — ' + v) +
              '" aria-pressed="' +
              (selected === v) +
              '"',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function badges(n, w, g) {
    const pending = n.type === 'decision' && !(n.id === 'd_final' ? g.selection : answer(n));
    return [
      ...(n.entry && todayStr() < DEFENCE_ENTRIES.find((entry) => entry.id === n.entry)?.first
        ? [tag('Not open to you yet')]
        : []),
      ...(n.dateStatus === 'projected' || statusOf(n) === 'confirmed' ? [tag(statusOf(n))] : []),
      ...(n.id === 'd_cgpa6' && grades(6).predicted !== null
        ? [
            tag(
              grades(6).predicted < +get('prof:cgpa', '8')
                ? 'Check the placement eligibility cutoff'
                : 'CGPA meets your line',
            ),
          ]
        : []),
      ...clashes(n, w).map((t) => tag(t, 'amber')),
      ...(['research_project', 'research_writeup'].includes(n.id)
        ? [tag('Overlaps the Jun–Jul internship', 'amber')]
        : []),
      ...(g.live.has(n.id) && pending && w.deadline < todayStr() ? [tag('Decide', 'amber')] : []),
    ].join('');
  }
  function input(id, label, attrs = '', fallback = id === 'prof:cgpa' ? '8' : '') {
    return (
      '<label>' +
      label +
      '<input data-field="' +
      id +
      '" value="' +
      esc(get(id, String(fallback))) +
      '" ' +
      attrs +
      '></label>'
    );
  }
  function toggles() {
    return (
      '<div class="rm-switches">' +
      sides
        .map((l) =>
          button(
            laneName(l) + ' · ' + (on(l) ? 'Hide route' : 'Show route'),
            'style="--lane:' + lanes[l].color + '" data-lane="' + l + '" aria-pressed="' + !on(l) + '"',
            'chip',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function entryStatuses(prefix) {
    return prefix === 'ms'
      ? ['Shortlisted', 'Preparing', 'Applied', 'Admit', 'Reject']
      : ['Tracking', 'Preparing', 'Applied', 'Board call', 'Recommended', 'Selected', 'Closed'];
  }

  function projectedAttempts(entry, dob, today) {
    if (!dob || !entry.ages.length) return [];
    const first = today > entry.first ? today : entry.first,
      year = +first.slice(0, 4);
    return entry.ages.map(([track, min, max]) => {
      const dates = [];
      for (let y = year; y <= Math.max(year, +dob.slice(0, 4) + max); y++)
        for (const [notice, course, offset] of entry.cycles) {
          const date = `${y}-${String(notice).padStart(2, '0')}-01`;
          const start = `${y + offset}-${String(course).padStart(2, '0')}-01`;
          const age = +start.slice(0, 4) - +dob.slice(0, 4) - (start.slice(5) < dob.slice(5) ? 1 : 0);
          if (date >= first && age >= min && age < max) dates.push(date);
        }
      return { track, dates: dates.sort() };
    });
  }

  function checkField(id, text, selected = get(id) === 'yes') {
    return `<label class="rm-check"><input type="checkbox" data-field="${id}" ${selected ? 'checked' : ''}>${esc(text)}</label>`;
  }

  function entryPanels(prefix) {
    const collection = prefix === 'ms' ? MS_PROGRAMMES : DEFENCE_ENTRIES,
      today = todayStr();
    return collection
      .map((item) => {
        const key = prefix + ':' + item.id;
        const date = get(key + ':date', item.date || item.first);
        const status = get(key, entryStatuses(prefix)[0]);
        const attempts = projectedAttempts({ ...item, ages: item.ages || [] }, get('prof:dob'), today);
        return `<details class="rm-entry" data-entry="${key}"><summary>${esc(item.name)} <small>${esc(status)}</small></summary>
        <div class="rm-fields"><p>${esc(item.detail)}</p>
        <p>${get(key + ':date') ? span({ start: date, end: date }) : esc(item.window || 'First projected opening · ' + span({ start: date, end: date }))}
          · ${get(key + ':confirmed') ? 'confirmed' : 'projected'}</p>
        ${prefix === 'def' && today < item.first ? '<p>Not open to you yet</p>' : ''}
        ${prefix === 'def' ? '<p>Attempts left · projected, check the notice</p>' : ''}
        ${attempts.map(({ track, dates }) => `<p>${esc(track)} · ${dates.length ? dates.map((d) => format(d, { month: 'short', year: 'numeric' })).join(', ') : 'No projected dates in the age window'}</p>`).join('')}
        ${prefix === 'def' && !item.ages.length ? '<p>Use the birth-date window in that year’s notice.</p>' : ''}
        ${prefix === 'def' && item.ages.length && !get('prof:dob') ? '<p>Enter an optional birth date in My lines to estimate age-based attempts.</p>' : ''}
        <label>Status<select data-field="${key}">${entryStatuses(prefix)
          .map((option) => `<option ${option === status ? 'selected' : ''}>${option}</option>`)
          .join('')}</select></label>
        ${input(key + ':date', 'Date override', 'type="date"')}
        ${checkField(key + ':confirmed', 'Confirmed date', get(key + ':confirmed') === 'yes')}
        ${prefix === 'ms' ? input(key + ':funding', 'Tuition and funding', 'maxlength="4000"') : ''}
        <fieldset><legend>Checklist</legend>${item.checklist.map((text, i) => checkField(key + ':tick' + i, text)).join('')}</fieldset>
        <a href="${item.link}" target="_blank" rel="noopener">Official programme or recruitment page</a></div></details>`;
      })
      .join('');
  }

  function sprint(today, read = get) {
    const first = DSA_SPRINT[0].date,
      last = DSA_SPRINT.at(-1).date;
    const solved = DSA_SPRINT.filter((item) => read('dsa:' + item.lc));
    const planned = DSA_SPRINT.filter((item) => item.date <= today).length;
    const phase = today < first ? 'preview' : today > last ? 'summary' : 'active';
    const items = DSA_SPRINT.filter((item) =>
      phase === 'preview'
        ? item.day === 1
        : phase === 'summary'
          ? !read('dsa:' + item.lc)
          : item.date === today || (item.date < today && !read('dsa:' + item.lc)),
    );
    return { phase, items, solved: solved.length, planned, progress: solved.length - planned };
  }

  function sprintRow(item, today) {
    const id = 'dsa:' + item.lc;
    return `<li class="dsa-row"><label class="rm-check"><input data-plan-field="${id}" type="checkbox"
      ${get(id) ? 'checked' : ''} aria-label="Mark ${esc(item.title)} solved"></label>
      <div><a href="https://leetcode.com/problemset/?search=${item.lc}" target="_blank" rel="noopener">LC ${item.lc} · ${esc(item.title)}</a>
      <div class="rm-tags">${tag(item.topic)}${tag(item.level)}${item.stretch ? tag('Stretch, skip if behind', 'amber') : ''}
      ${item.date < today && !get(id) ? tag('Carried over') : ''}</div></div>
      <button type="button" class="ghost" data-redo="${id}:redo" aria-pressed="${!!get(id + ':redo')}" aria-label="Redo ${esc(item.title)}">Redo</button></li>`;
  }

  function availableNode(n) {
    return (
      n.id !== 'research_result' ||
      (get('prof:research-submitted') === 'yes' && !!get('prof:research-result'))
    );
  }

  function todaySteps(today) {
    const live = evaluate().live;
    return nodes
      .filter((n) => availableNode(n) && live.has(n.id))
      .flatMap((n) => {
        const w = windowOf(n, { live });
        if (today < w.start || today > w.end) return [];
        return n.checklist.map((text, i) => ({ id: 'tick.' + n.id + '.' + i, text, title: n.title }));
      })
      .sort((a, b) => Number(!!get(a.id)) - Number(!!get(b.id)))
      .slice(0, 3);
  }

  function renderPlan() {
    if (!storeReady || !$('todayPlanBody')) return;
    if (preview) return;
    const today = todayStr(),
      info = sprint(today);
    const heading = `<h3>DSA sprint</h3><p>${info.solved} of 100 · Planned by today ${info.planned} ·
      ${info.progress === 0 ? 'On plan' : Math.abs(info.progress) + ' ' + (info.progress > 0 ? 'ahead' : 'behind')}</p><p>Core 95, plus 5 stretch</p>`;
    const solvedToday = DSA_SPRINT.filter((item) => get('dsa:' + item.lc) === today).length;
    const dayLabel =
      info.phase === 'preview'
        ? 'Starts ' + format(DSA_SPRINT[0].date, { day: 'numeric', month: 'short' }) + ' · Day 1 preview'
        : info.phase === 'summary'
          ? `Sprint summary · ${info.items.length} remaining`
          : `Day ${info.items.find((item) => item.date === today)?.day ?? ''}`;
    const steps = todaySteps(today);
    setHTML(
      'todayPlanBody',
      `<div id="todayRoadmapSteps"><h3>Roadmap steps</h3>${
        steps.length
          ? steps
              .map(
                (
                  step,
                ) => `<label class="rm-check"><input type="checkbox" data-plan-field="${step.id}" ${get(step.id) ? 'checked' : ''}>
      <span>${esc(step.text)}<small>${esc(step.title)}</small></span></label>`,
              )
              .join('')
          : '<p>No dated steps today.</p>'
      }</div>
      ${heading}<p>${dayLabel}${solvedToday ? ' · Solved today: ' + solvedToday : ''}</p>
      <ul class="dsa-list">${info.items.map((item) => sprintRow(item, today)).join('')}</ul>`,
    );
    if (curTab() !== 'learning') return;
    const filters = ['All', 'Remaining', 'Redo', 'Stretch'];
    const items = DSA_SPRINT.filter(
      (item) =>
        sprintFilter === 'All' ||
        (sprintFilter === 'Remaining'
          ? !get('dsa:' + item.lc)
          : sprintFilter === 'Stretch'
            ? item.stretch
            : get('dsa:' + item.lc + ':redo')),
    );
    const openDays = new Set(
      [...$('learningSprint').querySelectorAll('[data-sprint-day][open]')].map((el) => el.dataset.sprintDay),
    );
    setHTML(
      'learningSprint',
      `${heading}<div class="rm-switches">${filters
        .map((label) =>
          button(label, `data-sprint-filter="${label}" aria-pressed="${sprintFilter === label}"`, 'chip'),
        )
        .join('')}</div>
      ${
        [...new Set(items.map((item) => item.day))]
          .map((day) => {
            const list = items.filter((item) => item.day === day);
            return `<details data-sprint-day="${day}" ${openDays.has(String(day)) ? 'open' : ''}><summary>Day ${day} · ${format(list[0].date, { day: 'numeric', month: 'short' })}</summary>
          <ul class="dsa-list">${list.map((item) => sprintRow(item, today)).join('')}</ul></details>`;
          })
          .join('') || '<p>No problems in this filter.</p>'
      }`,
    );
    // Retain open groups when ticks or a sync update the list.
    for (const details of $('learningSprint').querySelectorAll('[data-sprint-day]'))
      if (openDays.has(details.dataset.sprintDay)) details.open = true;
  }

  let planStarted = false;
  function activatePlan() {
    preview = null;
    ensureStore();
    renderPlan();
    if (planStarted) return;
    planStarted = true;
    document.addEventListener('click', (e) => {
      const control = e.target.closest('[data-redo],[data-sprint-filter]');
      if (!control) return;
      if (control.dataset.sprintFilter) sprintFilter = control.dataset.sprintFilter;
      else store(control.dataset.redo, get(control.dataset.redo) ? '' : 'yes');
      renderPlan();
    });
    document.addEventListener('change', (e) => {
      const field = e.target.dataset.planField;
      if (!field) return;
      store(field, e.target.checked ? (field.startsWith('dsa:') ? todayStr() : 'yes') : '');
      if (field.startsWith('tick.')) refresh();
      else renderPlan();
    });
    sync();
  }
  function goalsChart(g) {
    const x = (i) => 29 + i * 34,
      y = (value) => 12 + (10 - value) * 11;
    const guides = [8, 8.5]
      .map(
        (goal) =>
          `<path d="M26 ${y(goal)} H275" stroke="var(--line-strong)"/><text x="1" y="${y(goal) + 3}">${goal}</text>`,
      )
      .join('');
    const paths = g.steps
      .map((value, i) => {
        if (value === null) return '';
        const previous = g.steps[i - 1],
          d =
            previous === undefined || previous === null
              ? `M${x(i)} ${y(value)}h1`
              : `M${x(i - 1)} ${y(previous)} H${x(i)} V${y(value)}`;
        return `<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" ${i >= g.actualThrough ? 'stroke-dasharray="4 3"' : ''}/>`;
      })
      .join('');
    const reached = g.steps.findIndex((value) => value !== null && value >= 8);
    return `<svg class="rm-cgpa-chart" viewBox="0 0 280 143" role="img" aria-label="CGPA by semester. Solid actuals and dashed predictions">
      ${guides}${paths}${g.steps.map((_, i) => `<text x="${x(i) - 4}" y="138">${i + 1}</text>`).join('')}
      ${reached < 0 ? '' : `<circle cx="${x(reached)}" cy="${y(g.steps[reached])}" r="3" fill="var(--accent)"/>`}</svg>
      <p>${reached < 0 ? '8.0 not reached' : `8.0 reached in Sem ${reached + 1}${reached >= g.actualThrough ? ' · predicted' : ''}`}</p>`;
  }

  function percentage(expression, cgpa) {
    if (!expression || cgpa === null) return null;
    const source = expression.toLowerCase().replace(/\s/g, '').replaceAll('×', '*').replaceAll('÷', '/');
    if (/^\d+(?:\.\d+)?$/.test(source)) return +source * cgpa <= 100 ? +source * cgpa : null;
    const tokens = source.match(/cgpa|(?:\d+(?:\.\d*)?|\.\d+)|[()+*/-]/g) || [];
    if (tokens.join('') !== source) return null;
    let i = 0;
    function atom() {
      const token = tokens[i++];
      if (token === '-') return -atom();
      if (token === 'cgpa') return cgpa;
      if (token === '(') {
        const value = sum();
        if (tokens[i++] !== ')') return NaN;
        return value;
      }
      return token === undefined || !/^\d|^\./.test(token) ? NaN : Number(token);
    }
    function term() {
      let value = atom();
      while (tokens[i] === '*' || tokens[i] === '/')
        value = tokens[i++] === '*' ? value * atom() : value / atom();
      return value;
    }
    function sum() {
      let value = term();
      while (tokens[i] === '+' || tokens[i] === '-')
        value = tokens[i++] === '+' ? value + term() : value - term();
      return value;
    }
    const result = sum();
    return i === tokens.length && Number.isFinite(result) && result >= 0 && result <= 100 ? result : null;
  }

  function planner() {
    const g = grades(),
      numeric = 'type="number" min="0" max="10" step="0.01"';
    const custom = +get('prof:goal', get('prof:cgpa', '8.0'));
    const goals = [8, 8.5, custom]
      .map((goal, i) => {
        const needed = g.neededFor(goal),
          gap = g.predicted === null ? null : goal - g.predicted;
        const label =
          needed === null
            ? g.current >= goal
              ? 'Target met'
              : 'Not reachable'
            : needed > 10
              ? `Not reachable · needs ${needed.toFixed(3)}`
              : `${needed.toFixed(2)} average needed`;
        return `<li><strong>${i === 2 ? 'Custom · ' : ''}${goal.toFixed(2)}</strong> ${label}${gap > 0 ? ` · plan short by ${gap.toFixed(2)}` : ''}</li>`;
      })
      .join('');
    const rule = get('prof:conversion'),
      marks = percentage(rule, g.predicted);
    const converted =
      marks === null
        ? rule
          ? 'Check the formula or enter missing semester grades.'
          : 'Enter your institution’s conversion rule.'
        : `Predicted degree percentage ${marks.toFixed(2)}%`;
    return `<div class="rm-planners"><section id="rmGrades" hidden><h2>CGPA planner</h2><div class="rm-fields">
      <div class="career-stat rm-predicted"><small>Predicted final CGPA</small><b>${g.predicted?.toFixed(2) ?? '—'}</b></div>
      <div class="rm-stats"><div class="career-stat"><small>Current CGPA</small><b>${g.current?.toFixed(2) ?? '—'}</b></div>
      <div class="career-stat"><small>Highest possible</small><b>${g.highest.toFixed(2)}</b></div>
      <div class="career-stat"><small>Average needed</small><b>${g.neededFor(+get('prof:cgpa', '8'))?.toFixed(2) ?? '—'}</b></div></div>
      ${goalsChart(g)}
      ${input('prof:goal', 'Custom goal', numeric)}<ul class="rm-goals-list">${goals}</ul>
      <div class="rm-switches">${[...Object.keys(CGPA_PRESETS), 'Reset'].map((name) => button(name, `data-preset="${name}"`, 'chip')).join('')}</div>
      <p>Missing credits use an equal load until entered, then the average of the entered loads.</p>
      <div class="rm-grades">${Array.from(
        { length: 8 },
        (_, i) => `<div><b>Sem ${i + 1}</b>
        ${input('cgpa:s' + (i + 1) + ':credits', 'Credits', 'type="number" min="0.01" max="1000" step="any"')}
        ${input('cgpa:s' + (i + 1) + ':actual', 'Actual SGPA', numeric)}
        ${i >= 3 ? input('cgpa:s' + (i + 1) + ':target', 'Target SGPA', numeric, CGPA_PRESETS.Push[i - 3]) : '<span></span>'}</div>`,
      ).join('')}</div>
      <p>Sem 8 is a project semester graded out of 400 and counts toward CGPA (2022 regulations; check your batch’s rules).</p>
      <h3>Marks checks</h3>${input('prof:conversion', 'CGPA to percentage rule', 'maxlength="100" placeholder="Multiplier or (cgpa - 0.5) * 10"')}
      <p>${converted}</p><ul class="rm-goals-list">
        <li>Navy SSC (IT) · ${marks === null ? 'Degree threshold 60%' : marks >= 60 ? 'Degree marks pass' : 'Degree marks fail'} · English needs 60% at Class 10 or 12</li>
        ${['AFCAT', 'TGC', 'Army SSC Tech'].map((name) => `<li>${name} · Check the notification’s minimum</li>`).join('')}</ul>
      </div></section>
      <section id="rmLines" hidden><h2>My lines</h2><div class="rm-fields"><p>My planning lines, not official cutoffs.</p>
      ${input('prof:cgpa', 'CGPA line and target', numeric)}
      ${input('prof:package', 'Target package', 'maxlength="100" placeholder="Amount and currency"')}
      ${input('prof:dob', 'Date of birth (optional)', 'type="date"')}
      ${toggles()}</div></section>
      <section id="rmMs" hidden><h2>MS programmes</h2>${entryPanels('ms')}</section>
      <section id="rmDefence" hidden><h2>Defence entries</h2>
        <p>Projected dates. Check each notice’s birth-date, marks and degree-proof rules.</p>
        ${entryPanels('def')}</section></div>`;
  }
  function updateForecast() {
    const template = document.createElement('template');
    template.innerHTML = planner();
    for (const selector of [
      '.rm-predicted',
      '.rm-stats',
      '.rm-cgpa-chart',
      '.rm-cgpa-chart + p',
      '.rm-goals-list',
    ]) {
      const live = $('rmGrades').querySelector(selector);
      const fresh = template.content.querySelector(selector);
      if (live && fresh) live.replaceWith(fresh);
    }
  }
  let graph, systemMotion, wide, observer, frame, dirty, geometry, context;
  const motionKey = 'nt_roadmap_motion';
  const modes = ['gentle', 'full', 'off'];
  let motionMode = 'gentle',
    lastScrollAt = -Infinity;
  const waveOn = () => motionMode !== 'off';
  const softWave = () => motionMode === 'gentle' && systemMotion.matches;
  const motion = {
    get matches() {
      return waveOn() && !softWave();
    },
  };
  function setMotion(mode) {
    motionMode = modes.includes(mode) ? mode : 'gentle';
    $('rmView').dataset.motion = motionMode;
    $('rmMotion').value = motionMode;
    painted = null;
    if (!motion.matches) {
      pulse = null;
      folds.clear();
      for (const animation of $('rmView').getAnimations({ subtree: true })) animation.cancel();
    }
    scheduleGeometry();
  }
  let picker = '',
    plannerPanel = '',
    intro = 0,
    highestScroll = 0,
    pulse,
    quality = 2;
  let lastFrame = 0,
    ambientTimer = 0,
    slowFrames = 0,
    steadyFrames = 0,
    painted;
  const queuedRoutes = new Set();
  const revealed = new Set();
  const openRoutes = new Map();
  const encountered = new Set();
  const folds = new Map();
  const hues = {
    research: '#b7c68b',
    job: '#b996ff',
    ms: '#5ddfc0',
    gate: '#72b4ff',
    cat: '#f2b46b',
    af: '#ed85a7',
  };
  const forkFor = (lane) => ROADMAP.forks.find((fork) => byId[fork.to].lane === lane);
  const forkDate = (lane) => forkFor(lane).date || byId[forkFor(lane).to].start;
  const choice = (n) => (n.id === 'd_final' ? graph.selection : answer(n));
  const binary = (n) => n.type === 'decision' && n.id !== 'd_final';
  const shown = (lane) => lane === 'job' || openRoutes.has(lane);
  const mark = (date, options) => format(date, options);
  const daysLeft = (date, today) => Math.round((Date.parse(date) - Date.parse(today)) / DAY);
  const bandFor = (date) => calendar.find((band) => date <= band.end) || calendar.at(-1);

  function riverNode(n, w) {
    const state = nodeState(n, w, graph);
    const pending = n.type === 'decision' && !choice(n) && state !== 'closed';
    const title = n.title || n.label || n.id.replaceAll('_', ' ');
    const label = [title, span(w), lanes[n.lane].name, pending ? 'pending' : state].join(', ');
    const picked = picker === n.id;
    const glyph = n.type === 'decision' ? (pending ? '?' : '◆') : n.type === 'outcome' ? '✦' : '';
    return `<article id="rm-${n.id}" class="rm-node ${n.type}${wide.matches && openRoutes.get(n.lane)?.sign === -1 ? ' left-bank' : ''}${pending ? ' pending' : ''}${filter !== 'all' && filter !== n.lane ? ' dimmed' : ''}" data-river-node="${n.id}" data-state="${state}" data-route="${n.lane}" ${shown(n.lane) ? '' : 'hidden'} style="--lane:${hues[n.lane]}">
      <button type="button" class="rm-open" data-node="${n.id}" aria-label="${esc(label)}" ${binary(n) ? 'aria-expanded="' + picked + '"' : ''}>
        <span class="rm-glyph" aria-hidden="true">${glyph}</span><span class="rm-stem" aria-hidden="true"></span><span class="rm-label">
          <span class="rm-kicker">${laneName(n.lane)} <span>${span(w)}</span></span>
          <strong title="${esc(title)}">${esc(title)}</strong><span class="rm-tags">${badges(n, w, graph)}${n.semesters ? tag(grades(n.semesters).left && grades(n.semesters).predicted !== null ? 'predicted' : 'auto') : ''}</span>
        </span>
      </button>
      ${picked ? '<div class="rm-orbs">' + controls(n, graph) + button('Details', 'data-open="' + n.id + '"') + '</div>' : ''}
    </article>`;
  }

  function nextMove({ n, w }, today) {
    return button(
      `<b>${esc(n.title)}</b><span>${daysLeft(w.deadline, today)}d</span>`,
      'data-jump="' + n.id + '"',
      'rm-deadline',
    );
  }

  function render() {
    const previous = graph;
    graph = evaluate();
    const today = todayStr();
    const dated = nodes
      .filter(availableNode)
      .map((n) => ({ n, w: windowOf(n, graph) }))
      .sort((a, b) => a.w.start.localeCompare(b.w.start));
    const upcoming = dated
      .filter(({ n, w }) => graph.live.has(n.id) && w.deadline >= today && !answer(n) && !checklistDone(n))
      .sort((a, b) => a.w.deadline.localeCompare(b.w.deadline))
      .slice(0, 3);
    setHTML(
      'rmUpcoming',
      upcoming.length ? nextMove(upcoming[0], today) : '<span>No upcoming deadlines</span>',
    );
    setHTML(
      'rmExtra',
      upcoming
        .slice(1)
        .map((item) => nextMove(item, today))
        .join(''),
    );
    $('rmMore').hidden = upcoming.length < 2;
    const openEntries = [...$('rmPlanner').querySelectorAll('[data-entry][open]')].map(
      (el) => el.dataset.entry,
    );
    setHTML('rmPlanner', planner());
    for (const key of openEntries)
      $('rmPlanner').querySelector(`[data-entry="${key}"]`)?.setAttribute('open', '');
    for (const id of ['rmGrades', 'rmLines', 'rmMs', 'rmDefence']) $(id).hidden = id !== plannerPanel;
    setHTML(
      'rmFilters',
      ['job', ...sides]
        .map((lane) =>
          button(
            laneName(lane) + (on(lane) ? '' : ' · Hidden'),
            `data-filter="${lane}" aria-pressed="${lane === 'job' ? filter === 'job' : shown(lane)}" style="--lane:${hues[lane]}"`,
            'chip',
          ),
        )
        .join(''),
    );
    $('rmWhat').setAttribute('aria-pressed', String(!!preview));
    $('rmBanner').hidden = !preview;
    $('rmView').classList.toggle('rm-preview', !!preview);
    $('rmView').classList.toggle('has-branch', openRoutes.size > 0);
    $('rmView').classList.toggle(
      'has-right',
      [...openRoutes.values()].some((route) => route.sign === 1),
    );

    const events = dated.map(({ n, w }) => ({ date: w.start, html: riverNode(n, w), order: 2 }));
    for (const lane of sides.filter(on))
      events.push({
        date: forkDate(lane),
        order: 1,
        html: `<div class="rm-fork" data-fork="${lane}" style="--lane:${hues[lane]}">
        ${button(
          '<i aria-hidden="true"></i><span class="rm-bud-caption"><span class="rm-kicker">' +
            laneName(lane) +
            '</span><strong>Explore ' +
            esc(lanes[lane].name) +
            '</strong></span>',
          `data-bud="${lane}" aria-label="${lanes[lane].name} route${on(lane) ? '' : ' (off)'}" aria-expanded="${shown(lane)}"`,
          'rm-bud',
        )}${
          lane === 'ms' || lane === 'af'
            ? button(
                lane === 'ms' ? 'MS programmes' : 'Defence entries',
                'data-planner="' + (lane === 'ms' ? 'rmMs' : 'rmDefence') + '"',
                'ghost rm-bud-panel',
              )
            : ''
        }</div>`,
      });
    events.push({
      date: today,
      order: 0,
      html: `<div id="rmHere" tabindex="-1"><i aria-hidden="true"></i>
      <div class="rm-here-label"><strong>You are here</strong><time>${mark(today, { day: 'numeric', month: 'short', year: 'numeric' })}</time>
      ${upcoming.length ? nextMove(upcoming[0], today) : ''}
      ${button('Today’s checklist', 'data-today-steps', 'ghost')}</div></div>`,
    });
    for (
      let m = ROADMAP.calendar.first;
      m <= ROADMAP.calendar.after;
      m = iso(new Date(Date.parse(lastDay(m)) + DAY)).slice(0, 7)
    ) {
      events.push({
        date: begin(m),
        order: -1,
        html: `<div class="rm-month"><time datetime="${m}">${mark(begin(m), { month: 'short' })}${m.endsWith('-01') || m === ROADMAP.calendar.first ? ' ' + m.slice(2, 4) : ''}</time></div>`,
      });
    }
    events.sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);
    setHTML(
      'rmBands',
      calendar
        .map(
          (
            band,
          ) => `<section class="rm-band${band.term ? '' : ' vacation'}" aria-label="${band.label} ${span({ ...band, end: band.term || band.label === 'Vacation' ? band.end : begin(ROADMAP.calendar.after) })}">
      <p class="rm-watermark" aria-hidden="true">${band.label === 'After' ? 'Jun 2029' : band.label}</p>
      ${band.label === 'Vacation' ? '<span class="rm-free">Free window</span>' : ''}
      ${events
        .filter((item) => bandFor(item.date) === band)
        .map((item) => item.html)
        .join('')}</section>`,
        )
        .join(''),
    );

    if (sheetId) renderSheet();
    if (observer) {
      observer.disconnect();
      $('rmBands')
        .querySelectorAll('.rm-node:not([hidden]), .rm-fork')
        .forEach((el) => observer.observe(el));
    }
    if (previous && pulse && motion.matches) {
      let offset = 0;
      for (const node of $('rmBands').querySelectorAll('.rm-node:not([hidden])')) {
        const id = node.dataset.riverNode;
        if (graph.live.has(id) === previous.live.has(id)) continue;
        const box = node.getBoundingClientRect();
        if (box.bottom > 0 && box.top < innerHeight)
          node.querySelector('.rm-label').animate(
            [
              { opacity: 0.28, transform: 'translateY(7px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 220, delay: Math.min(offset++, 6) * 40, fill: 'backwards' },
          );
      }
    }
    scheduleGeometry();
  }

  function refreshRoutes() {
    const view = $('rmView');
    view.classList.toggle('has-branch', openRoutes.size > 0);
    view.classList.toggle(
      'has-right',
      [...openRoutes.values()].some((route) => route.sign === 1),
    );
    for (const chip of $('rmFilters').querySelectorAll('[data-filter]')) {
      const lane = chip.dataset.filter;
      chip.setAttribute('aria-pressed', String(lane === 'job' ? filter === 'job' : shown(lane)));
    }
    for (const bud of $('rmBands').querySelectorAll('[data-bud]')) {
      bud.setAttribute('aria-expanded', String(shown(bud.dataset.bud)));
    }
    for (const node of $('rmBands').querySelectorAll('.rm-node')) {
      const lane = node.dataset.route;
      const visible = shown(lane);
      node.classList.toggle('dimmed', filter !== 'all' && filter !== lane);
      node.classList.toggle('left-bank', wide.matches && openRoutes.get(lane)?.sign === -1);
      if (node.hidden !== !visible) {
        node.hidden = !visible;
        if (visible && !revealed.has(node.id)) observer.observe(node);
        else {
          observer.unobserve(node);
          node.style.translate = '';
        }
      }
    }
    scheduleGeometry();
  }

  function positionChange(lane) {
    if (!sides.includes(lane)) {
      filter = filter === 'job' ? 'all' : 'job';
      refreshRoutes();
      return;
    }
    const anchor = $('rmBands').querySelector(`[data-fork="${lane}"] .rm-bud`);
    const anchorTop = anchor?.getBoundingClientRect().top;
    const before = new Map(
      [...$('rmBands').querySelectorAll('.rm-node:not([hidden])')].map((el) => [
        el.id,
        el.getBoundingClientRect().top,
      ]),
    );
    const time = performance.now();
    if (openRoutes.has(lane)) {
      fold(lane, time);
      filter = 'all';
    } else {
      const max = wide.matches ? 2 : 1;
      while (openRoutes.size >= max) fold(openRoutes.keys().next().value, time);
      const sign = wide.matches && [...openRoutes.values()].some((route) => route.sign === 1) ? -1 : 1;
      openRoutes.set(lane, { sign, time });
      filter = lane;
      folds.delete(lane);
    }
    if (picker) {
      picker = '';
      render();
    } else refreshRoutes();
    if (anchorTop > 0 && anchorTop < innerHeight) {
      const after = $('rmBands').querySelector(`[data-fork="${lane}"] .rm-bud`).getBoundingClientRect().top;
      window.scrollBy(0, after - anchorTop);
    }
    if (motion.matches)
      for (const el of $('rmBands').querySelectorAll('.rm-node:not([hidden])')) {
        const box = el.getBoundingClientRect(),
          delta = before.get(el.id) - box.top;
        if (delta && box.bottom > 0 && box.top < innerHeight)
          el.querySelector('.rm-label').animate(
            [
              { transform: `translateY(${delta}px)`, opacity: 0.35 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 240, easing: 'ease-out' },
          );
      }
  }
  function fold(lane, time) {
    const old = geometry?.segments.filter((segment) => segment.lane === lane) || [];
    if (old.length && motion.matches) folds.set(lane, { segments: old, time, line: geometry.line.get(lane) });
    openRoutes.delete(lane);
  }
  function scheduleGeometry() {
    dirty = true;
    requestFrame();
  }
  function requestFrame() {
    if (!frame && !$('rmView').hidden && !document.hidden) frame = requestAnimationFrame(paintFrame);
  }

  // Hermite curves use a common tangent at each segment boundary.
  function curve(y0, y1, x, dx) {
    const step = (y1 - y0) / 3;
    return `M${x(y0)} ${y0} C${x(y0) + dx(y0) * step} ${y0 + step} ${x(y1) - dx(y1) * step} ${y1 - step} ${x(y1)} ${y1}`;
  }

  // Sample the same cubic commands emitted to SVG, without querying an attached path.
  function sampleRiverPath(d) {
    const [move, ...curves] = d.match(/[MCS][^MCS]+/g);
    const numbers = (command) => command.slice(1).trim().split(/\s+/).map(Number);
    let [x, y] = numbers(move);
    let previousX = x,
      previousY = y;
    const points = [{ x, y }];
    for (const command of curves) {
      const values = numbers(command);
      const [x1, y1, x2, y2, endX, endY] =
        command[0] === 'S' ? [2 * x - previousX, 2 * y - previousY, ...values] : values;
      const length =
        Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(endX - x2, endY - y2);
      const steps = Math.max(3, Math.ceil(length / 14));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps,
          u = 1 - t;
        const a = u ** 3,
          b = 3 * u * u * t,
          c = 3 * u * t * t,
          f = t ** 3;
        points.push({ x: a * x + b * x1 + c * x2 + f * endX, y: a * y + b * y1 + c * y2 + f * endY });
      }
      x = endX;
      y = endY;
      previousX = x2;
      previousY = y2;
    }
    return points;
  }

  function buildGeometry(scroll) {
    const view = $('rmView').getBoundingClientRect(),
      width = view.width,
      height = view.height;
    const center = wide.matches ? width * 0.48 : 53;
    const amplitude = wide.matches ? width * 0.05 : 22;
    const main = (y) => center + amplitude * Math.sin(y / 154);
    const slope = (y) => (amplitude * Math.cos(y / 154)) / 154;
    const start = $('rmView').querySelector('h1').getBoundingClientRect().bottom - view.top;
    const here = $('rmHere').getBoundingClientRect().top - view.top + 29;
    const branchOffset = wide.matches ? 76 : 32;
    const marks = [...$('rmBands').querySelectorAll('.rm-node:not([hidden]), .rm-fork, .rm-month, #rmHere')];
    const positions = new Map(marks.map((el) => [el, el.getBoundingClientRect().top - view.top]));
    const relative = (el) => positions.get(el);
    const watermarks = [...$('rmBands').querySelectorAll('.rm-watermark')].map((el) => ({
      el,
      y: el.parentElement.getBoundingClientRect().top - view.top,
    }));
    const line = new Map([['job', { x: main, dx: slope, start }]]);
    for (const [lane, { sign, time }] of openRoutes) {
      const bud = $('rmBands').querySelector(`[data-fork="${lane}"]`);
      const first = $('rmBands').querySelector(`[data-route="${lane}"]:not([hidden])`);
      const start = Math.min(
        (bud ? relative(bud) : relative(first) - 85) + 24,
        first ? relative(first) - 44 : Infinity,
      );
      const smooth = (y) => Math.min(1, Math.max(0, (y - start) / 74));
      const grow = (y) => {
        const t = smooth(y);
        return t * t * (3 - 2 * t);
      };
      const last = [...$('rmBands').querySelectorAll(`[data-route="${lane}"]:not([hidden])`)].at(-1);
      line.set(lane, {
        start,
        time,
        end: last ? relative(last) + 68 : height,
        x: (y) => main(y) + sign * branchOffset * grow(y),
        dx: (y) => {
          const t = smooth(y);
          return slope(y) + (sign * branchOffset * 6 * t * (1 - t)) / 74;
        },
      });
    }
    const segments = [];
    // Reserve room for both banks, the decision strands, the wave and the glow.
    const reach = amplitude + 20 + (wide.matches ? 20 : 11) + 13;
    const canvasLeft = Math.max(0, Math.floor(center - reach - (wide.matches ? branchOffset : 0)));
    const canvasRight = Math.min(width, Math.ceil(center + reach + branchOffset));
    let seed = 43291;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    function add(lane, d, top, bottom, kind, extra = {}) {
      const segment = { lane, d, top, bottom, kind, ...extra };
      if (context) segment.path = new Path2D(d);
      segment.points = sampleRiverPath(d);
      segments.push(segment);
      return segment;
    }
    const viewStyle = $('rmView').style;
    if (viewStyle.getPropertyValue('--river-center') !== center + 'px')
      viewStyle.setProperty('--river-center', center + 'px');
    $('rmHere').style.setProperty('--node', main(here) + 'px');
    for (const bud of $('rmBands').querySelectorAll('.rm-fork')) {
      const y = relative(bud) + 24;
      bud.style.setProperty('--node', main(y) + 'px');
      const outer = Math.max(
        ...[...line.values()]
          .filter((route) => route.start <= y + 18 && (!route.end || route.end >= y - 16))
          .flatMap((route) => [y - 16, y, y + 18].map((step) => route.x(step))),
      );
      bud.style.setProperty('--bud-label', Math.max(86, outer + 21) + 'px');
    }
    for (const mark of marks)
      if (mark.classList.contains('rm-month')) {
        mark.style.setProperty('--tick', Math.max(1, main(relative(mark) + 12) - 13) + 'px');
      }
    const states = new Map();
    const splits = new Map();
    for (const el of $('rmBands').querySelectorAll('.rm-node:not([hidden])')) {
      const id = el.dataset.riverNode,
        n = byId[id],
        route = line.get(n.lane),
        y = relative(el) + 24;
      const dot = route.x(y);
      const left = el.classList.contains('left-bank');
      const direction = left ? -1 : 1;
      const nearby = [...line.values()].filter((r) => r.start <= y + 52 && (!r.end || r.end >= y - 16));
      const edge = Math.max(
        ...nearby.flatMap((r) => [y - 16, y, y + 28, y + 52].map((at) => direction * r.x(at))),
      );
      const padding = wide.matches ? 34 : 25;
      const bank = direction * (edge + padding);
      el.style.setProperty('--node', dot + 'px');
      el.style.setProperty('--label-edge', bank + 'px');
      const nextLane = Math.min(
        Infinity,
        ...nearby
          .filter((r) => r !== route)
          .map((r) => direction * (r.x(y) - dot))
          .filter((distance) => distance > 0),
      );
      el.style.setProperty(
        '--stem-width',
        Math.max(0, Math.min(direction * (bank - dot) - 7, nextLane - 9)) + 'px',
      );
      if (!states.has(n.lane)) states.set(n.lane, []);
      states.get(n.lane).push({ y, state: el.dataset.state });
      if (!binary(n)) continue;
      if (!splits.has(n.lane)) splits.set(n.lane, []);
      splits.get(n.lane).push(y);
      for (const [value, direction] of [
        ['yes', -1],
        ['no', 1],
      ]) {
        const selected = choice(n);
        const state = graph.edges.get(id + '>' + n.next[value]);
        const kind = !graph.live.has(id)
          ? 'closed'
          : selected === value
            ? 'taken'
            : selected
              ? 'closed'
              : state === 'solid'
                ? 'taken'
                : 'possible';
        const end = y + 47,
          outward = direction * (wide.matches ? 20 : 11);
        const from = route.x(y),
          to = route.x(end);
        const d =
          kind === 'closed'
            ? `M${from} ${y} C${from + route.dx(y) * 11} ${y + 11} ${to + outward} ${y + 22} ${to + outward} ${end - 9}`
            : `M${from} ${y} C${from + route.dx(y) * 12} ${y + 13} ${to + outward * 1.8} ${y + 17} ${to + outward} ${y + 29} S${to - route.dx(end) * 8} ${end - 8} ${to} ${end}`;
        add(n.lane, d, y, end, kind, {
          id,
          value,
          spark: kind === 'closed' ? { x: to + outward, y: end - 9 } : null,
        });
      }
    }
    for (const [lane, route] of line) {
      const end = Math.min(height - 4, route.end || height - 4);
      const splitAt = splits.get(lane) || [];
      const breaks = [
        route.start,
        end,
        ...(states.get(lane) || []).map((node) => node.y),
        ...splitAt.map((y) => y + 47),
      ]
        .filter((y) => y >= route.start && y <= end)
        .sort((a, b) => a - b);
      for (let i = 1; i < breaks.length; i++) {
        const from = breaks[i - 1],
          to = breaks[i];
        if (to <= from || splitAt.some((y) => from >= y && to <= y + 47)) continue;
        const stage = states.get(lane)?.find((node) => node.y >= to);
        const kind = stage?.state === 'closed' ? 'closed' : 'river';
        for (let y = from; y < to; y += 82) {
          const bottom = Math.min(y + 82, to);
          add(lane, curve(y, bottom, route.x, route.dx), y, bottom, kind);
        }
      }
      // Decorative twigs remain inside the river channel, away from labels and hit targets.
      for (let y = route.start + 90; y < end - 45; y += 100 + random() * 76) {
        const side = random() < 0.5 ? -1 : 1,
          x = route.x(y),
          reach = (4 + random() * 8) * side;
        add(
          lane,
          `M${x} ${y} C${x} ${y + 5} ${x + reach} ${y + 6} ${x + reach} ${y + 20}`,
          y,
          y + 20,
          'twig',
          { spark: { x: x + reach, y: y + 20 } },
        );
      }
    }
    const svg = $('rmEdges');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = segments
      .map(
        (s) =>
          `<path d="${s.d}" class="rm-ink ${s.kind}" data-route="${s.lane}" data-fork-start="${s.lane === 'job' ? '' : line.get(s.lane).start}" style="--lane:${hues[s.lane]}"${s.id ? ` data-decision="${s.id}" data-choice="${s.value}"` : ''}/>`,
      )
      .join('');
    geometry = {
      top: view.top + scroll,
      width,
      canvasLeft,
      canvasWidth: canvasRight - canvasLeft,
      height,
      here,
      segments,
      line,
      watermarks,
      paths: [...svg.children],
      anchors: marks.map((el) => ({
        el,
        y: relative(el) + (el.id === 'rmHere' ? 29 : el.classList.contains('rm-month') ? 12 : 24),
        lane: el.dataset.route || 'job',
      })),
    };
  }

  function displacement(y, t, wavelength, amplitude, start, period = 12) {
    const fade = start === undefined ? 0 : Math.min(0.35, Math.max(0, (y - start) / 700) * 0.35);
    return (
      amplitude *
      ((1 - fade) * Math.sin(2 * Math.PI * (y / wavelength - t / period)) +
        0.23 * Math.sin(2 * Math.PI * (y / (wavelength * 0.71) + t / (period * 1.417))) +
        fade * 0.45 * Math.sin(t * ((0.48 * 12) / period) + y / 170))
    );
  }

  function paintFrame(now) {
    frame = 0;
    if ($('rmView').hidden || document.hidden) return;
    if (queuedRoutes.size) {
      const capacity = (wide.matches ? 2 : 1) - openRoutes.size;
      for (const lane of [...queuedRoutes].slice(0, Math.max(0, capacity))) {
        if (!on(lane) || shown(lane)) continue;
        const sign = wide.matches && [...openRoutes.values()].some((route) => route.sign === 1) ? -1 : 1;
        openRoutes.set(lane, { sign, time: now });
      }
      queuedRoutes.clear();
      refreshRoutes();
      // Let the newly expanded rows lay out before measuring their SVG geometry.
      return;
    }
    const scroll = scrollY;
    if (dirty) {
      dirty = false;
      buildGeometry(scroll);
    }
    if (!geometry) return;
    const { top, canvasLeft, canvasWidth, height, here, segments, line } = geometry;
    const viewportY = scroll - top;
    if (viewportY > height || viewportY + innerHeight < 0) {
      lastFrame = 0;
      return;
    }
    const scrolling = now - lastScrollAt < 140;
    if (waveOn() && lastFrame && scrolling) {
      const elapsed = now - lastFrame;
      steadyFrames = elapsed <= 20 ? steadyFrames + 1 : 0;
      slowFrames = elapsed > 20 ? slowFrames + 1 : Math.max(0, slowFrames - 0.12);
      if (slowFrames >= 3 && quality > 0) {
        quality--;
        slowFrames = 0;
      } else if (steadyFrames >= 100 && quality < 2) {
        quality++;
        steadyFrames = 0;
        slowFrames = 0;
      }
    }
    lastFrame = now;
    const introProgress = motion.matches ? Math.min(1, Math.max(0, (now - intro) / 540)) : 1;
    highestScroll = Math.max(highestScroll, viewportY + innerHeight * 0.98, here);
    const light =
      introProgress < 1
        ? line.get('job').start + (here - line.get('job').start) * (1 - (1 - introProgress) ** 3)
        : highestScroll;
    const pixelRatio = Math.min(devicePixelRatio || 1, quality ? 1.5 : 1);
    const h = Math.min(innerHeight + 244, Math.ceil(height));
    const reusableStrip =
      painted?.geometry === geometry &&
      painted.h === h &&
      painted.startY <= Math.max(0, viewportY) &&
      painted.startY + h >= Math.min(height - 1, viewportY + innerHeight + 12);
    const startY = reusableStrip
      ? painted.startY
      : Math.max(0, Math.min(Math.floor((viewportY - 100) / 64) * 64, Math.floor(height) - h));
    const lastY = startY + h;
    const growth = new Map();
    if (introProgress < 1) growth.set('job', light);
    if (motion.matches)
      for (const [lane, route] of line) {
        if (lane === 'job' || now - route.time >= 600) continue;
        growth.set(
          lane,
          route.start + (route.end - route.start) * Math.max(0, (now - route.time) / 600) ** 1.8,
        );
      }
    const moving = motion.matches && !!(growth.size || folds.size || pulse);
    // Share one sample across the visible line, markers, labels and hit areas.
    const paintInterval = scrolling ? [64, 32, 16][quality] : 32;
    function queueAmbient() {
      if (!waveOn() || ambientTimer) return;
      ambientTimer = setTimeout(
        () => {
          ambientTimer = 0;
          lastFrame = 0;
          requestFrame();
        },
        Math.max(4, (painted?.time ?? now) + paintInterval - performance.now()),
      );
    }
    // Scroll moves the composited layer with the document. Repaint only when the
    // buffered strip moves or a visual effect has actually advanced.
    if (
      painted?.moving === moving &&
      painted?.geometry === geometry &&
      painted.startY === startY &&
      painted.h === h &&
      painted.quality === quality &&
      painted.pixelRatio === pixelRatio &&
      (!waveOn() || now - painted.time < paintInterval)
    ) {
      if (moving) requestFrame();
      else queueAmbient();
      return;
    }
    painted = { geometry, startY, h, quality, pixelRatio, moving, scroll, time: now };
    const t = now / 1000;
    const amplitude = softWave() ? 4 : wide.matches ? (motionMode === 'full' ? 14 : 10) : 9;
    const period = softWave() ? 20 : 12;
    const wavelength = innerHeight;
    const bend = (y, lane) =>
      waveOn()
        ? displacement(
            y,
            t,
            wavelength,
            amplitude,
            lane === 'job' ? undefined : line.get(lane)?.start,
            period,
          )
        : 0;
    for (const { el, y, lane } of geometry.anchors) {
      const x = y >= startY - 80 && y <= lastY + 80 ? bend(y, lane) : 0;
      const translate = x ? x.toFixed(2) + 'px' : '';
      if (el.style.translate !== translate) el.style.translate = translate;
      el.classList.toggle('rm-wave-active', waveOn() && y >= startY - 80 && y <= lastY + 80);
    }

    for (const { el, y } of geometry.watermarks) {
      const offset = waveOn() ? Math.max(-4, Math.min(8, (viewportY - y) * 0.5)) : 0;
      const translate = offset ? '0 ' + offset + 'px' : '';
      if (el.style.translate !== translate) el.style.translate = translate;
    }
    if (!context) {
      for (const [i, segment] of segments.entries()) {
        const path = geometry.paths[i];
        if (!waveOn() || segment.bottom < startY || segment.top > lastY) {
          if (path.getAttribute('d') !== segment.d) path.setAttribute('d', segment.d);
          continue;
        }
        path.setAttribute(
          'd',
          segment.points
            .map(
              ({ x, y }, j) => (j ? 'L' : 'M') + (x + bend(y, segment.lane)).toFixed(2) + ' ' + y.toFixed(2),
            )
            .join(' '),
        );
      }
      queueAmbient();
      return;
    }
    const canvas = $('rmCanvas'),
      pxW = Math.ceil(canvasWidth * pixelRatio),
      pxH = Math.ceil(h * pixelRatio);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }
    const transform = `translate(${canvasLeft}px, ${startY}px)`;
    if (canvas.style.width !== canvasWidth + 'px') canvas.style.width = canvasWidth + 'px';
    if (canvas.style.height !== h + 'px') canvas.style.height = h + 'px';
    if (canvas.style.transform !== transform) canvas.style.transform = transform;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, canvasWidth, h);
    context.translate(-canvasLeft, -startY);
    context.lineCap = 'round';
    const strokes = new Map();
    const sparks = [];
    function collectSegment(segment, cutoff = Infinity) {
      const { lane, top, bottom, kind, spark } = segment;
      if (bottom < startY || top > lastY || top >= cutoff) return;
      const faded = filter !== 'all' && filter !== lane ? 0.6 : 1;
      const faint = kind === 'closed' ? 0.23 : kind === 'twig' ? 0.34 : kind === 'possible' ? 0.47 : 1;
      const lit = top <= here + 48;
      const alpha = faded * faint * (lit ? 1 : top <= light ? 0.66 : 0.4);
      const hue = preview ? '#a4a7ff' : hues[lane];
      const width = kind === 'twig' || kind === 'closed' ? 0.65 : lane === 'research' ? 0.82 : 1.2;
      const core = lit && kind !== 'twig' ? '#f1ebff' : hue;
      // Bucketing the slow ripple allows one stroke per compatible set of segments.
      const halo =
        kind !== 'twig'
          ? motion.matches
            ? 3 + Math.round(Math.sin(t * (Math.PI / 3 + 0.19) - top / 105) * 1.5)
            : 3
          : 0;
      const clip = bottom > cutoff ? cutoff : Infinity;
      const key = [lane, width, core, alpha, halo, clip].join('|');
      let stroke = strokes.get(key);
      if (!stroke) {
        stroke = { path: new Path2D(), hue, core, width, alpha, halo, clip };
        strokes.set(key, stroke);
      }
      if (waveOn()) {
        for (const [i, { x, y }] of segment.points.entries()) {
          if (i) stroke.path.lineTo(x + bend(y, lane), y);
          else stroke.path.moveTo(x + bend(y, lane), y);
        }
      } else stroke.path.addPath(segment.path);
      if (spark && motion.matches && quality && spark.y < cutoff) {
        const shimmer = motion.matches ? 0.77 + Math.sin(now / 730 + top) * 0.23 : 1;
        sparks.push({ x: spark.x + bend(spark.y, lane), y: spark.y, hue, alpha: alpha * shimmer });
      }
    }

    const focusY = Math.max(startY + 1, Math.min(lastY - 1, here));
    const coreGradient = context.createLinearGradient(0, startY, 0, lastY);
    coreGradient.addColorStop(0, '#ebdfff');
    coreGradient.addColorStop((focusY - startY) / h, '#ffffff');
    coreGradient.addColorStop(1, '#deccf9');
    function drawStrokes() {
      for (const { path, hue, core, width, alpha, halo, clip } of strokes.values()) {
        if (clip !== Infinity) {
          context.save();
          context.beginPath();
          context.rect(canvasLeft, startY, canvasWidth, clip - startY);
          context.clip();
        }
        if (halo) {
          context.strokeStyle = hue;
          context.globalCompositeOperation = 'lighter';
          context.lineWidth = quality === 2 ? 19 : 15;
          context.globalAlpha = alpha * (0.026 + halo * 0.01);
          context.stroke(path);
          context.lineWidth = 6;
          context.globalAlpha = alpha * 0.24;
          context.stroke(path);
          context.globalCompositeOperation = 'source-over';
        }
        context.lineWidth = width;
        context.strokeStyle = core === '#f1ebff' ? coreGradient : core;
        context.globalAlpha = alpha * 0.89;
        context.stroke(path);
        if (clip !== Infinity) context.restore();
      }
      for (const spark of sparks) dot(spark.x, spark.y, 1.1, spark.hue, spark.alpha);
    }
    function dot(x, y, size, ink, alpha) {
      context.beginPath();
      context.globalAlpha = alpha * 0.16;
      context.fillStyle = ink;
      context.arc(x, y, size * 2.7, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.globalAlpha = alpha;
      context.fillStyle = '#fff8ff';
      context.arc(x, y, size, 0, Math.PI * 2);
      context.fill();
    }
    for (const segment of segments) collectSegment(segment, growth.get(segment.lane));
    const foldHeads = [];
    for (const [lane, fold] of folds) {
      const progress = (now - fold.time) / 600;
      if (progress >= 1) {
        folds.delete(lane);
        continue;
      }
      const y = fold.line.start + (fold.line.end - fold.line.start) * (1 - progress);
      for (const segment of fold.segments) collectSegment(segment, y);
      if (y >= startY && y <= lastY)
        foldHeads.push([fold.line.x(y) + bend(y, lane), y, 2, hues[lane], 1 - progress]);
    }
    drawStrokes();
    for (const head of foldHeads) dot(...head);
    for (const [lane, y] of growth) {
      if (y >= startY && y <= lastY) dot(line.get(lane).x(y) + bend(y, lane), y, 2.7, hues[lane], 1);
    }
    if (pulse && motion.matches) {
      const progress = (now - pulse.time) / 850;
      const strand = segments.find((segment) => segment.id === pulse.id && segment.value === pulse.value);
      if (progress >= 1) pulse = null;
      else if (strand) {
        const svgPath = $('rmEdges').querySelector(
          `[data-decision="${pulse.id}"][data-choice="${pulse.value}"]`,
        );
        const route = line.get(strand.lane);
        const y = strand.bottom + Math.max(0, progress - 0.35) * 185;
        const p =
          progress < 0.35
            ? svgPath.getPointAtLength((svgPath.getTotalLength() * progress) / 0.35)
            : { x: route.x(y), y };
        dot(p.x + bend(p.y, strand.lane), p.y, 3, hues[strand.lane], 1 - progress * 0.7);
      }
    }
    if (motion.matches && quality > 0 && now - intro > 540 && !growth.has('job')) {
      const main = line.get('job'),
        spacing = quality === 2 ? 104 : 172,
        travel = (t * 40) % spacing;
      const from = Math.max(main.start, startY);
      for (
        let y = main.start + Math.ceil((from - main.start + travel) / spacing) * spacing - travel;
        y < Math.min(light, lastY);
        y += spacing
      ) {
        if (
          segments.some(
            (s) => s.lane === 'job' && (s.kind === 'closed' || s.id) && s.top <= y && s.bottom >= y,
          )
        )
          continue;
        const opacity = 0.42 + 0.2 * Math.sin(y / 91 + t * 0.6);
        dot(main.x(y) + bend(y, 'job'), y, 1.4, hues.job, opacity);
      }
    }
    if (moving) requestFrame();
    else queueAmbient();
  }
  let sheetAnimation;
  function moveSheet(id, closing = false) {
    if (!motion.matches) return;
    const panel = $('rmSheet').querySelector('.sheet-card');
    sheetAnimation?.cancel();
    const source = $('rm-' + id).getBoundingClientRect();
    const dest = panel.getBoundingClientRect();
    const dx = source.left + source.width / 2 - dest.left - dest.width / 2;
    const dy =
      Math.max(0, Math.min(innerHeight, source.top + source.height / 2)) - dest.top - dest.height / 2;
    const from = { transform: `translate(${dx}px,${dy}px) scale(.76)`, opacity: 0.25 };
    const to = { transform: 'none', opacity: 1 };
    sheetAnimation = panel.animate(closing ? [to, from] : [from, to], {
      duration: closing ? 160 : 230,
      easing: 'cubic-bezier(.2,.7,.2,1)',
      fill: 'both',
    });
    return sheetAnimation;
  }
  function closeSheet() {
    const dialog = $('rmSheet');
    if (!dialog.open) return;
    const id = sheetId;
    const animation = moveSheet(id, true);
    const finish = () => {
      sheetId = '';
      dialog.close();
      animation?.cancel();
      $('rm-' + id)
        ?.querySelector('.rm-open')
        ?.focus({ preventScroll: true });
    };
    if (animation) animation.finished.then(finish).catch(() => {});
    else finish();
  }
  function renderSheet() {
    const n = byId[sheetId],
      w = windowOf(n, graph),
      link = n.link || lanes[n.lane].link;
    setHTML(
      'rmSheetBody',
      '<div class="rm-meta" style="--lane:' +
        lanes[n.lane].color +
        '"><b>' +
        laneName(n.lane) +
        '</b></div><h2 id="rmSheetTitle">' +
        esc(n.title) +
        '</h2><p>' +
        esc(n.detail) +
        '</p>' +
        '<div class="rm-tags">' +
        tag(span(w)) +
        tag(statusOf(n)) +
        clashes(n, w)
          .map((t) => tag(t, 'amber'))
          .join('') +
        (n.id === 'd_cgpa6' ? badges(n, w, graph) : '') +
        (badges(n, w, graph).includes('Decide') ? tag('Decide', 'amber') : '') +
        '</div>' +
        (n.id === 'd_placed' && get('prof:package')
          ? '<p>My target · ' + esc(get('prof:package')) + '</p>'
          : '') +
        (n.panels ? button('Open Defence entries', 'data-planner="' + n.panels + '"') : '') +
        (n.board ? button('Shared SSB / AFSB checklist', 'data-open="def_ssb"') : '') +
        (n.entry && todayStr() < DEFENCE_ENTRIES.find((entry) => entry.id === n.entry)?.first
          ? '<p>Not open to you yet</p>'
          : '') +
        (n.id === 'research_writeup'
          ? checkField('prof:research-submitted', 'Paper submitted') +
            input(
              'prof:research-result',
              'Expected paper result',
              'type="date" min="' + byId.research_writeup.start + '"',
            )
          : '') +
        controls(n, graph) +
        (n.semesters && n.type === 'decision'
          ? button('Use computed CGPA', 'data-auto="' + n.id + '"')
          : '') +
        '<fieldset><legend>Checklist</legend>' +
        n.checklist
          .map(
            (t, i) =>
              '<label class="rm-check"><input type="checkbox" data-field="tick.' +
              n.id +
              '.' +
              i +
              '" ' +
              (get('tick.' + n.id + '.' + i) ? 'checked' : '') +
              '>' +
              esc(t) +
              '</label>',
          )
          .join('') +
        '</fieldset>' +
        input('date.' + n.id, 'Override planned date', 'type="date"') +
        '<label class="rm-check"><input type="checkbox" data-field="confirmed.' +
        n.id +
        '" ' +
        (get('confirmed.' + n.id) ? 'checked' : '') +
        '>Date confirmed</label>' +
        '<label>Notes<textarea rows="3" maxlength="4000" data-field="note.' +
        n.id +
        '">' +
        esc(get('note.' + n.id)) +
        '</textarea></label>' +
        (link ? '<a target="_blank" rel="noopener" href="' + link + '">Open official site ↗</a>' : ''),
    );
  }
  function showSheet(id) {
    sheetId = id;
    renderSheet();
    const dialog = $('rmSheet');
    if (!dialog.open) dialog.showModal();
    moveSheet(id);
    $('rmClose').focus();
  }
  function jump(id) {
    const node = byId[id.slice(3)];
    if (node && !shown(node.lane)) {
      if (!on(node.lane)) return showSheet(node.id);
      positionChange(node.lane);
    }
    const el = $(id);
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    (el.querySelector('.rm-open') || el).focus({ preventScroll: true });
  }
  function showPlanner(id) {
    plannerPanel = id;
    render();
    $('rmPlanDrawer').showModal();
    $('rmPlanClose').focus();
  }
  function open() {
    if (!opened) {
      systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
      wide = matchMedia('(min-width: 900px)');
      ensureStore();
      setHTML(
        'rmView',
        `
        <div class="rm-intro"><div><p class="eyebrow">PLAN A · SWE / AI</p><h1>Roadmap</h1></div>
          ${button('What-if mode', 'id="rmWhat" aria-pressed="false"')}</div>
        <div id="rmBanner" hidden>What-if preview · Changes are temporary ${button('Exit preview', 'data-exit')}</div>
        <section class="rm-tools" aria-label="Planning">
          <div class="rm-next"><h2>Next move</h2><div id="rmUpcoming"></div>
            <button id="rmMore" class="ghost" aria-expanded="false" aria-controls="rmExtra" aria-label="More deadlines">⌄</button>
            <div id="rmExtra" hidden></div></div>
          <div class="rm-planner-buttons">${button('CGPA planner', 'data-planner="rmGrades" aria-haspopup="dialog"', 'chip')}
            ${button('My lines', 'data-planner="rmLines" aria-haspopup="dialog"', 'chip')}
            <label class="rm-motion-label">Motion <select id="rmMotion"><option value="gentle">Gentle</option><option value="full">Full</option><option value="off">Off</option></select></label></div>
        </section>
        <div class="rm-tray"><div class="sec-head"><h2>Routes</h2><small id="rmStatus" role="status">Saved on this device</small></div>
          <div id="rmFilters"></div></div>
        <div id="rmBands"></div>
        <svg id="rmEdges" aria-hidden="true" preserveAspectRatio="none"></svg><canvas id="rmCanvas" aria-hidden="true"></canvas>
        ${button('◎ Today', 'id="rmToday"', 'key')}
        <dialog id="rmSheet" class="sheet rm-drawer" aria-labelledby="rmSheetTitle"><div class="sheet-card">
          ${button('Close', 'id="rmClose"')}<div id="rmSheetBody"></div></div></dialog>
        <dialog id="rmPlanDrawer" class="sheet rm-drawer" aria-label="Planning tools"><div class="sheet-card">
          ${button('Close', 'id="rmPlanClose"')}<div id="rmPlanner"></div></div></dialog>`,
      );
      try {
        context = $('rmCanvas').getContext('2d');
      } catch {}
      if (!context || typeof Path2D === 'undefined') {
        context = null;
        $('rmView').classList.add('rm-svg-fallback');
      }
      observer = new IntersectionObserver((entries) => {
        for (const [index, { target, isIntersecting }] of entries
          .filter((entry) => entry.isIntersecting)
          .entries()) {
          observer.unobserve(target);
          const lane = target.dataset.fork;
          if (lane) {
            if (encountered.has(lane) || !motion.matches || !on(lane)) continue;
            encountered.add(lane);
            if (openRoutes.size < (wide.matches ? 2 : 1)) {
              queuedRoutes.add(lane);
              // Same-date forks enter together on desktop, so their rows lay out once.
              if (wide.matches && openRoutes.size + queuedRoutes.size < 2) {
                for (const other of sides) {
                  if (other === lane || encountered.has(other) || !on(other) || shown(other)) continue;
                  if (forkDate(other) !== forkDate(lane)) continue;
                  queuedRoutes.add(other);
                  encountered.add(other);
                }
              }
              requestFrame();
            }
          } else if (motion.matches && !revealed.has(target.id)) {
            revealed.add(target.id);
            target.querySelector('.rm-label').animate(
              [
                { opacity: 0.18, transform: 'translateY(9px)' },
                { opacity: 1, transform: 'none' },
              ],
              {
                duration: 230,
                delay:
                  Math.min(index, 7) * 40 +
                  Math.max(
                    0,
                    Math.max(intro + 530, (openRoutes.get(target.dataset.route)?.time || 0) + 310) -
                      performance.now(),
                  ),
                fill: 'backwards',
              },
            );
          }
        }
      });
      new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (!geometry || Math.abs(geometry.width - width) > 0.5 || Math.abs(geometry.height - height) > 0.5)
          scheduleGeometry();
      }).observe($('rmView'));
      document.fonts.ready.then(scheduleGeometry);
      window.addEventListener('resize', () => {
        if (!wide.matches && openRoutes.size > 1) fold(openRoutes.keys().next().value, performance.now());
        if (!wide.matches) for (const route of openRoutes.values()) route.sign = 1;
        if (!wide.matches && filter !== 'all' && filter !== 'job' && !shown(filter)) filter = 'all';
        render();
      });
      window.addEventListener(
        'scroll',
        () => {
          lastScrollAt = performance.now();
          requestFrame();
        },
        { passive: true },
      );
      document.addEventListener('visibilitychange', () => {
        lastFrame = 0;
        requestFrame();
      });
      systemMotion.addEventListener('change', () => {
        if (!motion.matches) {
          folds.clear();
          for (const animation of $('rmView').getAnimations({ subtree: true })) animation.cancel();
        }
        scheduleGeometry();
      });
      $('rmSheet').addEventListener('cancel', (e) => {
        e.preventDefault();
        closeSheet();
      });
      $('rmPlanDrawer').addEventListener('close', () => {
        if (!$('rmPlanDrawer').open) plannerPanel = '';
      });
      $('rmView').addEventListener('keydown', (e) => {
        if (e.target.closest('dialog')) {
          e.stopPropagation();
          return;
        }
        const target = e.target.closest('[data-node], .rm-orbs button');
        if (!target) return;
        const id = target.closest('[data-river-node]').dataset.riverNode;
        if (!binary(byId[id])) return;
        if (e.key === 'Escape' && picker === id) {
          picker = '';
          render();
          $('rm-' + id)
            .querySelector('.rm-open')
            .focus();
          return;
        }
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        picker = id;
        render();
        $('rm-' + id)
          .querySelector(`[data-value="${['ArrowLeft', 'ArrowUp'].includes(e.key) ? 'yes' : 'no'}"]`)
          .focus();
      });
      $('rmView').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) {
          if (e.target === $('rmSheet')) closeSheet();
          if (e.target === $('rmPlanDrawer')) $('rmPlanDrawer').close();
          return;
        }
        const d = b.dataset;
        if (b.id === 'rmClose') return closeSheet();
        if (b.id === 'rmPlanClose') return $('rmPlanDrawer').close();
        if (b.id === 'rmToday') return jump('rmHere');
        if (b.id === 'rmMore') {
          $('rmExtra').hidden = !$('rmExtra').hidden;
          b.setAttribute('aria-expanded', String(!$('rmExtra').hidden));
          return;
        }
        if (d.jump) return jump('rm-' + d.jump);
        if (Object.hasOwn(d, 'todaySteps')) {
          showTab('today');
          $('todayPlan').open = true;
          $('todayRoadmapSteps').scrollIntoView({ block: 'center' });
          return;
        }
        if (d.planner) return showPlanner(d.planner);
        if (d.preset) {
          const targets = CGPA_PRESETS[d.preset] || Array(5).fill('');
          targets.forEach((value, i) => store('cgpa:s' + (i + 4) + ':target', String(value)));
          render();
          return;
        }
        if (d.open) return showSheet(d.open);
        if (d.filter || d.bud) {
          if (!on(d.filter || d.bud)) {
            if (d.filter === 'ms' || d.filter === 'af') showPlanner(d.filter === 'ms' ? 'rmMs' : 'rmDefence');
            return;
          }
          encountered.add(d.filter || d.bud);
          return positionChange(d.filter || d.bud);
        }
        if (d.node) {
          if (!binary(byId[d.node])) return showSheet(d.node);
          picker = picker === d.node ? '' : d.node;
          render();
          return;
        }
        if (b.id === 'rmWhat' || Object.hasOwn(d, 'exit')) preview = preview ? null : {};
        else if (d.lane) {
          store('lane.' + d.lane, on(d.lane) ? 'off' : 'on');
          if (!on(d.lane)) fold(d.lane, performance.now());
          if (filter === d.lane && !shown(d.lane)) filter = 'all';
        } else if (d.auto) store('answer.' + d.auto, '');
        else if (d.answer) {
          const value = get('answer.' + d.answer) === d.value ? '' : d.value;
          store('answer.' + d.answer, value);
          pulse = value && motion.matches ? { id: d.answer, value, time: performance.now() } : null;
        } else return;
        render();
      });
      $('rmView').addEventListener('input', (e) => {
        const el = e.target;
        if (el.dataset.field && el.validity.valid) {
          store(el.dataset.field, el.type === 'checkbox' ? (el.checked ? 'yes' : '') : el.value);
          if (el.dataset.field.endsWith(':target') && plannerPanel === 'rmGrades') updateForecast();
        }
      });
      $('rmView').addEventListener('change', (e) => {
        if (e.target.id === 'rmMotion') {
          lsWrite(motionKey, e.target.value);
          setMotion(e.target.value);
          return;
        }
        if (e.target.dataset.field && e.target.reportValidity()) refresh();
      });
      opened = true;
      intro = performance.now();
      setMotion(lsRead(motionKey, 'gentle'));
      render();
      requestAnimationFrame(() => {
        if ($('rmView').hidden) return;
        const here = $('rmHere');
        if (here.getBoundingClientRect().bottom <= innerHeight - 84) here.focus({ preventScroll: true });
        else jump('rmHere');
      });
    } else render();
    sync();
  }
  return {
    open,
    validState,
    data: ROADMAP,
    bands,
    displacement,
    activatePlan,
    renderPlan,
    grades,
    sprint,
    projectedAttempts,
    percentage,
  };
})();
