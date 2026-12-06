import { readFileSync } from 'node:fs';
import { addProjectDestinations } from './approved-project-actions.js';

const pages = new Set(['home', 'projects', 'profile', 'contact', 'job-match', 'cv', 'terminal']);
const slugs = new Set([
  'jobpilot-ai', 'construction-project-management-accounting-system', 'lobby',
  'gamezone-arena', 'unihub', 'full-stack-user-management-system', 'medicare-hub', 'home-services',
]);
const docs = new Map();
const projectsFooter = '<footer class="foot"><div class="wrap foot-inner"><a href="/">Back to Collection</a></div></footer>';

function addProjectsContactFooter(source) {
  const collection = readFileSync(new URL('../approved-design/home.html', import.meta.url), 'utf8');
  const contact = collection.match(/<footer class="folio-footer collection-colophon[^"]*"[^>]*>[\s\S]*?<\/footer>/)?.[0];
  if (!contact || !source.includes(projectsFooter)) throw new Error('Missing approved Projects or Collection footer');
  return source.replace(projectsFooter, () => contact);
}

export function approvedDocument(path) {
  const key = path === '/' ? 'home' : path.replace(/^\//, '');
  const slug = key.startsWith('projects/') ? key.slice('projects/'.length) : '';
  const safe = pages.has(key) ? key : slugs.has(slug) ? 'projects--' + slug : null;
  if (!safe) return undefined;
  if (!docs.has(safe)) {
    const source = readFileSync(new URL('../approved-design/' + safe + '.html', import.meta.url), 'utf8');
    const styles = '<link rel="stylesheet" href="/approved-assets/phase2/cursor.css">' +
      (safe.startsWith('projects') ? '<link rel="stylesheet" href="/approved-assets/phase2/project-destinations.css">' : '');
    const hasMotion = safe !== 'cv' && safe !== 'terminal';
    const motionAssets = hasMotion ? '<link rel="stylesheet" href="/approved-assets/motion/folio.css">' +
      '<script type="module" src="/approved-assets/motion/folio.mjs"></script>' : '';
    const page = safe === 'projects' ? addProjectsContactFooter(source) : source;
    const contactStyles = safe === 'projects' ? '<link rel="stylesheet" href="/approved-assets/motion/user-study-shell.css">' : '';
    const compiled = addProjectDestinations(page, safe).replace('</head>', styles + motionAssets + contactStyles + '</head>');
    const reader = slug ? '<div class="folio-reading-trace" aria-hidden="true"></div>' : '';
    docs.set(safe, hasMotion ? compiled
      .replace(/<html(?=[ >])/, '<html data-folio="' + (slug || safe) + '"')
      .replace(/<body[^>]*>/, tag => tag + reader) : compiled);
  }
  return docs.get(safe);
}
