(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dialog = $('storyDialog'), form = $('storyForm'), fields = form.elements;
  const stages = ['Ideas', 'Scripts', 'Posts'];
  const prefix = 'note.creator_';
  const status = $('storyStatus'), feedback = $('storyFeedback');
  let sync, rows = [], editing, generation = 0, busy = false, ready = false;

  function node(tag, text, cls) {
    const n = document.createElement(tag);
    n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function safeLink(url) {
    try {
      const u = new URL(url);
      return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
    } catch { return false; }
  }
  function parse(list) {
    if (!Array.isArray(list)) throw Error('Missing sync response');
    const found = new Map();
    for (const row of list) {
      if (!/^note\.creator_[a-z0-9_]{1,40}$/.test(row?.id) || !Number.isSafeInteger(row.updated)) continue;
      let data;
      try { data = JSON.parse(row.value); } catch { continue; }
      if (!stages.includes(data?.stage) || !data.title || typeof data.title !== 'string') continue;
      if (['platform','date','source','published','body','notes'].some(k => typeof (data[k] ?? '') !== 'string')) continue;
      if (!found.has(row.id) || found.get(row.id).updated < row.updated) found.set(row.id, { ...row, data });
    }
    return [...found.values()].sort((a,b) => b.updated - a.updated);
  }
  function edit(row, stage) {
    if (!ready || busy) return;
    editing = row || { id: prefix + crypto.randomUUID().replaceAll('-', ''), updated: 0, data: {} };
    form.reset();
    for (const input of fields) if (input.name) input.value = editing.data[input.name] || '';
    fields.stage.value = stage;
    $('storyHeading').textContent = row ? 'Edit entry' : 'Add entry';
    feedback.textContent = 'Changing stage only updates your board. Nothing is published.';
    dialog.showModal();
    fields.namedItem('title').focus();
  }
  function card(row) {
    const d = row.data;
    const item = node('article', '', 'story-item');
    const meta = [d.platform, d.date].filter(Boolean).join(' · ');
    if (meta) item.append(node('small', meta));
    const open = node('button', d.title, 'story-title');
    open.onclick = () => edit(row, d.stage);
    item.append(open);
    if (d.body || d.notes) item.append(node('p', d.body || d.notes));
    const actions = node('div', '', 'story-actions');
    const button = node('button', 'Edit / move', 'ghost');
    button.onclick = open.onclick;
    actions.append(button);
    for (const [url,label] of [[d.source,'Source'],[d.published,'View post']]) {
      if (!safeLink(url)) continue;
      const a = node('a',label);
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      actions.append(a);
    }
    item.append(actions);
    return item;
  }
  function draw() {
    $('storyNew').disabled = !ready || busy;
    $('storyRefresh').disabled = busy;
    $('storyColumns').replaceChildren(...stages.map(stage => {
      const col = node('section','','story-column');
      const items = rows.filter(row => row.data.stage === stage);
      const head = node('div','','story-bar');
      const title = node('h2',stage);
      head.append(title, node('small',ready ? items.length : '—'));
      const add = node('button','+','ghost');
      add.setAttribute('aria-label','Add to ' + stage);
      add.disabled = !ready || busy;
      add.onclick = () => edit(null, stage);
      head.append(add);
      col.append(head,...items.map(card));
      if (!items.length && ready) col.append(node('p','No entries yet.'));
      return col;
    }));
  }
  function connect(reader) {
    generation++;
    sync = reader;
    ready = busy = false;
    rows = [];
    if (dialog.open) dialog.close();
    form.reset();
    editing = null;
    status.textContent = '';
    draw();
  }
  async function refresh() {
    if (busy || dialog.open) return;
    const ticket = generation;
    busy = true;
    ready = false;
    rows = [];
    draw();
    $('storyConnect').hidden = true;
    status.textContent = 'Checking private Sheet…';
    try {
      const list = await sync();
      if (ticket !== generation) return;
      if (list === null) {
        status.textContent = 'Connect your private Nightly Sheet in Setup to open the board.';
        $('storyConnect').hidden = false;
        return;
      }
      rows = parse(list);
      ready = true;
      status.textContent = 'Synced with your Sheet · Only visible on connected devices';
    } catch {
      if (ticket === generation) status.textContent = 'Private board unavailable. Check your connection and refresh.';
    } finally {
      if (ticket === generation) { busy = false; draw(); }
    }
  }
  form.onsubmit = async event => {
    event.preventDefault();
    if (!ready || busy || !editing) return;
    const data = { ...editing.data, ...Object.fromEntries(new FormData(form)) };
    data.title = data.title.trim();
    if (!data.title) { feedback.textContent = 'Enter a title.'; return; }
    if ([data.source,data.published].some(url => url && !safeLink(url))) {
      feedback.textContent = 'Use an HTTP or HTTPS link without credentials.'; return;
    }
    const value = JSON.stringify(data);
    if (value.length > 4000) { feedback.textContent = 'Shorten this entry by ' + (value.length-4000) + ' characters.'; return; }
    const ticket = generation;
    const entry = { id: editing.id, value, updated: Math.max(Date.now(), editing.updated+1) };
    busy = true;
    for (const field of fields) field.disabled = true;
    feedback.textContent = 'Saving…';
    try {
      const fresh = parse(await sync());
      if (ticket !== generation) return;
      const previous = fresh.find(r => r.id === entry.id);
      if (previous?.value !== value && (previous?.updated || 0) !== editing.updated) {
        feedback.textContent = 'This entry changed elsewhere. Copy your edits, then cancel and refresh.'; return;
      }
      if (data.published && fresh.some(r => r.id !== entry.id && r.data.published === data.published)) {
        feedback.textContent = 'That published link already has an entry.'; return;
      }
      const saved = previous?.value === value ? fresh : parse(await sync([entry]));
      if (ticket !== generation) return;
      if (!saved.some(r => r.id === entry.id && r.value === value)) throw Error('Unconfirmed');
      rows = saved;
      dialog.close();
      status.textContent = 'Saved to your private Sheet';
    } catch {
      if (ticket === generation) feedback.textContent = 'Save unconfirmed. Your text is still here. Check the connection and retry.';
    } finally {
      if (ticket === generation) { busy = false; for (const field of fields) field.disabled = false; draw(); }
    }
  };
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  dialog.onclose = () => { form.reset(); editing = null; for (const field of fields) field.disabled = false; };
  $('storyCancel').onclick = () => dialog.close();
  $('storyNew').onclick = () => edit(null, 'Ideas');
  $('storyRefresh').onclick = refresh;
  window.addEventListener('storage', e => {
    if (e.key === 'nt_cfg' || e.key === null) {
      connect(async () => null);
      status.textContent = 'Connection settings changed. Reload Nightly.';
    }
  });
  window.CreatorBoard = { connect, refresh };
})();
