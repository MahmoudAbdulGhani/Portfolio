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
  const type = performance.getEntriesByType('navigation')[0]?.type;
  if (type && type !== 'navigate') return false;
  if (activation && activation.navigationType !== 'push') return false;
  return previewRoutes.has(pathname(activation?.from || { url: document.referrer })) &&
    caseRoutes.has(pathname(activation?.entry || { url: window.location.href }));
}

let handled = false;
function arrival() {
  if (!canMove.matches) { clear(); return; }
  root.dataset.phase2JobPassage = 'arrival';
  window.setTimeout(clear, 340);
}

function reveal(transition) {
  if (source || handled) return;
  handled = true;
  if (!canMove.matches || !arrivedFromCollection()) {
    transition?.skipTransition();
    return;
  }
  // A browser can skip the compositor handoff after a touch, a slow
  // navigation, or a viewport change. Keep the link normal either way.
  if (!transition) {
    arrival();
    return;
  }
  root.dataset.phase2JobPassage = 'in';
  transition.ready.then(() => {
    transition.finished.then(clear, clear);
  }, arrival);
}

window.addEventListener('pagereveal', event => reveal(event.viewTransition));
window.addEventListener('pageshow', event => {
  if (event.persisted) { handled = true; clear(); }
  else if (!('onpagereveal' in window)) reveal();
  // If the head module attached after the first reveal, do not silently
  // lose the fallback on a browser that does support pagereveal.
  else if (!handled) window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    if (!handled && document.visibilityState === 'visible') reveal();
  }));
});
