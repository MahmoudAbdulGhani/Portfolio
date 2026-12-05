import {installMaterials} from './materials.mjs';
// Native scrolling owns focus, links, touch gestures, and document viewers.
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const root = document.documentElement;
let scenes = [], pane = null;
const visible = new Set();
const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab', 'Escape']);
const nativeSurface = 'dialog, textarea, input, select, iframe, object, embed, [contenteditable]:not([contenteditable="false"]), [data-terminal-output], [data-terminal-surface][data-maximized="true"], .rl-portrait';
let lenis, observer, frame = 0, generation = 0;

function draw() {
  frame = 0;
  const vh = pane?.clientHeight ?? innerHeight;
  const inset = pane?.getBoundingClientRect().top ?? 0;
  const fine = finePointer.matches;
  for (const scene of visible) {
    const box = scene.getBoundingClientRect();
    const top = box.top - inset, height = box.height;
    if (!height || top > vh || top + height < 0) continue;
    const phase = Math.min(1, Math.max(0, (vh - top) / (vh + height)));
    if (scene.dataset.scrollArt === 'material') {
      // Most pages enter below a masthead; shorten the active range to the visible passage.
      const progress = Math.min(1, Math.max(0,(vh * .9 - top) / (vh * .72 + height * .5)));
      const distance = Math.min(fine ? 64 : 29, box.width * .085);
      scene.style.setProperty('--mat-travel', ((progress-.5)*distance).toFixed(2) + 'px');
      scene.style.setProperty('--mat-rise', ((.5-progress)*(fine?13:6)).toFixed(2) + 'px');
    } else if (scene.dataset.scrollArt === 'cover') {
      const offset = fine && document.body.dataset.view !== 'index' ? 2 * phase - 1 : 0;
      scene.style.setProperty('--drift', (offset * 11).toFixed(1) + 'px');
      scene.style.setProperty('--light', (offset * 25).toFixed(1) + 'px');
    } else if (scene.dataset.scrollArt === 'room') {
      scene.style.setProperty('--folio-light-x', ((phase - .5) * (fine ? 90 : 32)).toFixed(2) + 'px');
    } else if (scene.dataset.scrollArt === 'beams') {
      scene.style.setProperty('--folio-beam-drift', ((phase - .5) * (fine ? 28 : 13)).toFixed(2) + 'px');
    } else if (scene.dataset.scrollArt === 'rail') {
      const reveal = Math.min(1, Math.max(0, 1 - top / Math.min(vh * .35, 220)));
      scene.style.setProperty('--folio-rail-drift', (reveal * (fine ? 46 : 18)).toFixed(2) + 'px');
    } else {
      const phase = Math.min(1, Math.max(0, (vh - top) / height));
      scene.style.setProperty('--folio-lift', ((.5 - phase) * (fine ? 18 : 8)).toFixed(2) + 'px');
      scene.style.setProperty('--folio-shadow', (.74 + .26 * (1 - phase)).toFixed(3));
    }
  }
}

function schedule() {
  if (visible.size && !frame && !document.hidden && root.hasAttribute('data-folio-motion')) frame = requestAnimationFrame(draw);
}

function resetInertia() {
  if (lenis?.isScrolling === 'smooth') lenis.reset();
}

async function configure() {
  const current = ++generation;
  pane?.removeEventListener('scroll', schedule);
  pane = document.querySelector('.rl-profile');
  scenes = [...document.querySelectorAll('[data-scroll-art]')];
  lenis?.destroy();
  lenis = undefined;
  observer?.disconnect();
  visible.clear();
  cancelAnimationFrame(frame);
  frame = 0;
  root.removeAttribute('data-folio-motion');
  for (const scene of scenes) {
    scene.removeAttribute('data-in-view');
    for (const name of ['--mat-travel', '--mat-rise', '--folio-lift', '--folio-shadow', '--folio-light-x', '--folio-beam-drift', '--folio-rail-drift', '--drift', '--light']) scene.style.removeProperty(name);
  }
  if (!motion.matches || document.hidden || document.body.dataset.page === 'cv' || !scenes.length || !('IntersectionObserver' in window)) return;
  root.setAttribute('data-folio-motion', '');
  pane?.addEventListener('scroll', schedule, {passive: true});
  observer = new IntersectionObserver(entries => {
    if (current !== generation) return;
    for (const {target, isIntersecting, intersectionRatio} of entries) {
      if (isIntersecting) visible.add(target); else visible.delete(target);
      if (!isIntersecting) target.removeAttribute('data-in-view');
      else if (intersectionRatio >= .12) target.setAttribute('data-in-view','');
    }
    schedule();
  }, {root: pane, threshold: [0, .12]});
  for (const scene of scenes) observer.observe(scene);
  if (!finePointer.matches) return;
  try {
    const {default: Lenis} = await import('./vendor/lenis/lenis-1.3.30.mjs');
    if (current !== generation) return;
    lenis = new Lenis({
      ...(pane ? {wrapper: pane, content: pane, naiveDimensions: true} : {}),
      autoRaf: true, smoothWheel: true, lerp: .18, syncTouch: false,
      respectReducedMotion: true, anchors: false, stopInertiaOnNavigate: true,
      virtualScroll: ({event}) => {
        if (event.type !== 'wheel' || event.shiftKey || event.ctrlKey || document.querySelector('dialog[open], [data-terminal-surface][data-maximized="true"]')) return false;
        // A native jump can precede delivery of its scroll event, especially after restoring keyboard focus.
        if (lenis && lenis.isScrolling !== 'smooth' && Math.abs(lenis.actualScroll - lenis.targetScroll) > 1) lenis.reset();
        return true;
      },
      prevent: node => node instanceof Element && node.matches(nativeSurface),
    });
  } catch {
    // The artwork also follows native page scroll when the optional smoother is unavailable.
  }
}

window.addEventListener('scroll', schedule, {passive: true});
window.addEventListener('resize', schedule, {passive: true});
window.addEventListener('keydown', event => { if (scrollKeys.has(event.key)) resetInertia(); }, true);
document.addEventListener('pointerdown', resetInertia, {capture: true, passive: true});
document.addEventListener('click', resetInertia, true);
document.addEventListener('focusin', resetInertia);
window.addEventListener('popstate', resetInertia);
window.addEventListener('hashchange', resetInertia);
document.addEventListener('visibilitychange', configure);
document.addEventListener('portfolio-footer-ready', configure);
window.addEventListener('pageshow', event => { if (event.persisted) configure(); });
motion.addEventListener('change', configure);
finePointer.addEventListener('change', configure);
document.addEventListener('material-scene-connected', e => {
  if (root.hasAttribute('data-folio-motion')) observer?.observe(e.target);
});
document.addEventListener('material-scene-removed', e => {
  observer?.unobserve(e.detail); visible.delete(e.detail);
});
installMaterials();
void configure();
