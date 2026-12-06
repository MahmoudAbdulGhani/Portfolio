import { readFileSync } from 'node:fs';
import { addProjectDestinations } from './approved-project-actions.js';

const pages = new Set(['home', 'projects', 'profile', 'contact', 'job-match', 'cv', 'terminal']);
const slugs = new Set([
  'jobpilot-ai', 'construction-project-management-accounting-system', 'lobby',
  'gamezone-arena', 'unihub', 'full-stack-user-management-system', 'medicare-hub', 'home-services',
]);
const docs = new Map();
let collectionChrome;
const signatureHeader = /<header class="head">[\s\S]*?<\/header>/;
const signatureFooter = /<footer class="head">([\s\S]*?)<\/footer>/;
const projectHeader = /<header(?: class="(?:mast|portfolio-header collection-masthead)")?>[\s\S]*?<\/header>/;
const projectFooter = /<footer class="(?:foot|folio-footer[^"]*)"[^>]*>[\s\S]*?<\/footer>/;

function approvedProjectChrome() {
  if (collectionChrome) return collectionChrome;
  const source = readFileSync(new URL('../approved-design/home.html', import.meta.url), 'utf8');
  const masthead = source.match(/<header class="portfolio-header collection-masthead">[\s\S]*?<\/header>/)?.[0];
  const footer = source.match(/<footer class="folio-footer collection-colophon[^"]*"[^>]*>[\s\S]*?<\/footer>/)?.[0];
  if (!masthead || !footer) throw new Error('Missing the approved Collection navigation or contact footer');
  const header = masthead.replaceAll('href="#collection" data-to="collection"', 'href="/"')
    .replace(' class="current" aria-current="location"', '')
    .replace('<a href="/projects">Projects', '<a href="/projects" aria-current="page">Projects');
  collectionChrome = { header, footer };
  return collectionChrome;
}

function addProjectChrome(source, key) {
  const { header, footer } = approvedProjectChrome();
  if (signatureHeader.test(source)) {
    const switcher = source.match(signatureHeader)?.[0]
      ?.match(/<nav aria-label="Signature case studies">[\s\S]*?<\/nav>/)?.[0];
    const returnLinks = source.match(signatureFooter)?.[1];
    if (!switcher || !returnLinks) throw new Error('Missing the case links on ' + key);
    // Keep the case links below the portfolio nav, rather than replacing it.
    return source.replace(signatureHeader, () => header + '<div class="case-series">' + switcher + '</div>')
      .replace(signatureFooter, () => '<nav class="case-return" aria-label="Return from case study">' +
        returnLinks.replace('class="shell mast"', 'class="case-return-inner"') + '</nav>' + footer);
  }
  if (!projectHeader.test(source) || !projectFooter.test(source)) {
    throw new Error('Missing the project navigation or footer on ' + key);
  }
  return source.replace(projectHeader, () => header).replace(projectFooter, () => footer);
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
    const usesProjectChrome = safe === 'projects' || Boolean(slug);
    const page = usesProjectChrome ? addProjectChrome(source, safe) : source;
    const headerStyle = usesProjectChrome && !page.includes('/approved-assets/assets/portfolio-header.css')
      ? '<link rel="stylesheet" href="/approved-assets/assets/portfolio-header.css">' : '';
    const chromeStyle = usesProjectChrome && !page.includes('/approved-assets/motion/user-study-shell.css')
      ? '<link rel="stylesheet" href="/approved-assets/motion/user-study-shell.css">' : '';
    const compiled = addProjectDestinations(page, safe).replace('</head>',
      styles + motionAssets + headerStyle + chromeStyle + '</head>');
    const reader = slug ? '<div class="folio-reading-trace" aria-hidden="true"></div>' : '';
    docs.set(safe, hasMotion ? compiled
      .replace(/<html(?=[ >])/, '<html data-folio="' + (slug || safe) + '"')
      .replace(/<body[^>]*>/, tag => (usesProjectChrome ? tag.replace('<body', '<body data-project-shell') : tag) + reader) : compiled);
  }
  return docs.get(safe);
}
