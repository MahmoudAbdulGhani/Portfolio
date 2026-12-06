const main = document.querySelector('main');
const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
const family = root.dataset.folio;
const active = new Map();
let readFrame = 0;
let observer;
const timing = 'cubic-bezier(.22,.72,.19,1)';
const cases = {
  'jobpilot-ai': ['15px', '16px'],
  'construction-project-management-accounting-system': ['-20px', '12px'],
  'lobby': ['20px', '10px'],
  'gamezone-arena': ['0px', '24px'],
  'unihub': ['-16px', '14px'],
  'full-stack-user-management-system': ['12px', '16px'],
  'medicare-hub': ['0px', '20px'],
  'home-services': ['19px', '12px'],
};
const jobPassage = family === 'jobpilot-ai' && (() => {
  try {
    const referer = new URL(document.referrer);
    return referer.origin === location.origin &&
      ['/', '/collection', '/collection/', '/collection/index.html'].includes(referer.pathname) &&
      performance.getEntriesByType('navigation')[0]?.type === 'navigate';
  } catch { return false; }
})();

function animate(el, kind, frames, duration, delay = 0) {
  if (!el?.animate || !motion.matches) return;
  active.get(el)?.cancel();
  const event = el.animate(frames, { duration, delay, fill: 'backwards', easing: timing });
  el.dataset.folioPlaying = kind;
  active.set(el, event);
  const clean = () => {
    if (active.get(el) === event) {
      active.delete(el);
      delete el.dataset.folioPlaying;
    }
  };
  event.finished.then(clean, clean);
}

function copy(el, delay) {
  animate(el, 'type', [{ opacity: .64, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], 430, delay);
}

function art(el, offset = ['0px', '17px'], delay = 0) {
  animate(el, 'media', [
    { opacity: .66, translate: offset.join(' '), clipPath: 'inset(7% 3% 0 3% round 2px)' },
    { opacity: 1, translate: '0 0', clipPath: 'inset(0% 0% 0% 0% round 0px)' },
  ], 650, delay);
}

function revealSections(selector) {
  if (!('IntersectionObserver' in window)) return;
  observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      entry.target.dataset.folioSeen = 'true';
      copy(entry.target.querySelector('h2,h3,p'), 0);
      const subject = entry.target.matches('article') ? entry.target.querySelector('.row-copy,.detail-evidence') : null;
      if (subject) art(subject, ['0px', '12px'], 75);
    });
  }, { rootMargin: '0px 0px -13% 0px', threshold: .07 });
  main.querySelectorAll(selector).forEach(el => observer.observe(el));
}

function readProgress() {
  readFrame = 0;
  const scrollable = document.documentElement.scrollHeight - innerHeight;
  root.style.setProperty('--folio-read', scrollable <= 0 ? 0 : Math.min(1, Math.max(0, scrollY / scrollable)));
}

function queueProgress() {
  if (!readFrame) readFrame = requestAnimationFrame(readProgress);
}

function run() {
  if (!main || !motion.matches || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  // Collection's title is visually hidden, so lead with its artwork rather than animating it.
  if (family === 'home') {
    main.querySelector('#collection .scene-inner')?.setAttribute('data-folio-light', '');
    revealSections('.decision-study');
    return;
  }

  if (!jobPassage) copy(main.querySelector('h1'), 0);
  if (cases[family]) {
    const unihubCompact = family === 'unihub' && matchMedia('(max-width:540px)').matches;
    if (!jobPassage) art(main.querySelector(unihubCompact ? '.unihub-mobile-screen' : '.hero .art, .hero-proof'),
      unihubCompact ? ['0px', '12px'] : cases[family], 40);
    revealSections('.record, .decision, .support, .step-walkthrough, .story-evidence');
    queueProgress();
    window.addEventListener('scroll', queueProgress, { passive: true });
    window.addEventListener('resize', queueProgress);
    // Reuse the existing screenshot dialog and controls. Animate only the new
    // screenshot after its image loads, without changing selection or focus.
    const shot = document.querySelector('#zoom-view #large-image, dialog[aria-labelledby="screen-caption"] .screen img');
    shot?.addEventListener('load', () => {
      if (shot.closest('dialog')?.open || shot.closest('[role="dialog"]')?.getAttribute('aria-hidden') === 'false') {
        art(shot, ['10px', '0px']);
      }
    });
  } else if (family === 'projects') {
    revealSections('.featured-section, .additional, .additional article.project');
  } else if (family === 'profile') {
    art(main.querySelector('.portrait'), ['12px', '12px'], 40);
    revealSections('.chapter');
  } else if (family === 'contact') {
    copy(main.querySelector('.message-demo'), 90);
  } else if (family === 'job-match') {
    copy(main.querySelector('.editor'), 70);
    copy(main.querySelector('.evidence'), 130);
  }
}

motion.addEventListener('change', () => {
  if (!motion.matches) {
    for (const animation of active.values()) animation.cancel();
    observer?.disconnect();
    main?.querySelector('[data-folio-light]')?.removeAttribute('data-folio-light');
  }
});
addEventListener('pagehide', () => {
  for (const animation of active.values()) animation.cancel();
  main?.querySelector('[data-folio-light]')?.removeAttribute('data-folio-light');
});
run();
