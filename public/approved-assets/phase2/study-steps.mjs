for (const walkthrough of document.querySelectorAll('[data-study-walkthrough]')) {
  const strip = walkthrough.querySelector('[data-study-tabs]');
  const tabs = [...strip.querySelectorAll('[data-study-tab]')];
  const panels = [...walkthrough.querySelectorAll('[data-study-panel]')];
  if (!tabs.length || tabs.length !== panels.length) continue;

  function show(selected, { focus = false, motion = false } = {}) {
    for (let index = 0; index < tabs.length; index++) {
      const active = index === selected;
      tabs[index].setAttribute('aria-selected', String(active));
      tabs[index].tabIndex = active ? 0 : -1;
      panels[index].hidden = !active;
      panels[index].toggleAttribute('data-step-enter', active && motion);
    }
    if (focus) tabs[selected].focus({ preventScroll: true });
  }

  strip.setAttribute('role', 'tablist');
  for (const [index, tab] of tabs.entries()) {
    tab.setAttribute('role', 'tab');
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
    tab.addEventListener('click', () => show(index, { motion: true }));
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      show(next, { focus: true, motion: true });
    });
  }
  show(0);
  strip.hidden = false;
}
