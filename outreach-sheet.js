(() => {
  const key = 'nt_outreach_sheet_url';
  const open = document.getElementById('outreachSheetOpen');
  const setup = document.getElementById('outreachSheetSetup');
  const setupLabel = document.getElementById('outreachSheetSetupLabel');
  const form = document.getElementById('outreachSheetForm');
  const input = document.getElementById('outreachSheetUrl');
  const remove = document.getElementById('outreachSheetRemove');
  const status = document.getElementById('outreachSheetStatus');

  function sheetLink(value) {
    try {
      const url = new URL(value.trim());
      if (url.origin !== 'https://docs.google.com' || url.username || url.password) return '';
      const path = url.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)(?:\/edit)?\/?$/);
      if (!path) return '';
      const gid = url.hash.match(/^#gid=(\d+)$/)?.[1] || url.searchParams.get('gid');
      return 'https://docs.google.com/spreadsheets/d/' + path[1] + '/edit' +
        (gid && /^\d+$/.test(gid) ? '#gid=' + gid : '');
    } catch {
      return '';
    }
  }

  function render(link) {
    open.hidden = !link;
    if (link) open.href = link;
    else open.removeAttribute('href');
    input.value = link;
    remove.hidden = !link;
    setupLabel.textContent = link ? 'Change sheet link' : 'Add a sheet link';
    setup.open = !link;
  }

  let saved = '';
  try { saved = sheetLink(localStorage.getItem(key) || ''); } catch {}
  render(saved);

  form.addEventListener('submit', event => {
    event.preventDefault();
    const link = sheetLink(input.value);
    if (!link) {
      status.textContent = 'Paste a Google Sheets editing link from the Outreach tab.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    try {
      localStorage.setItem(key, link);
    } catch {
      status.textContent = 'This browser did not save the shortcut. Check whether site storage is blocked.';
      return;
    }
    input.removeAttribute('aria-invalid');
    render(link);
    open.focus();
    status.textContent = 'Shortcut saved on this device.';
  });

  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  });

  remove.addEventListener('click', () => {
    try {
      localStorage.removeItem(key);
    } catch {
      status.textContent = 'This browser could not remove the saved shortcut.';
      return;
    }
    render('');
    input.focus();
    status.textContent = 'Shortcut removed. Your Google Sheet was not changed.';
  });
})();
