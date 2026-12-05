/* Cross-document View Transitions progressively enhance a normal same-site link.
 * No delays, intercepted navigation, history changes, or dependency on JS for routing. */
const previewRoutes = new Set(['/', '/collection', '/collection/index.html']);
const caseRoutes = new Set(['/projects/jobpilot-ai', '/projects/jobpilot-ai/index.html']);
const canMove = window.matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
const root = document.documentElement;
const source = document.querySelector('.phase2-source-art');

function pathname(entry) {
  try {
    const url = new URL(entry?.url);
    return url.origin === window.location.origin ? (url.pathname.replace(/\/$/, '') || '/') : '';
  } catch {
    return '';
  }
}

function visible(element) {
  if (!element) return false;
  const bounds = element.getBoundingClientRect();
  return bounds.top >= 0 && bounds.bottom <= innerHeight && bounds.width > 0;
}

function clear() { delete root.dataset.phase2JobPassage; }

window.addEventListener('pageswap', event => {
  if (!event.viewTransition || !source || !canMove.matches) return;
  if (event.activation?.navigationType !== 'push' ||
      !previewRoutes.has(pathname(event.activation?.from)) ||
      !caseRoutes.has(pathname(event.activation?.entry)) ||
      !source.complete || source.naturalWidth === 0 ||
      !visible(document.querySelector('[data-phase2-job-title]'))) return;
  root.dataset.phase2JobPassage = 'out';
});

function arrivedFromCollection() {
  const activation = window.navigation?.activation;
  if (activation) {
    return activation.navigationType === 'push' &&
      previewRoutes.has(pathname(activation.from)) &&
      caseRoutes.has(pathname(activation.entry));
  }
  return performance.getEntriesByType('navigation')[0]?.type === 'navigate' &&
    previewRoutes.has(pathname({ url: document.referrer })) &&
    caseRoutes.has(pathname({ url: window.location.href }));
}

function arrival() {
  root.dataset.phase2JobPassage = 'arrival';
  window.setTimeout(clear, 340);
}

window.addEventListener('pagereveal', event => {
  clear();
  if (source || !canMove.matches) return;
  if (!arrivedFromCollection()) {
    event.viewTransition?.skipTransition();
    return;
  }
  // Some browsers skip a compositor handoff after a touch or viewport change.
  if (!event.viewTransition) {
    arrival();
    return;
  }
  root.dataset.phase2JobPassage = 'in';
  event.viewTransition.finished.then(clear, clear);
});

window.addEventListener('pageshow', event => {
  if (event.persisted) clear();
  else if (!source && !('onpagereveal' in window) && canMove.matches && arrivedFromCollection()) arrival();
});
