/* Cross-document View Transitions progressively enhance a normal same-site link.
 * No delays, intercepted navigation, history changes, or dependency on JS for routing. */
const previewRoutes = new Set(['/', '/collection', '/collection/index.html']);
const caseRoutes = new Set(['/projects/jobpilot-ai', '/projects/jobpilot-ai/index.html']);
const canMove = window.matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
const root = document.documentElement;
const source = document.querySelector('.phase2-source-art');
const ledgerKey = 'folio:jobpilot-passage';
let fallbackEffects = [];
let stopWaiting;

function box(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left, top, width, height };
}

function readOrigin() {
  try {
    const raw = sessionStorage.getItem(ledgerKey);
    sessionStorage.removeItem(ledgerKey);
    const origin = JSON.parse(raw);
    if (!origin || Date.now() - origin.time > 16000 || Date.now() < origin.time ||
        Math.abs(origin.width - innerWidth) > 24 || Math.abs(origin.height - innerHeight) > 96 ||
        ![origin.art, origin.title].every(r => r && ['left', 'top', 'width', 'height'].every(k => Number.isFinite(r[k])) &&
          r.width >= 24 && r.width <= innerWidth * 1.25 && r.height >= 14 && r.height <= innerHeight * 1.25)) return null;
    return origin;
  } catch { return null; }
}

function remember(event) {
  if (!source || !canMove.matches || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.('a[href]');
  if (!link || (link.target && link.target !== '_self') || !caseRoutes.has(pathname({ url:link.href }))) return;
  try {
    sessionStorage.removeItem(ledgerKey);
    const title = document.querySelector('[data-phase2-job-title]');
    if (!link.matches('#tile-job, #hit-job') || !source.complete || !source.naturalWidth || !visible(title)) return;
    sessionStorage.setItem(ledgerKey, JSON.stringify({
      art:box(source), title:box(title), width:innerWidth, height:innerHeight, time:Date.now(),
    }));
  } catch { /* The default link and ordinary arrival still work. */ }
}

if (source) document.addEventListener('click', remember, { capture: true });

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

function clear() {
  stopWaiting?.();
  for (const animation of fallbackEffects) animation.cancel();
  fallbackEffects = [];
  delete root.dataset.phase2JobPassage;
}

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
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const centerX = r => r.left + r.width / 2;
const centerY = r => r.top + r.height / 2;
function guide(origin) {
  const artwork = document.querySelector('.hero [data-phase2-job-art]');
  const heading = document.querySelector('.hero [data-phase2-job-title]');
  const hero = artwork?.closest('.hero');
  if (!origin || !hero || !heading || !artwork.complete || !artwork.naturalWidth ||
      typeof artwork.animate !== 'function') return false;
  root.dataset.phase2JobPassage = 'guided';
  const art = box(artwork), label = box(heading), frame = box(hero);
  if (!art.width || !art.height || !label.width || !label.height || art.top > innerHeight) return false;

  // Reuse the exact sculpture, not a second hidden copy. Start under the
  // same part of the frame, bounded so the phone header and labels stay legible.
  const width = innerWidth;
  const x = clamp(centerX(origin.art) - centerX(art), -width * .75, width * .75);
  const y = clamp(clamp(centerY(origin.art), frame.top + art.height * .28, frame.top + frame.height - art.height * .22) -
    centerY(art), -innerHeight * .44, innerHeight * .44);
  const travel = Math.hypot(x, y);
  const size = clamp(origin.art.width / art.width, .48, width < 560 ? 1.9 : 1.55);
  if (travel < 24 && Math.abs(size - 1) < .1) return false;
  const tx = clamp(centerX(origin.title) - centerX(label), -34, 34);
  const ty = clamp(origin.title.top - label.top, -18, 18);
  const easing = 'cubic-bezier(.22,.74,.22,1)';
  fallbackEffects = [
    artwork.animate([
      { translate:`${x}px ${y}px`, scale:size, opacity:.78 },
      { translate:'0 0', scale:1, opacity:1 },
    ], { duration:495, easing }),
    heading.animate([
      { translate:`${tx}px ${ty}px`, opacity:.85 },
      { translate:'0 0', opacity:1 },
    ], { duration:355, easing }),
  ];
  const effects = fallbackEffects;
  Promise.allSettled(effects.map(effect => effect.finished)).then(() => {
    if (effects === fallbackEffects) clear();
  });
  return true;
}

function shortArrival() {
  if (!canMove.matches) { clear(); return; }
  root.dataset.phase2JobPassage = 'arrival';
  window.setTimeout(clear, 340);
}

function arrival(origin) {
  if (!canMove.matches) { clear(); return; }
  const artwork = document.querySelector('.hero [data-phase2-job-art]');
  if (origin && artwork && !artwork.complete) {
    root.dataset.phase2JobPassage = 'waiting';
    const resume = () => {
      stopWaiting?.();
      if (!canMove.matches || scrollY > 12) { clear(); return; }
      if (!guide(origin)) shortArrival();
    };
    const deadline = window.setTimeout(resume, 150);
    stopWaiting = () => {
      window.clearTimeout(deadline);
      artwork.removeEventListener('load', resume);
      artwork.removeEventListener('error', resume);
      stopWaiting = undefined;
    };
    artwork.addEventListener('load', resume, {once:true});
    artwork.addEventListener('error', resume, {once:true});
    return;
  }
  if (!guide(origin)) shortArrival();
}

function reveal(transition) {
  if (source || handled) return;
  handled = true;
  const origin = readOrigin();
  if (!canMove.matches || !arrivedFromCollection()) {
    transition?.skipTransition();
    return;
  }
  // If the browser misses the shared transition, carry the same sculpture
  // through the destination. The link itself never waits for an animation.
  if (!transition) {
    arrival(origin);
    return;
  }
  root.dataset.phase2JobPassage = 'in';
  transition.ready.then(() => {
    transition.finished.then(clear, clear);
  }, () => arrival(origin));
}

canMove.addEventListener('change', () => {
  if (!canMove.matches) clear();
});
if (!source) window.addEventListener('pagehide', clear);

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
