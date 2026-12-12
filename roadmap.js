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
      { from: 'j_apply28', to: 'af_standards', date: '2028-01-01', trunkTo: 'd_intern28' },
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
        'Your answer selects the summer route before the summer placement cycle.',
        'Review written offer',
        branch('j_intern28', 'j_alt28'),
      ),
      job(
        'd_cgpa6',
        'task',
        '2028-06',
        '2028-06',
        'Placement CGPA above my line?',
        'Uses semesters 1–6. This result is advisory.',
        'Enter Sem 6 results',
        'closed',
        { semesters: 6 },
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
        'd_ppo',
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
        '2028-08-23',
        'Take TOEFL / IELTS',
        'Book an English test. Scores are generally valid for two years.',
        'Check program requirements|Book test',
        'd_ms_scores',
        { link: 'https://www.ets.org' },
      ),
      ms(
        'd_ms_scores',
        'decision',
        '2028-08-24',
        '2028-08-31',
        'Scores meet my targets?',
        'Compare the released GRE and TOEFL / IELTS scores with program requirements. The result window is an estimate.',
        'Review score reports',
        branch('ms_apply', 'ms_retake'),
      ),
      ms(
        'ms_retake',
        'exam',
        '2028-08-31',
        '2028-09',
        'Retake the test once',
        'Book one retake of the test with the shortfall. Continue with applications after the sitting.',
        'Book retake|Send updated scores',
        'ms_apply',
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
        'GATE 2028 result: score good enough?',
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
        'Valid for three years, including 2029 admission.',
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
        'GATE 2029 result: score good enough?',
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
        'af_standards',
        'task',
        '2028-01',
        '2028-01',
        'Check medical standards (eyesight etc.)',
        'Check the current branch-specific medical standards, including eyesight.',
        'Review official standards',
        'af_apply_a',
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
        '2028-12',
        '2028-12',
        'AFSB A: recommended and medically fit?',
        'Projected July 2029 course. Plan for no backlogs and degree proof by May 2029.',
        'Check medical clearance|Confirm merit list',
        branch('d_final', 'af_apply_b'),
        { success: 'iaf' },
      ),
      af(
        'af_apply_b',
        'task',
        '2028-12',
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
        'AFSB B: recommended and medically fit?',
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
  const on = (lane) => get('lane.' + lane, 'on') !== 'off';
  // Retired IDs can still arrive in an older backup or from another device.
  const retired = { d_pick: 1, d_med: 1, d_ms_go: 1 };
  const validDate = (v) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && iso(new Date(v)) === v;
  function validValue(id, v) {
    if (typeof id !== 'string' || typeof v !== 'string' || v.length > 4000) return false;
    const [kind, key, idx, ...extra] = id.split('.');
    if (extra.length || (kind !== 'tick' && idx !== undefined)) return false;
    if (Object.hasOwn(retired, key)) {
      if (kind === 'note') return true;
      if (kind === 'date') return !v || validDate(v);
      if (kind === 'confirmed') return ['', 'yes'].includes(v);
      if (kind === 'answer') return ['', 'yes', 'no'].includes(v);
      if (kind === 'tick') return idx === '0' && ['', 'yes'].includes(v);
    }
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
    for (const root of ['start', 'd_cgpa6', ...ROADMAP.forks.map((f) => f.to)]) {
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
      ...(n.type === 'exam' ? [tag(statusOf(n))] : []),
      ...(n.id === 'd_cgpa6' && !grades(6).left
        ? [
            tag(
              grades(6).current < +get('line.cgpa', '8')
                ? 'Check the placement eligibility cutoff'
                : 'CGPA meets your line',
            ),
          ]
        : []),
      ...clashes(n, w).map((t) => tag(t, 'amber')),
      ...(g.live.has(n.id) && pending && w.deadline < todayStr() ? [tag('Decide', 'amber')] : []),
    ].join('');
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
            laneName(l) + ' · ' + (on(l) ? 'Hide route' : 'Show route'),
            'style="--lane:' + lanes[l].color + '" data-lane="' + l + '" aria-pressed="' + !on(l) + '"',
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
      '<div class="rm-planners"><section id="rmGrades" hidden><h2>CGPA planner</h2><div class="rm-fields">' +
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
      '</div></div></section>' +
      '<section id="rmLines" hidden><h2>My lines</h2><div class="rm-fields"><p>My planning lines, not official cutoffs.</p>' +
      input('line.cgpa', 'CGPA line and target', numeric) +
      input('line.package', 'Target package', 'maxlength="100" placeholder="Amount and currency"') +
      input('line.dob', 'Date of birth (optional)', 'type="date"') +
      eligibility() +
      (get('line.dob')
        ? '<p>Age uses the first day of each projected course month. Check the birth-date range in the cycle notice.</p>'
        : '') +
      toggles() +
      '</div></section></div>'
    );
  }
  let graph, motion, wide, observer, frame, dirty, geometry, context;
  let picker = '',
    plannerPanel = '',
    intro = 0,
    highestScroll = 0,
    pulse,
    quality = 2;
  let lastFrame = 0,
    ambientTimer = 0,
    slowFrames = 0,
    painted;
  const queuedRoutes = new Set();
  const revealed = new Set();
  const openRoutes = new Map();
  const encountered = new Set();
  const folds = new Map();
  const hues = { job: '#b996ff', ms: '#5ddfc0', gate: '#72b4ff', cat: '#f2b46b', af: '#ed85a7' };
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
    const label = [n.title, span(w), lanes[n.lane].name, pending ? 'pending' : state].join(', ');
    const picked = picker === n.id;
    const glyph = n.type === 'decision' ? (pending ? '?' : '◆') : n.type === 'outcome' ? '✦' : '';
    return `<article id="rm-${n.id}" class="rm-node ${n.type}${wide.matches && openRoutes.get(n.lane)?.sign === -1 ? ' left-bank' : ''}${pending ? ' pending' : ''}${filter !== 'all' && filter !== n.lane ? ' dimmed' : ''}" data-river-node="${n.id}" data-state="${state}" data-route="${n.lane}" ${shown(n.lane) ? '' : 'hidden'} style="--lane:${hues[n.lane]}">
      <button type="button" class="rm-open" data-node="${n.id}" aria-label="${esc(label)}" ${binary(n) ? 'aria-expanded="' + picked + '"' : ''}>
        <span class="rm-glyph" aria-hidden="true">${glyph}</span><span class="rm-label">
          <span class="rm-kicker">${laneName(n.lane)} <span>${span(w)}</span></span>
          <strong>${esc(n.title)}</strong><span class="rm-tags">${badges(n, w, graph)}${n.semesters ? tag('auto') : ''}</span>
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
    setHTML('rmPlanner', planner());
    for (const id of ['rmGrades', 'rmLines']) $(id).hidden = id !== plannerPanel;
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
          '<i aria-hidden="true"></i>' + laneName(lane),
          `data-bud="${lane}" aria-label="${lanes[lane].name} route${on(lane) ? '' : ' (off)'}" aria-expanded="${shown(lane)}"`,
          'rm-bud',
        )}</div>`,
      });
    events.push({
      date: today,
      order: 0,
      html: `<div id="rmHere" tabindex="-1"><i aria-hidden="true"></i>
      <div class="rm-here-label"><strong>You are here</strong><time>${mark(today, { day: 'numeric', month: 'short', year: 'numeric' })}</time>
      ${upcoming.length ? nextMove(upcoming[0], today) : ''}</div></div>`,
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
    const center = wide.matches ? width * 0.48 : 59;
    const amplitude = wide.matches ? 55 : 13;
    const main = (y) => center + amplitude * Math.sin(y / 154);
    const slope = (y) => (amplitude * Math.cos(y / 154)) / 154;
    const start = $('rmView').querySelector('h1').getBoundingClientRect().bottom - view.top;
    const here = $('rmHere').getBoundingClientRect().top - view.top + 29;
    const branchOffset = wide.matches ? 76 : 34;
    const marks = [...$('rmBands').querySelectorAll('.rm-node:not([hidden]), .rm-fork, #rmHere')];
    const positions = new Map(marks.map((el) => [el, el.getBoundingClientRect().top - view.top]));
    const relative = (el) => positions.get(el);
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
      if (context) {
        segment.path = new Path2D(d);
        segment.points = sampleRiverPath(d);
      }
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
    }
    const states = new Map();
    const splits = new Map();
    for (const el of $('rmBands').querySelectorAll('.rm-node:not([hidden])')) {
      const id = el.dataset.riverNode,
        n = byId[id],
        route = line.get(n.lane),
        y = relative(el) + 24;
      el.style.setProperty('--node', route.x(y) + 'px');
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
      anchors: marks.map((el) => ({
        el,
        y: relative(el) + (el.id === 'rmHere' ? 29 : 24),
        lane: el.dataset.route || 'job',
      })),
    };
  }

  function displacement(y, t, wavelength, amplitude, start) {
    const fade = start === undefined ? 0 : Math.min(0.35, Math.max(0, (y - start) / 700) * 0.35);
    return (
      amplitude *
      ((1 - fade) * Math.sin(2 * Math.PI * (y / wavelength - t / 12)) +
        0.23 * Math.sin(2 * Math.PI * (y / (wavelength * 0.71) + t / 17)) +
        fade * 0.45 * Math.sin(t * 0.48 + y / 170))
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
    if (motion.matches && lastFrame) {
      const elapsed = now - lastFrame;
      slowFrames = elapsed > 20 ? slowFrames + 1 : Math.max(0, slowFrames - 0.12);
      if (slowFrames >= 3 && quality > 0) {
        quality--;
        slowFrames = 0;
      }
    }
    lastFrame = now;
    if (!context) return;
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
    const scrolling = painted?.scroll !== scroll;
    // Over a short scroll interval the wave shifts about a pixel. Reuse the
    // current canvas and its matching hit targets until the next shared sample.
    const paintInterval = scrolling ? 118 : quality === 0 ? 96 : moving ? 44 : 49;
    function queueAmbient() {
      if (!motion.matches || ambientTimer) return;
      ambientTimer = setTimeout(
        () => {
          ambientTimer = 0;
          lastFrame = 0;
          requestFrame();
        },
        quality ? 52 : 85,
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
      (!motion.matches || now - painted.time < paintInterval)
    ) {
      if (moving) requestFrame();
      else queueAmbient();
      return;
    }
    painted = { geometry, startY, h, quality, pixelRatio, moving, scroll, time: now };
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
    const t = now / 1000;
    const amplitude = wide.matches ? 14 : 6;
    const wavelength = innerHeight;
    const bend = (y, lane) =>
      motion.matches
        ? displacement(y, t, wavelength, amplitude, lane === 'job' ? undefined : line.get(lane)?.start)
        : 0;
    for (const { el, y, lane } of geometry.anchors) {
      const x = y >= startY - 80 && y <= lastY + 80 ? bend(y, lane) : 0;
      const translate = x ? x.toFixed(2) + 'px' : '';
      if (el.style.translate !== translate) el.style.translate = translate;
      el.classList.toggle('rm-wave-active', motion.matches && y >= startY - 80 && y <= lastY + 80);
    }

    const strokes = new Map();
    const sparks = [];
    function collectSegment(segment, cutoff = Infinity) {
      const { lane, top, bottom, kind, spark } = segment;
      if (bottom < startY || top > lastY || top >= cutoff) return;
      const faded = filter !== 'all' && filter !== lane ? 0.6 : 1;
      const faint = kind === 'closed' ? 0.23 : kind === 'twig' ? 0.34 : kind === 'possible' ? 0.47 : 1;
      const lit = top <= light || !motion.matches;
      const alpha = faded * faint * (lit ? 1 : 0.58);
      const hue = preview ? '#a4a7ff' : hues[lane];
      const width = kind === 'twig' || kind === 'closed' ? 0.65 : 1.2;
      const core = lit && kind !== 'twig' ? '#f1ebff' : hue;
      // Bucketing the slow ripple allows one stroke per compatible set of segments.
      const halo =
        quality && kind !== 'twig'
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
      if (motion.matches) {
        for (const [i, { x, y }] of segment.points.entries()) {
          if (i) stroke.path.lineTo(x + bend(y, lane), y);
          else stroke.path.moveTo(x + bend(y, lane), y);
        }
      } else stroke.path.addPath(segment.path);
      if (spark && quality && spark.y < cutoff) {
        const shimmer = motion.matches ? 0.77 + Math.sin(now / 730 + top) * 0.23 : 1;
        sparks.push({ x: spark.x + bend(spark.y, lane), y: spark.y, hue, alpha: alpha * shimmer });
      }
    }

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
          context.lineWidth = quality === 2 ? 10 : 7;
          context.globalAlpha = alpha * (0.028 + halo * 0.012);
          context.stroke(path);
          context.lineWidth = 4;
          context.globalAlpha = alpha * 0.21;
          context.stroke(path);
          context.globalCompositeOperation = 'source-over';
        }
        context.lineWidth = width;
        context.strokeStyle = core;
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
    if (motion.matches && quality > 0 && now - intro > 540) {
      for (const [lane, route] of line) {
        if (quality === 1 && lane !== 'job') continue;
        const y = startY + ((now / 34 + route.start) % 500);
        if (
          y > route.start &&
          y < (route.end || lastY) &&
          y < light &&
          y < lastY &&
          !growth.has(lane) &&
          !segments.some((s) => s.lane === lane && s.kind === 'closed' && s.top <= y && s.bottom >= y)
        )
          dot(route.x(y) + bend(y, lane), y, 1.2, hues[lane], 0.6);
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
        (n.id === 'd_placed' && get('line.package')
          ? '<p>My target · ' + esc(get('line.package')) + '</p>'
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
      motion = matchMedia('(prefers-reduced-motion: no-preference)');
      wide = matchMedia('(min-width: 900px)');
      const local = lsRead('nt_roadmap', {});
      saved = validState(local) ? local : {};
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
            ${button('My lines', 'data-planner="rmLines" aria-haspopup="dialog"', 'chip')}</div>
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
      window.addEventListener('scroll', requestFrame, { passive: true });
      document.addEventListener('visibilitychange', () => {
        lastFrame = 0;
        requestFrame();
      });
      motion.addEventListener('change', () => {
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
        if (d.planner) return showPlanner(d.planner);
        if (d.open) return showSheet(d.open);
        if (d.filter || d.bud) {
          if (!on(d.filter || d.bud)) return;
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
        if (el.dataset.field && el.validity.valid)
          store(el.dataset.field, el.type === 'checkbox' ? (el.checked ? 'yes' : '') : el.value);
      });
      $('rmView').addEventListener('change', (e) => {
        if (e.target.dataset.field && e.target.reportValidity()) render();
      });
      opened = true;
      intro = performance.now();
      render();
      requestAnimationFrame(() => {
        if ($('rmView').hidden) return;
        const here = $('rmHere');
        if (here.getBoundingClientRect().bottom <= innerHeight - 100) here.focus({ preventScroll: true });
        else jump('rmHere');
      });
    } else render();
    sync();
  }
  return { open, validState, data: ROADMAP, bands, displacement };
})();
