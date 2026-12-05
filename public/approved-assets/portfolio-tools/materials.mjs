import {sceneContents} from './material-markup.mjs';

const pages = ['/','/projects','/profile','/contact/index.html','/job-match/index.html','/terminal/index.html'];
const travelKey = 'raking-material-passage';
const root = document.documentElement;
const quiet = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
const artwork = {job:'copper', lobby:'ribbon', cedar:'beam'};
let lastLink;

function pageIndex(path) {
  if (path === '/jobpilot/exhibit.html' || path === '/cedar-collection.html' || path.startsWith('/projects/readers/')) return 1;
  return pages.indexOf(path);
}
function rememberJourney(event) {
  if (quiet.matches || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
  const a = event.target instanceof Element && event.target.closest('a[href]');
  if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
  const target = new URL(a.href, location.href);
  const from = pageIndex(location.pathname), to = pageIndex(target.pathname);
  if (target.origin !== location.origin || target.pathname === location.pathname || from < 0 || to < 0) return;
  try { sessionStorage.setItem(travelKey, JSON.stringify({from, to, target:target.pathname, time:Date.now()})); } catch {}
}
function restoreJourney() {
  try {
    const value = sessionStorage.getItem(travelKey);
    if (!value) return;
    sessionStorage.removeItem(travelKey);
    const trip = JSON.parse(value);
    if (quiet.matches || trip.target !== location.pathname || Date.now()-trip.time>18000 ||
        performance.getEntriesByType('navigation')[0]?.type !== 'navigate' ||
        !Number.isInteger(trip.from) || !Number.isInteger(trip.to) || trip.to !== pageIndex(location.pathname)) return;
    root.dataset.materialArrival = trip.from <= trip.to ? 'forward' : 'back';
    root.style.setProperty('--mat-from', (5 + trip.from * 16) + '%');
    root.style.setProperty('--mat-to', (5 + trip.to * 16) + '%');
  } catch {}
}
function mountSeam() {
  const header = document.querySelector('.portfolio-header');
  if (!header || header.querySelector('.mat-seam')) return;
  const seam = document.createElement('span');
  seam.className = 'mat-seam'; seam.setAttribute('aria-hidden','true'); header.append(seam);
}
function chooseStudy(event) {
  const link = event.target instanceof Element && event.target.closest('#index [data-study]');
  if (!link || link === lastLink || (event.type==='pointerover' && event.pointerType === 'touch')) return;
  const scene = document.querySelector('#index portfolio-scene');
  const material = artwork[link.dataset.study];
  if (scene && material) {lastLink=link;scene.dataset.selected=material;}
}

export function installMaterials() {
  restoreJourney();
  document.addEventListener('click', rememberJourney);
  document.addEventListener('pointerover', chooseStudy, {passive:true});
  document.addEventListener('focusin', chooseStudy);
  document.addEventListener('portfolio-footer-ready', mountSeam);
  window.addEventListener('pageshow',e=>{if(e.persisted) root.removeAttribute('data-material-arrival');});
  if (!customElements.get('portfolio-scene')) {
    customElements.define('portfolio-scene', class extends HTMLElement {
      connectedCallback() {
        if (!this.firstElementChild) this.innerHTML = sceneContents(this.dataset.materialEdition);
        this.dataset.scrollArt = 'material';
        this.setAttribute('aria-hidden','true'); this.setAttribute('inert','');
        if (this.dataset.materialEdition==='selector' && !this.dataset.selected) this.dataset.selected='copper';
        this.dispatchEvent(new CustomEvent('material-scene-connected',{bubbles:true}));
        mountSeam();
      }
      disconnectedCallback() { document.dispatchEvent(new CustomEvent('material-scene-removed',{detail:this})); }
    });
  }
  mountSeam();
}
