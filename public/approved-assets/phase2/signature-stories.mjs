// The original case bridges own the panels and their screenshot dialogs.
for (const story of document.querySelectorAll('[data-signature-story]')) {
  const steps = [...story.querySelectorAll('[data-mode-button]')];
  const nav = story.querySelector('.sig-story-nav');
  if (!steps.length || !nav) continue;
  const previous = nav.querySelector('[data-sig-prev]');
  const next = nav.querySelector('[data-sig-next]');
  const status = nav.querySelector('[role="status"]');
  let active = steps.findIndex(step => step.getAttribute('aria-pressed') === 'true');
  if (active === -1) active = 0;
  const sync = () => {
    story.dataset.sigIndex = String(active);
    previous.setAttribute('aria-disabled', String(active === 0));
    next.setAttribute('aria-disabled', String(active === steps.length - 1));
    status.textContent = `Step ${active + 1} of ${steps.length} · ${steps[active].dataset.stepLabel}`;
  };
  const go = index => {
    if (index < 0 || index >= steps.length || index === active) return;
    steps[index].click();
  };
  // Capture direction before the existing mode handler reveals the next panel.
  story.addEventListener('click', event => {
    const control = event.target.closest('[data-mode-button]');
    const index = steps.indexOf(control);
    if (index === -1 || index === active) return;
    story.dataset.sigDirection = index > active ? 'forward' : 'back';
    active = index;
    sync();
  }, true);
  story.querySelector('.switcher').addEventListener('keydown', event => {
    const from = steps.indexOf(event.target);
    if (from === -1 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = ({
      ArrowLeft: Math.max(0, from - 1),
      ArrowRight: Math.min(steps.length - 1, from + 1),
      Home: 0,
      End: steps.length - 1,
    })[event.key];
    if (target === undefined) return;
    event.preventDefault();
    go(target);
    steps[target].focus();
  });
  previous.addEventListener('click', () => go(active - 1));
  next.addEventListener('click', () => go(active + 1));
  sync();
  nav.hidden = false;
}
