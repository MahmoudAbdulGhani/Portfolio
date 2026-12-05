import { readFileSync } from 'node:fs';
import { addProjectDestinations } from './approved-project-actions.js';

const pages = new Set(['home', 'projects', 'profile', 'contact', 'job-match', 'cv', 'terminal']);
const slugs = new Set([
  'jobpilot-ai', 'construction-project-management-accounting-system', 'lobby',
  'gamezone-arena', 'unihub', 'full-stack-user-management-system', 'medicare-hub', 'home-services',
]);
const docs = new Map();

export function approvedDocument(path) {
  const key = path === '/' ? 'home' : path.replace(/^\//, '');
  const slug = key.startsWith('projects/') ? key.slice('projects/'.length) : '';
  const safe = pages.has(key) ? key : slugs.has(slug) ? 'projects--' + slug : null;
  if (!safe) return undefined;
  if (!docs.has(safe)) {
    const source = readFileSync(new URL('../approved-design/' + safe + '.html', import.meta.url), 'utf8');
    const styles = '<link rel="stylesheet" href="/approved-assets/phase2/cursor.css">' +
      (safe.startsWith('projects') ? '<link rel="stylesheet" href="/approved-assets/phase2/project-destinations.css">' : '');
    docs.set(safe, addProjectDestinations(source, safe).replace('</head>', styles + '</head>'));
  }
  return docs.get(safe);
}
