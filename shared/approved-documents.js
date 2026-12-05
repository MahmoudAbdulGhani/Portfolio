import { readFileSync } from 'node:fs';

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
  if (!docs.has(safe)) docs.set(safe, readFileSync(new URL('../approved-design/' + safe + '.html', import.meta.url), 'utf8'));
  return docs.get(safe);
}
