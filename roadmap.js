// Month-only boundaries expand to the first / last day of that month.
const Roadmap = (() => {
  const iso = (date) => date.toISOString().slice(0, 10);
  const lastDay = (month) => {
    const [year, m] = month.split('-').map(Number);
    return iso(new Date(Date.UTC(year, m, 0)));
  };
  const begin = (s) => (s.length === 7 ? s + '-01' : s);
  const finish = (s) => (s.length === 7 ? lastDay(s) : s);
  const branch = (yes, no = 'closed') => ({ yes, no });
  const make = (id, lane, type, start, end, title, detail, checklist, next, extra = {}) => ({
    id,
    lane,
    type,
    start: begin(start),
    end: finish(end),
    title,
    detail,
    checklist: checklist.split('|'),
    next,
    dateStatus: type === 'exam' ? 'projected' : 'plan',
    ...(type === 'decision' || type === 'exam' ? { deadline: finish(end) } : {}),
    ...extra,
  });
  const job = (...args) => make(args[0], 'job', ...args.slice(1));
  const side =
    (lane) =>
    (...args) =>
      make(args[0], lane, ...args.slice(1));
  const ms = side('ms'),
    gate = side('gate'),
    cat = side('cat'),
    af = side('af');
  const ROADMAP = {
    calendar: {
      first: '2026-12',
      after: '2029-06',
      even: [1, 5],
      odd: [8, 11],
      firstSemester: 4,
      examWeeks: 3,
      resultWeeks: [2, 3],
    },
    lanes: {
      ms: { name: 'MS', color: '#66d8c1', icon: 'M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5' },
      gate: {
        name: 'GATE',
        color: '#78b6fc',
        icon: 'M4 20V8h16v12 M2 8l10-5 10 5 M8 11v7 M12 11v7 M16 11v7',
        link: 'https://gate2027.iitm.ac.in',
      },
      job: { name: 'Job', color: 'var(--accent)', icon: 'M3 8h18v12H3z M8 8V4h8v4 M3 12q9 5 18 0' },
      cat: {
        name: 'CAT',
        color: '#f3bb73',
        icon: 'M3 20h18 M5 16v-4 M11 16V8 M17 16V4',
        link: 'https://iimcat.ac.in',
      },
      af: {
        name: 'AFCAT',
        color: '#f197ae',
        icon: 'M2 11l8 2 2 7 2-7 8-2-9-8z',
        link: 'https://afcat.edcil.co.in',
      },
    },
    // Side routes start independently of internship offers.
    forks: [
      { from: 'j_apply28', to: 'ms_profile' },
      { from: 'j_apply28', to: 'gate28_reg' },
      { from: 'j_apply28', to: 'd_med', date: '2028-01-01', trunkTo: 'd_intern28' },
      { from: 'd_intern28', to: 'cat_prep', date: '2028-05-31', trunkTo: 'd_cgpa6' },
    ],
    nodes: [
      job(
        'start',
        'task',
        '2026-12',
        '2026-12',
        'DSA, two projects and a resume',
        'Aim for a top-paying SWE or AI role. Make the work easy for a recruiter to review.',
        'Practice DSA|Ship two strong projects|Update resume',
        'j_apply27',
      ),
      job(
        'j_apply27',
        'task',
        '2026-12',
        '2027-03',
        'Apply for summer internships',
        'Target paid roles at mid-to-large AI startups for summer 2027.',
        'Shortlist startups|Send applications|Follow up',
        'd_intern27',
        { deadline: '2027-03-31' },
      ),
      job(
        'd_intern27',
        'decision',
        '2027-03',
        '2027-03',
        'Internship offer?',
        'Review written offers for summer 2027.',
        'Check dates and pay',
        branch('j_intern27', 'j_alt27'),
      ),
      job(
        'j_intern27',
        'task',
        '2027-06',
        '2027-07',
        'Summer internship 1',
        'Use the long vacation for your first internship.',
        'Agree on a project|Record impact',
        'd_cgpa4',
      ),
      job(
        'j_alt27',
        'task',
        '2027-06',
        '2027-07',
        'Build a summer fallback',
        'Keep applying while pursuing research, open source or a product of your own.',
        'Pick a project|Ship a public result',
        'd_cgpa4',
      ),
      job(
        'd_cgpa4',
        'decision',
        '2027-06',
        '2027-07',
        'CGPA above my line?',
        'Uses semesters 1–4 once all four grades are in. Equality meets your line.',
        'Enter Sem 4 results',
        branch('j_apply28', 'j_offcampus'),
        { semesters: 4 },
      ),
      job(
        'j_offcampus',
        'task',
        '2027-06',
        '2027-11',
        'Put off-campus first',
        'Build a referral pipeline alongside projects, contests and open source.',
        'Request referrals|Publish project work',
        'j_apply28',
      ),
      job(
        'j_apply28',
        'task',
        '2027-08',
        '2028-03',
        'Apply to big tech and MNCs',
        'Build your summer 2028 internship pipeline through Sem 5 and Sem 6.',
        'Shortlist roles|Apply and track replies',
        'd_intern28',
        { deadline: '2028-03-31' },
      ),
      job(
        'd_intern28',
        'decision',
        '2028-03',
        '2028-03',
        'Summer 2028 offer?',
        'Your answer selects the summer route after the June review.',
        'Review written offer',
        branch('d_cgpa6', 'd_cgpa6'),
      ),
      job(
        'd_cgpa6',
        'decision',
        '2028-06',
        '2028-06',
        'Placement CGPA above my line?',
        'Uses semesters 1–6. Review backup routes with either result.',
        'Enter Sem 6 results',
        branch('d_pick', 'd_pick'),
        { semesters: 6 },
      ),
      job(
        'd_pick',
        'decision',
        '2028-06',
        '2028-06',
        'Review your backups',
        'Switch lines on or off here or in the planner at any time. The March offer decides your summer route.',
        'Review active lines',
        branch('j_intern28', 'j_alt28'),
        { routeBy: 'd_intern28', review: true },
      ),
      job(
        'j_intern28',
        'task',
        '2028-06',
        '2028-07',
        'Summer internship 2',
        'Use the vacation to deliver a project and discuss conversion.',
        'Document impact|Request PPO feedback',
        'd_ppo',
      ),
      job(
        'j_alt28',
        'task',
        '2028-06',
        '2028-07',
        'Prepare for placements',
        'Cover DSA, system design and CS fundamentals during the long vacation.',
        'Practice interviews|Review core subjects',
        'j_place',
      ),
      job(
        'd_ppo',
        'decision',
        '2028-08',
        '2028-08',
        'Pre-placement offer?',
        'Confirm the conversion terms in writing.',
        'Review offer terms',
        branch('j_locked', 'j_place'),
      ),
      job(
        'j_place',
        'task',
        '2028-08',
        '2029-01',
        'Campus and off-campus placements',
        'Run both pipelines through Sem 7, the December break and January.',
        'Track openings|Schedule interviews',
        'd_placed',
      ),
      job(
        'd_placed',
        'decision',
        '2028-12',
        '2028-12',
        'Offer at my target package?',
        'Compare your written offer with the package in My lines.',
        'Compare compensation',
        branch('j_locked', 'j_late'),
      ),
      job(
        'j_late',
        'task',
        '2029-01',
        '2029-05',
        'Final-semester job push',
        'Pursue off-campus hiring and final-semester internships.',
        'Refresh referrals|Apply each week',
        'd_late',
      ),
      job(
        'd_late',
        'decision',
        '2029-05',
        '2029-05',
        'Offer in hand?',
        'Review your offers before graduation.',
        'Verify written offer',
        branch('j_locked', 'd_final'),
      ),
      job(
        'j_locked',
        'outcome',
        '2029-05',
        '2029-05',
        'Job offer locked',
        'Carry your accepted offer to the final comparison.',
        'Record start date',
        'd_final',
        { success: 'job' },
      ),
      ms(
        'ms_profile',
        'task',
        '2027-08',
        '2028-05',
        'Build an MS profile',
        'Develop research or a paper, deepen projects and build ties with three recommenders.',
        'Start research|Contact recommenders',
        'ms_gre',
      ),
      ms(
        'ms_gre',
        'exam',
        '2028-06',
        '2028-07',
        'Sit the GRE',
        'Prepare January–June. Sit the test in the long vacation. Scores are valid for five years.',
        'Prepare for test|Book a slot',
        'ms_english',
        { link: 'https://www.ets.org' },
      ),
      ms(
        'ms_english',
        'exam',
        '2028-06',
        '2028-08',
        'Take TOEFL / IELTS',
        'Book an English test. Scores are generally valid for two years.',
        'Check program requirements|Book test',
        'd_ms_go',
        { link: 'https://www.ets.org' },
      ),
      ms(
        'd_ms_go',
        'decision',
        '2028-08',
        '2028-08',
        'Scores and funding on track?',
        'Compare test scores and available funding with program requirements.',
        'Estimate total cost',
        branch('ms_apply'),
      ),
      ms(
        'ms_apply',
        'task',
        '2028-10',
        '2029-01',
        'Submit MS applications',
        'Shortlist programs, draft your SOP and collect letters. Use December vacation to submit.',
        'Shortlist|Finish SOP|Submit applications',
        'd_ms_admit',
      ),
      ms(
        'd_ms_admit',
        'decision',
        '2029-04',
        '2029-04',
        'MS admit?',
        'Confirm an admission you would take.',
        'Review admission letter',
        branch('ms_visa'),
      ),
      ms(
        'ms_visa',
        'task',
        '2029-05',
        '2029-08',
        'Arrange visa and funding',
        'Prepare financial documentation and plan the move.',
        'Confirm funding|Arrange visa appointment',
        'd_final',
        { success: 'ms' },
      ),
      gate(
        'gate28_reg',
        'task',
        '2027-08',
        '2027-10',
        'Register for GATE 2028',
        'Third-year students are eligible. Choose CS and optionally DA. The 2027 cycle registered September–early October 2026.',
        'Check paper combination|Register',
        'gate28',
        { deadline: '2027-10-31' },
      ),
      gate(
        'gate28',
        'exam',
        '2028-02',
        '2028-02',
        'GATE 2028',
        'Prepare over December vacation and in January. The reference cycle tested in February with results in March.',
        'Revise core subjects|Book travel',
        'd_gate28',
      ),
      gate(
        'd_gate28',
        'decision',
        '2028-03',
        '2028-03',
        'Score good enough?',
        'Compare your score with admission goals.',
        'Review scorecard',
        branch('gate_hold', 'gate29_reg'),
      ),
      gate(
        'gate_hold',
        'task',
        '2028-03',
        '2028-03',
        'Hold GATE score',
        'Valid for three years, including 2029 admission. Retaking is optional.',
        'Save scorecard',
        'gate_apply',
      ),
      gate(
        'gate29_reg',
        'task',
        '2028-08',
        '2028-10',
        'Register for GATE 2029',
        'Register for the next attempt.',
        'Submit registration',
        'gate29',
        { deadline: '2028-10-31' },
      ),
      gate(
        'gate29',
        'exam',
        '2029-02',
        '2029-02',
        'GATE 2029',
        'Plan your second attempt during Sem 8.',
        'Review exam slot',
        'd_gate29',
      ),
      gate(
        'd_gate29',
        'decision',
        '2029-03',
        '2029-03',
        'Usable GATE score?',
        'Compare the new score with your target programs.',
        'Check scorecard',
        branch('gate_apply'),
      ),
      gate(
        'gate_apply',
        'task',
        '2029-04',
        '2029-06',
        'Apply for M.Tech / PSU',
        'Enter counselling and submit relevant PSU applications.',
        'Register for counselling|Apply to PSUs',
        'd_mtech',
      ),
      gate(
        'd_mtech',
        'decision',
        '2029-06',
        '2029-06',
        'M.Tech or PSU offer?',
        'Confirm a seat or written offer.',
        'Review terms',
        branch('d_final'),
        { success: 'mtech' },
      ),
      cat(
        'cat_prep',
        'task',
        '2028-06',
        '2028-11',
        'Prepare for CAT',
        'Decide in May. Start prep in the vacation and continue through Sem 7.',
        'Baseline mock|Review mocks',
        'cat28',
      ),
      cat(
        'cat28',
        'exam',
        '2028-11-26',
        '2028-11-26',
        'CAT 2028',
        'Register in August–September. The 2026 exam was 29 November. Reserve time around Sem 7 finals.',
        'Register|Plan end-sem revision',
        'd_cat',
      ),
      cat(
        'd_cat',
        'decision',
        '2029-01',
        '2029-01',
        'Shortlist calls?',
        'Review interview invitations.',
        'Check institute portals',
        branch('cat_pi'),
      ),
      cat(
        'cat_pi',
        'exam',
        '2029-01',
        '2029-04',
        'MBA interviews',
        'Prepare for personal interviews and reserve time during Sem 8.',
        'Prepare examples|Attend interviews',
        'd_mba',
      ),
      cat(
        'd_mba',
        'decision',
        '2029-05',
        '2029-05',
        'MBA admit?',
        'Review the admission and fees.',
        'Verify admission offer',
        branch('d_final'),
        { success: 'mba' },
      ),
      af(
        'd_med',
        'decision',
        '2028-01',
        '2028-01',
        'Medical standards check passed?',
        'Check the current branch-specific medical standards, including eyesight.',
        'Review official standards',
        branch('af_apply_a'),
      ),
      af(
        'af_apply_a',
        'task',
        '2028-06',
        '2028-06',
        'Apply for AFCAT · A',
        'Two cycles run each year. Cycle 02/2026 allowed final-year students with no backlogs. Check the new notice.',
        'Verify eligibility|Submit application',
        'af_exam_a',
      ),
      af(
        'af_exam_a',
        'exam',
        '2028-08',
        '2028-08',
        'AFCAT · attempt A',
        'Plan for an August sitting at the start of Sem 7.',
        'Check admit card',
        'd_af_a',
      ),
      af(
        'd_af_a',
        'decision',
        '2028-09',
        '2028-09',
        'Attempt A cleared?',
        'Check the written result and board instructions.',
        'Read result',
        branch('afsb_a', 'af_apply_b'),
      ),
      af(
        'afsb_a',
        'exam',
        '2028-10',
        '2028-11',
        'AFSB · attempt A',
        'Allow time for the interview and selection board during Sem 7.',
        'Choose board date|Gather documents',
        'd_afsb_a',
      ),
      af(
        'd_afsb_a',
        'decision',
        '2028-11',
        '2028-11',
        'Recommended, fit and in merit?',
        'Projected July 2029 course. Plan for no backlogs and degree proof by May 2029.',
        'Check medical clearance|Confirm merit list',
        branch('d_final', 'af_apply_b'),
        { success: 'iaf' },
      ),
      af(
        'af_apply_b',
        'task',
        '2028-11',
        '2028-12',
        'Apply for AFCAT · B',
        'Register for the next cycle. Cycle 01/2027 had a 31 January 2027 exam for a January 2028 course.',
        'Read cycle notice|Submit application',
        'af_exam_b',
      ),
      af(
        'af_exam_b',
        'exam',
        '2029-01',
        '2029-02',
        'AFCAT · attempt B',
        'Plan for the January–February written exam.',
        'Confirm exam slot',
        'd_af_b',
      ),
      af(
        'd_af_b',
        'decision',
        '2029-03',
        '2029-03',
        'Attempt B cleared?',
        'Review your written result.',
        'Check result',
        branch('afsb_b'),
      ),
      af(
        'afsb_b',
        'exam',
        '2029-04',
        '2029-05',
        'AFSB · attempt B',
        'Reserve a provisional board window and update it when called.',
        'Confirm board date',
        'd_afsb_b',
      ),
      af(
        'd_afsb_b',
        'decision',
        '2029-06',
        '2029-06',
        'Selected for attempt B?',
        'Check recommendation, medical fitness and merit for the projected January 2030 course.',
        'Confirm merit list',
        branch('d_final'),
        { success: 'iaf' },
      ),
      job(
        'd_final',
        'decision',
        '2029-05',
        '2029-06',
        'Choose your next step',
        'Choose among routes with a confirmed success. Update earlier decisions to revise these options.',
        'Compare offers and dates',
        { job: 'o_job', ms: 'o_ms', mtech: 'o_mtech', mba: 'o_mba', iaf: 'o_iaf', regroup: 'o_regroup' },
      ),
      ...[
        ['job', 'job', 'Start your SWE / AI job'],
        ['ms', 'ms', 'Begin your MS abroad'],
        ['mtech', 'gate', 'Take the M.Tech / PSU offer'],
        ['mba', 'cat', 'Begin your MBA'],
        ['iaf', 'af', 'Join the Air Force course'],
        ['regroup', 'job', 'Regroup and reapply'],
      ].map(([key, lane, title]) =>
        make(
          'o_' + key,
          lane,
          'outcome',
          '2029-06',
          '2029-08',
          title,
          key === 'regroup'
            ? 'Continue off-campus hiring and plan CAT 2029 or GATE 2030.'
            : 'Confirm the offer and prepare for your first day.',
          'Confirm next steps',
          null,
        ),
      ),
    ],
  };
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
  const get = (key, fallback = '') =>
    (preview && Object.hasOwn(preview, key) ? preview[key] : saved[key]?.value) || fallback;
  const on = (lane) => get('lane.' + lane, 'on') === 'on';
  const validDate = (v) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && iso(new Date(v)) === v;
  function validValue(id, v) {
    if (typeof id !== 'string' || typeof v !== 'string' || v.length > 4000) return false;
    const [kind, key, idx, ...extra] = id.split('.');
    if (extra.length || (kind !== 'tick' && idx !== undefined)) return false;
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
        [id]: { value, updated: Math.max(Date.now(), (saved[id]?.updated || 0) + 1) },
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
    if (!opened || !configured() || !navigator.onLine) return;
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
        if (!validRow(row.id, row)) throw Error('Invalid roadmap row');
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
          : 'Local changes pending',
      );
      if (changed && !preview) render();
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
  function grades(count = 8) {
    const rows = Array.from({ length: count }, (_, i) => ({
      s: get('sgpa.' + (i + 1)),
      c: +get('credits.' + (i + 1)),
    }));
    const known = rows.filter((r) => r.c);
    const typical = known.length ? known.reduce((a, r) => a + r.c, 0) / known.length : 1;
    let points = 0,
      taken = 0,
      left = 0;
    for (const { s, c } of rows) {
      const w = c || typical;
      if (s === '') left += w;
      else {
        points += Number(s) * w;
        taken += w;
      }
    }
    const total = taken + left,
      target = +get('line.cgpa', '8');
    return {
      current: taken ? points / taken : null,
      highest: (points + left * 10) / total,
      needed: left ? Math.max(0, (target * total - points) / left) : null,
      left,
    };
  }
  function answer(n) {
    const manual = get('answer.' + n.id);
    if (manual || !n.semesters) return manual;
    const g = grades(n.semesters);
    return g.left ? '' : g.current >= +get('line.cgpa', '8') ? 'yes' : 'no';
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
      const decision = n.type === 'decision',
        choice = decision && answer(byId[n.routeBy] || n);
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
    for (const root of ['start', ...ROADMAP.forks.map((f) => f.to)]) {
      if (!on(byId[root].lane)) continue;
      const result = walk(root);
      if (result) success.add(result);
    }
    for (const f of ROADMAP.forks) if (live.has(f.from) && live.has(f.to)) edge(f.from, f.to, 'solid');
    // The final review is available even if every line has closed.
    live.add('d_final');
    const choices = success.size ? [...success] : ['regroup'];
    const selection = choices.includes(answer(byId.d_final)) ? answer(byId.d_final) : '';
    for (const k of choices)
      if (!selection || k === selection) {
        live.add('o_' + k);
        edge('d_final', 'o_' + k, selection ? 'solid' : 'possible');
      }
    return { live, edges, choices, selection };
  }
  function windowOf(n, graph) {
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
    if (n.review) return button('Review lines', 'data-open="' + n.id + '"');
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
    const pending =
      n.type === 'decision' && !(n.id === 'd_final' ? g.selection : n.review ? checklistDone(n) : answer(n));
    return [
      ...(n.type === 'exam' ? [tag(statusOf(n))] : []),
      ...clashes(n, w).map((t) => tag(t, 'amber')),
      ...(g.live.has(n.id) && pending && w.deadline < todayStr() ? [tag('Decide', 'amber')] : []),
    ].join('');
  }
  function card(n, w, g) {
    const state = nodeState(n, w, g);
    return (
      '<article id="rm-' +
      n.id +
      '" class="rm-card ' +
      n.type +
      (filter !== 'all' && filter !== n.lane ? ' dimmed' : '') +
      (n.type === 'decision' && (n.id === 'd_final' ? g.selection : answer(n)) ? ' answered' : '') +
      '" data-state="' +
      state +
      '" style="--lane:' +
      tint(n.lane) +
      ';--date:' +
      Date.parse(w.start) / DAY +
      ';--col:' +
      Object.keys(lanes).indexOf(n.lane) +
      '">' +
      '<button class="rm-open" data-open="' +
      n.id +
      '"><span class="rm-meta"><b>' +
      laneName(n.lane) +
      '</b><small>' +
      state +
      '</small></span>' +
      '<span class="rm-date">' +
      span(w) +
      '</span><strong>' +
      esc(n.title) +
      '</strong><span class="rm-tags">' +
      badges(n, w, g) +
      '</span></button>' +
      controls(n, g) +
      '<i class="rm-port" aria-hidden="true"></i></article>'
    );
  }
  function input(id, label, attrs = '') {
    return (
      '<label>' +
      label +
      '<input data-field="' +
      id +
      '" value="' +
      esc(get(id, id === 'line.cgpa' ? '8' : '')) +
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
            laneName(l) + ' · ' + (on(l) ? 'On' : 'Off'),
            'style="--lane:' + lanes[l].color + '" data-lane="' + l + '" aria-pressed="' + on(l) + '"',
            'chip',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function eligibility() {
    const dob = get('line.dob');
    if (!dob) return '';
    return ['2029-07-01', '2030-01-01']
      .map((d) => {
        const age = +d.slice(0, 4) - +dob.slice(0, 4) - (d.slice(5) < dob.slice(5) ? 1 : 0);
        return (
          '<p>' +
          month(d) +
          ' ' +
          d.slice(0, 4) +
          ' · Age ' +
          age +
          ' · Flying ' +
          (age >= 20 && age <= 24 ? 'eligible' : 'outside range') +
          ' · Ground Duty ' +
          (age >= 20 && age <= 26 ? 'eligible' : 'outside range') +
          '</p>'
        );
      })
      .join('');
  }
  function planner() {
    const g = grades(),
      numeric = 'type="number" min="0" max="10" step="0.01"';
    return (
      '<div class="rm-planners"><details id="rmGrades"><summary>CGPA planner</summary><div class="rm-fields">' +
      '<div class="rm-stats">' +
      [
        ['Current CGPA', g.current?.toFixed(2) ?? '—'],
        ['Highest possible', g.highest.toFixed(2)],
        [
          'Average needed',
          g.needed === null
            ? g.current >= +get('line.cgpa', '8')
              ? 'Target met'
              : 'Not reachable'
            : g.needed.toFixed(2) + (g.needed > 10 ? ' · not reachable' : ''),
        ],
      ]
        .map(([l, v]) => '<div class="career-stat"><small>' + l + '</small><b>' + v + '</b></div>')
        .join('') +
      '</div>' +
      '<p>Missing credits use the average of entered credit loads, or equal weights until then.</p><div class="rm-grades">' +
      Array.from(
        { length: 8 },
        (_, i) =>
          '<div><b>Sem ' +
          (i + 1) +
          '</b>' +
          input('sgpa.' + (i + 1), 'SGPA', numeric) +
          input('credits.' + (i + 1), 'Credits', 'type="number" min="0.01" max="1000" step="any"') +
          '</div>',
      ).join('') +
      '</div></div></details>' +
      '<details id="rmLines"><summary>My lines</summary><div class="rm-fields"><p>My planning lines, not official cutoffs.</p>' +
      input('line.cgpa', 'CGPA line and target', numeric) +
      input('line.package', 'Target package', 'maxlength="100" placeholder="Amount and currency"') +
      input('line.dob', 'Date of birth (optional)', 'type="date"') +
      eligibility() +
      (get('line.dob')
        ? '<p>Age uses the first day of each projected course month. Check the birth-date range in the cycle notice.</p>'
        : '') +
      toggles() +
      '</div></details></div>'
    );
  }
  let graph,
    observer,
    frame,
    geometryDirty,
    drawingKey = '',
    geometry,
    activeBand;
  let edgeStates = new Map(),
    firstReveal = false;
  const revealedCards = new Set();
  let motion, wide;
  const laneOrder = Object.keys(lanes);
  const tint = (lane) => `color-mix(in oklch, ${lanes[lane].color} 85%, #aaa)`;
  const desktop = () => wide.matches;
  const visible = (card) => {
    const rect = card.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < innerHeight;
  };
  const cards = () => [...$('rmBands').querySelectorAll('.rm-card')];
  function bandFor(date) {
    return calendar.find((b) => date <= b.end) || calendar.at(-1);
  }
  function render() {
    const expanded = ['rmGrades', 'rmLines'].filter((id) => $(id)?.open);
    const previous = graph;
    graph = evaluate();
    const today = todayStr();
    const dated = nodes
      .map((n) => ({ n, w: windowOf(n, graph) }))
      .sort((a, b) => a.w.start.localeCompare(b.w.start));
    const upcoming = dated
      .filter(({ n, w }) => graph.live.has(n.id) && w.deadline >= today && !answer(n) && !checklistDone(n))
      .sort((a, b) => a.w.deadline.localeCompare(b.w.deadline))
      .slice(0, 3);
    setHTML(
      'rmUpcoming',
      upcoming
        .map(({ n, w }) =>
          button(
            '<span class="rm-count">' +
              Math.round((Date.parse(w.deadline) - Date.parse(today)) / DAY) +
              '<small>days</small></span><span><small>' +
              span({ start: w.deadline, end: w.deadline }) +
              '</small><b>' +
              esc(n.title) +
              '</b></span>',
            'data-jump="' + n.id + '"',
            'rm-deadline',
          ),
        )
        .join('') || '<p>No upcoming deadlines on live routes.</p>',
    );
    setHTML('rmPlanner', planner());
    expanded.forEach((id) => ($(id).open = true));
    setHTML(
      'rmWarning',
      sides.filter(on).length > 2
        ? "<p>Aug 2028 – Feb 2029 stacks placements with every exam and application you've kept. Consider cutting to 2 backups.</p>"
        : '',
    );
    setHTML(
      'rmFilters',
      ['all', 'job', ...sides]
        .map((l) =>
          button(
            l === 'all' ? 'All' : laneName(l),
            'data-filter="' +
              l +
              '" aria-pressed="' +
              (l === filter) +
              '" style="--lane:' +
              (lanes[l]?.color || 'var(--fg)') +
              '"',
            'chip',
          ),
        )
        .join(''),
    );
    $('rmWhat').setAttribute('aria-pressed', String(!!preview));
    $('rmBanner').hidden = !preview;
    setHTML(
      'rmBands',
      calendar
        .map((b) => {
          let group = dated.filter(({ w }) => bandFor(w.start) === b);
          if (bandFor(today) === b) {
            const pos = group.findIndex(({ w }) => w.start >= today || (w.start <= today && w.end >= today));
            group.splice(pos < 0 ? group.length : pos, 0, { marker: true });
          }
          return (
            '<section class="rm-band' +
            (b.free ? ' free' : '') +
            '"><header><h3>' +
            b.label +
            '</h3><span>' +
            (b.label === 'After' ? month(b.start) + ' ' + b.start.slice(0, 4) + ' onward' : span(b)) +
            '</span>' +
            (b.free ? tag('Free window') : '') +
            '</header>' +
            (b.term
              ? '<p class="rm-caption">End-sems · last ' +
                ROADMAP.calendar.examWeeks +
                ' weeks of ' +
                month(b.end) +
                '</p>'
              : b.label === 'Vacation'
                ? '<p class="rm-caption">Semester results · about ' +
                  ROADMAP.calendar.resultWeeks.join('–') +
                  ' weeks after exams</p>'
                : '') +
            '<div class="rm-stations">' +
            group
              .map((item) =>
                item.marker
                  ? '<div id="rmHere" tabindex="-1"><i></i>You are here · ' +
                    format(today, { day: 'numeric', month: 'short', year: 'numeric' }) +
                    '</div>'
                  : card(item.n, item.w, graph),
              )
              .join('') +
            '</div></section>'
          );
        })
        .join(''),
    );
    const bandsChanged = cards().some((card) => !card.dataset.arranged);
    $('rmView').classList.toggle('rm-filtering', filter !== 'all');
    arrangeRows();
    if (sheetId) renderSheet();
    if (bandsChanged) {
      observer.disconnect();
      cards()
        .filter((card) => !revealedCards.has(card.id))
        .forEach((card) => observer.observe(card));
    }
    if (previous && motion.matches) {
      let count = 0;
      for (const card of cards()) {
        const prior = previous.live.has(card.id.slice(3));
        if (prior === (card.dataset.state !== 'closed') || !visible(card)) continue;
        card.querySelector('.rm-open').animate(
          [
            { opacity: 0.4, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 240, delay: Math.min(count++, 8) * 35, fill: 'backwards' },
        );
      }
    }
    scheduleDraw();
  }

  function arrangeRows() {
    // Pack chronological groups into rows without shifting a lane's column.
    for (const stations of $('rmBands').querySelectorAll('.rm-stations')) {
      let base = 1,
        start,
        previous;
      const occupied = new Map();
      const rowDates = new Map();
      const end = () => base + Math.max(0, ...occupied.values());
      for (const card of stations.children) {
        if (card.id === 'rmHere') {
          card.style.gridRow = end();
          base = end() + 1;
          start = undefined;
          occupied.clear();
          continue;
        }
        const col = card.style.getPropertyValue('--col');
        const day = Number(card.style.getPropertyValue('--date'));
        if (start === undefined || day - start > 42) {
          base = end();
          occupied.clear();
          start = day;
        }
        const offset = occupied.get(col) || 0;
        const row = base + offset;
        card.style.gridRow = row;
        if (!rowDates.has(row)) rowDates.set(row, day);
        occupied.set(col, offset + 1);
        card.style.setProperty(
          '--time-space',
          Math.min(26, Math.max(0, (day - (previous ?? day)) / 4)) + 'px',
        );
        card.dataset.arranged = 'true';
        previous = day;
      }
      for (const card of stations.querySelectorAll('.rm-card')) {
        const row = Number(card.style.gridRow);
        const day = rowDates.get(row);
        const gap = Math.max(0, day - (rowDates.get(row - 1) ?? day));
        card.style.setProperty('--row-space', Math.min(22, gap / 4) + 'px');
      }
    }
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(updateFrame);
  }
  function scheduleDraw() {
    geometryDirty = true;
    requestFrame();
  }
  function updateFrame(now) {
    frame = 0;
    if ($('rmView').hidden) return;
    if (geometryDirty) {
      geometryDirty = false;
      draw();
    }
    if (!geometry) return;
    const { top, height, spine, marker, bandPills, introTime } = geometry;
    const y = scrollY - top;
    const band = bandPills.findLast((entry) => entry.top <= y + 12);
    if (band !== activeBand) {
      activeBand = band;
      const sticky = $('rmSticky');
      sticky.innerHTML = band && y < height - 80 ? band.html : '';
      if (sticky.firstElementChild && motion.matches) {
        sticky.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      }
    }
    if (!motion.matches) return;
    const target = Math.max(marker, Math.min(height, y + innerHeight * 0.78));
    const progress = Math.min(1, (now - introTime) / 420);
    const front =
      progress < 1 ? spine.start + (target - spine.start) * (1 - (1 - Math.max(0, progress)) ** 3) : target;
    spine.line.style.strokeDashoffset = Math.max(0, height - front);
    spine.head.style.transform = `translateY(${front}px)`;
    // The mask reveals connectors by page position, independent of each path's direction.
    spine.clip.style.transform = `scaleY(${Math.max(0, front / height)})`;
    if (progress < 1) requestFrame();
    else firstReveal = false;
  }

  function roundedPath(points) {
    const distinct = points.filter((p, i) => !i || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
    const towards = (a, b, d) => ({ x: a.x + (b.x - a.x) * d, y: a.y + (b.y - a.y) * d });
    const xy = (p) => `${p.x} ${p.y}`;
    let path = 'M ' + xy(distinct[0]);
    for (let i = 1; i < distinct.length - 1; i++) {
      const [before, corner, after] = distinct.slice(i - 1, i + 2);
      const incoming = Math.hypot(corner.x - before.x, corner.y - before.y);
      const outgoing = Math.hypot(after.x - corner.x, after.y - corner.y);
      // Tight terminal gutters cap the corner; open crossovers use the full 16px radius.
      const radius = Math.min(16, incoming / 2, outgoing / 2);
      const entry = towards(corner, before, radius / incoming),
        exit = towards(corner, after, radius / outgoing);
      path += ` L ${xy(entry)} C ${xy(towards(entry, corner, 0.552))} ${xy(towards(exit, corner, 0.552))} ${xy(exit)}`;
    }
    return path + ' L ' + xy(distinct.at(-1));
  }

  function draw() {
    const svg = $('rmEdges');
    const rect = svg.getBoundingClientRect();
    const view = $('rmView').getBoundingClientRect();
    const height = Math.round(rect.height),
      top = rect.top + scrollY;
    const wide = desktop();
    const measured = cards().map((card) => ({ card, box: card.getBoundingClientRect() }));
    const points = new Map(
      measured.map(({ card, box }) => [
        card.id.slice(3),
        {
          x: box.left - rect.left,
          y: (box.top + box.bottom) / 2 - rect.top,
          top: box.top - rect.top,
          bottom: box.bottom - rect.top,
        },
      ]),
    );
    const channels = laneOrder.map((lane, i) =>
      wide ? points.get(nodes.find((n) => n.lane === lane).id).x - 10 : 5 + i * 8,
    );
    const jobChannel = channels[laneOrder.indexOf('job')];
    const safeY = [...new Set(measured.map(({ box }) => Math.round(box.top - rect.top)))]
      .sort((a, b) => a - b)
      .map((y) => y - 11)
      .filter((y) =>
        measured.every(({ box }) => y < box.top - rect.top - 3 || y > box.bottom - rect.top + 3),
      );
    const defs = laneOrder
      .map(
        (lane) =>
          `<linearGradient id="rm-gradient-${lane}" x2="0" y2="1"><stop stop-color="${tint(lane)}"/><stop offset="1" stop-color="color-mix(in oklch,${tint(lane)},white 20%)"/></linearGradient>`,
      )
      .join('');
    const paths = [],
      nextStates = new Map();
    function connect(from, to, fork) {
      if (!points.has(to)) return;
      const a = points.get(from),
        b = points.get(to);
      const aRail = channels[laneOrder.indexOf(byId[from].lane)];
      const bRail = channels[laneOrder.indexOf(byId[to].lane)];
      const lane = to === 'd_final' ? byId[from].lane : byId[to].lane;
      let start = a;
      if (fork?.date) {
        const end = points.get(fork.trunkTo);
        const first = Date.parse(windowOf(byId[from], graph).start);
        const last = Date.parse(windowOf(byId[fork.trunkTo], graph).start);
        const fraction = Math.max(0, Math.min(1, (Date.parse(fork.date) - first) / (last - first || 1)));
        start = { x: jobChannel, y: a.y + (end.y - a.y) * fraction };
      }
      let route;
      if (!wide || aRail === bRail) {
        // Every phone lane shares the left gutter. Endpoints are beyond all channels.
        route = [start, { x: bRail, y: start.y }, { x: bRail, y: b.y }, b];
      } else {
        const ideal = fork?.date ? start.y : Math.min(a.top, b.top) - 12;
        const cross = safeY.reduce(
          (best, y) => (Math.abs(y - ideal) < Math.abs(best - ideal) ? y : best),
          safeY[0],
        );
        route = [
          start,
          { x: aRail, y: start.y },
          { x: aRail, y: cross },
          { x: bRail, y: cross },
          { x: bRail, y: b.y },
          b,
        ];
      }
      const key = from + '>' + to;
      const state = graph.edges.get(key) || 'closed';
      nextStates.set(key, state);
      const muted = filter !== 'all' && filter !== lane;
      paths.push(
        `<g class="${state}${muted ? ' muted' : ''}" data-from="${from}" data-to="${to}" style="--ink:url(#rm-gradient-${lane});--lane:${tint(lane)}"><path id="rm-edge-${from}-${to}" ${state === 'possible' ? '' : 'pathLength="1"'} d="${roundedPath(route)}"/><use href="#rm-edge-${from}-${to}" class="rm-halo"/>${fork?.date ? `<circle cx="${start.x}" cy="${start.y}" r="3" fill="var(--lane)"/>` : ''}</g>`,
      );
    }
    for (const n of nodes) {
      for (const to of new Set(typeof n.next === 'string' ? [n.next] : Object.values(n.next || {})))
        connect(n.id, to);
    }
    for (const fork of ROADMAP.forks) connect(fork.from, fork.to, fork);
    const start = $('rmView').querySelector('.rm-intro').getBoundingClientRect().top - rect.top + 18;
    const introTime = geometry?.introTime ?? (firstReveal ? performance.now() : -Infinity);
    const key = [height, jobChannel, start, paths.join('')].join('|');
    if (drawingKey !== key) {
      drawingKey = key;
      svg.innerHTML = `<defs>${defs}<mask id="rm-draw-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${rect.width}" height="${height}"><rect id="rmDrawClip" width="${rect.width}" height="${height}" fill="white"/></mask></defs>
        <path class="rm-spine-base" d="M ${jobChannel} ${start} V ${height}"/>
        <path id="rmSpine" d="M ${jobChannel} ${start} V ${height}" stroke-dasharray="${height}"/>
        <circle id="rmDrawHead" cx="${jobChannel}" cy="0" r="3"/>
        <g id="rmRoutes">${paths.join('')}</g>`;
      if (motion.matches)
        for (const group of $('rmRoutes').children) {
          const old = edgeStates.get(group.dataset.from + '>' + group.dataset.to);
          if (old && old !== group.classList[0])
            group.classList.add(old === 'solid' ? 'rm-retreat' : 'rm-change');
        }
      edgeStates = nextStates;
    }
    const bandPills = [...$('rmBands').querySelectorAll('header')].map((header) => ({
      top: header.getBoundingClientRect().top - view.top,
      html: header.outerHTML,
    }));
    activeBand = null;
    geometry = {
      top,
      height,
      bandPills,
      introTime,
      marker: $('rmHere').getBoundingClientRect().top - rect.top,
      spine: { start, line: $('rmSpine'), head: $('rmDrawHead'), clip: $('rmDrawClip') },
    };
  }

  function flipCards(positions) {
    for (const card of cards()) {
      const before = positions.get(card.id);
      const after = card.getBoundingClientRect();
      const offset = before.top - after.top;
      if (offset && after.bottom > 0 && after.top < innerHeight)
        card.querySelector('.rm-open').animate(
          [
            { transform: `translateY(${offset}px)`, opacity: 0.5 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 220, easing: 'ease-out' },
        );
    }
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
    const animation = moveSheet(sheetId, true);
    if (animation)
      animation.finished
        .then(() => {
          dialog.close();
          animation.cancel();
        })
        .catch(() => {});
    else dialog.close();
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
        (badges(n, w, graph).includes('Decide') ? tag('Decide', 'amber') : '') +
        '</div>' +
        (n.id === 'd_placed' && get('line.package')
          ? '<p>My target · ' + esc(get('line.package')) + '</p>'
          : '') +
        (n.review ? toggles() : controls(n, graph)) +
        (n.semesters ? button('Use computed CGPA', 'data-auto="' + n.id + '"') : '') +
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
    const el = $(id);
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    (el.querySelector('.rm-open') || el).focus({ preventScroll: true });
  }
  function open() {
    if (!opened) {
      motion = matchMedia('(prefers-reduced-motion: no-preference)');
      wide = matchMedia('(min-width: 900px)');
      const local = lsRead('nt_roadmap', {});
      saved = validState(local) ? local : {};
      setHTML(
        'rmView',
        '<div class="career-intro rm-intro"><div><h1>Roadmap</h1><p>Plan A · SWE / AI job · CSE 2025–2029</p></div>' +
          button('What-if mode', 'id="rmWhat" aria-pressed="false"') +
          '</div>' +
          '<div id="rmBanner" hidden>What-if preview · Changes are temporary ' +
          button('Exit preview', 'data-exit') +
          '</div>' +
          '<section class="rm-next block"><div class="sec-head"><h2>Next up</h2></div><div id="rmUpcoming"></div></section><div id="rmPlanner"></div><div id="rmWarning"></div>' +
          '<section class="rm-atlas block"><div class="sec-head rm-atlas-head"><h2>Route map</h2><small id="rmStatus" role="status">Saved on this device</small></div><div id="rmFilters"></div>' +
          '<div id="rmMap"><div id="rmSticky" aria-hidden="true"></div><div id="rmBands"></div></div></section>' +
          '<svg id="rmEdges" aria-hidden="true"></svg>' +
          button('◎ Today', 'id="rmToday"', 'key') +
          '<dialog id="rmSheet" class="sheet" aria-labelledby="rmSheetTitle"><div class="sheet-card">' +
          button('Close', 'id="rmClose"') +
          '<div id="rmSheetBody"></div></div></dialog>',
      );
      observer = new IntersectionObserver(
        (entries) => {
          entries
            .filter((entry) => entry.isIntersecting)
            .forEach(({ target }, i) => {
              observer.unobserve(target);
              revealedCards.add(target.id);
              if (motion.matches)
                target.querySelector('.rm-open').animate(
                  [
                    { opacity: 0.45, transform: 'translateY(12px)' },
                    { opacity: 1, transform: 'none' },
                  ],
                  {
                    duration: 250,
                    delay: Math.min(i, 6) * 40 + (firstReveal ? 240 : 0),
                    easing: 'ease-out',
                    fill: 'backwards',
                  },
                );
            });
        },
        { rootMargin: '0px' },
      );
      new ResizeObserver(scheduleDraw).observe($('rmView'));
      document.fonts.ready.then(scheduleDraw);
      window.addEventListener('resize', scheduleDraw);
      window.addEventListener('scroll', requestFrame, { passive: true });
      motion.addEventListener('change', scheduleDraw);
      $('rmView').addEventListener('toggle', scheduleDraw, true);
      $('rmSheet').addEventListener('cancel', (e) => {
        e.preventDefault();
        closeSheet();
      });
      window.addEventListener('online', sync);
      window.addEventListener('storage', (e) => {
        if (e.key === 'nt_roadmap') {
          const state = lsRead(e.key, {});
          if (validState(state)) {
            saved = state;
            render();
          }
        }
      });
      $('rmSheet').addEventListener('close', () => {
        const id = sheetId;
        sheetId = '';
        $('rm-' + id)
          ?.querySelector('button')
          ?.focus({ preventScroll: true });
      });
      $('rmSheet').addEventListener('keydown', (e) => e.stopPropagation());
      $('rmView').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) {
          if (e.target === $('rmSheet')) closeSheet();
          return;
        }
        const d = b.dataset;
        if (b.id === 'rmClose') return closeSheet();
        if (b.id === 'rmToday') return jump('rmHere');
        if (d.jump) return jump('rm-' + d.jump);
        if (d.open) return showSheet(d.open);
        const positions =
          d.filter && motion.matches
            ? new Map(cards().map((card) => [card.id, card.getBoundingClientRect()]))
            : null;
        if (b.id === 'rmWhat' || Object.hasOwn(d, 'exit')) preview = preview ? null : {};
        else if (d.lane) store('lane.' + d.lane, on(d.lane) ? 'off' : 'on');
        else if (d.filter) filter = d.filter;
        else if (d.auto) store('answer.' + d.auto, '');
        else if (d.answer) store('answer.' + d.answer, get('answer.' + d.answer) === d.value ? '' : d.value);
        else return;
        render();
        if (positions) flipCards(positions);
        if (d.answer && motion.matches) {
          $('rmView')
            .querySelectorAll('[data-answer="' + d.answer + '"][aria-pressed="true"]')
            .forEach((chip) =>
              chip.animate(
                [
                  { transform: 'scale(.86)' },
                  { transform: 'scale(1.06)', offset: 0.65 },
                  { transform: 'none' },
                ],
                { duration: 220, easing: 'ease-out' },
              ),
            );
        }
      });
      // Persist text while typing; update dependent panels only after field commit.
      $('rmView').addEventListener('input', (e) => {
        const el = e.target;
        if (el.dataset.field && el.validity.valid)
          store(el.dataset.field, el.type === 'checkbox' ? (el.checked ? 'yes' : '') : el.value);
      });
      $('rmView').addEventListener('change', (e) => {
        if (e.target.dataset.field && e.target.reportValidity()) render();
      });
      opened = true;
      firstReveal = motion.matches;
      render();
      requestAnimationFrame(() => {
        if (!$('rmView').hidden) {
          // Keep the introduction visible when Today is already near the top.
          if ($('rmHere').getBoundingClientRect().top > innerHeight * 1.55) jump('rmHere');
          else $('rmHere').focus({ preventScroll: true });
        }
      });
    } else {
      render();
      scheduleDraw();
    }
    sync();
  }
  return { open, validState, data: ROADMAP, bands };
})();
