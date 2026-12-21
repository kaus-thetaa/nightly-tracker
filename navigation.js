// The main buttons still open their default pages on tap or Enter.
(() => {
  const groups = document.querySelectorAll('.nav-group');
  const desktop = matchMedia('(min-width: 900px)');
  let active, delay;

  function closeMenu() {
    clearTimeout(delay);
    if (!active) return;
    active.querySelector('.nav-links').hidden = true;
    active.querySelector('.tab').setAttribute('aria-expanded', 'false');
    active = null;
  }

  function openMenu(group) {
    closeMenu();
    active = group;
    group.querySelector('.nav-links').hidden = false;
    group.querySelector('.tab').setAttribute('aria-expanded', 'true');
  }

  for (const group of groups) {
    const tab = group.querySelector('.tab');
    group.addEventListener('pointerenter', event => {
      if (!desktop.matches || event.pointerType !== 'mouse') return;
      clearTimeout(delay);
      delay = setTimeout(() => openMenu(group), 160);
    });
    group.addEventListener('pointerleave', () => {
      clearTimeout(delay);
      if (!group.querySelector('.nav-links').contains(document.activeElement)) {
        delay = setTimeout(closeMenu, 180);
      }
    });
    group.addEventListener('focusout', event => {
      if (active === group && !group.contains(event.relatedTarget)) closeMenu();
    });
    group.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeMenu();
        tab.focus();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        if (active !== group) openMenu(group);
        const links = [...group.querySelectorAll('.nav-links button')];
        const forward = event.key === 'ArrowDown';
        const index = links.indexOf(event.target);
        const next = index === -1 ? (forward ? 0 : -1) : index + (forward ? 1 : -1);
        links[(next + links.length) % links.length].focus();
      }
    });
  }
  document.addEventListener('click', closeMenu);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' || /^[1-5]$/.test(event.key)) closeMenu();
  });
  desktop.addEventListener('change', closeMenu);
  window.addEventListener('blur', closeMenu);
})();
