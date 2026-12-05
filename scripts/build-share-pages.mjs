import { access, copyFile, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticCard, staticPaths } from '../shared/share-cards.js';
import { approvedDocument } from '../shared/approved-documents.js';
import { projectEntry, renderShareDocument } from '../shared/share-document.js';

export async function writeSharePages(dir, { useApproved = false } = {}) {
  const index = join(dir, 'index.html'), shell = await readFile(index, 'utf8'), target = join(dir, 'share-pages');
  await mkdir(target, { recursive: true });
  await writeFile(join(target, 'shell.html'), renderShareDocument(shell, null));
  for (const path of staticPaths) {
    const html = renderShareDocument(useApproved ? approvedDocument(path) ?? shell : shell, staticCard(path));
    await writeFile(join(target, (path.slice(1) || 'home') + '.html'), html);
    if (path === '/') await writeFile(index, html);
  }
  return shell;
}

// Use Vite's resolved output directory, including for isolated review builds.
export function sharePageArtifacts() {
  return { name: 'public-share-pages', apply: 'build', async writeBundle({ dir }) {
    const shell = await writeSharePages(dir);
    // Keep the aliases beside the hashed originals so relative imports, fonts
    // and lazy chunks resolve identically. No duplicate download on page load.
    const tags = shell.match(/<(?:script|link)\b[^>]*>/g) ?? [];
    for (const [kind, target] of Object.entries(projectEntry)) {
      const matched = tags.filter(tag => kind === 'js' ? /<script\b.*\btype="module"/.test(tag) : /<link\b.*\brel="stylesheet"/.test(tag))
        .map(tag => /\b(?:src|href)="(\/assets\/[^/"?#]+)"/.exec(tag)?.[1]).filter(Boolean);
      if (matched.length !== 1 || !matched[0].endsWith('.' + kind)) throw new Error(`Expected one built application ${kind} entry; got ${matched.join(', ')}`);
      await copyFile(join(dir, matched[0].slice(1)), join(dir, target.slice(1)));
    }
  } };
}

export async function prepareVercelRoot(dir) {
  // Vercel serves an on-disk index before conditional root rewrites. Remove it
  // only in the hosting build, after checking both replacement entries exist.
  await Promise.all(['home','shell'].map(name => access(join(dir, 'share-pages', name + '.html'))));
  await unlink(join(dir, 'index.html'));
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--vercel')) {
  const shell = await readFile(join('dist', 'share-pages', 'shell.html'), 'utf8');
  const target = 'dist';
  await writeFile(join(target, 'index.html'), shell);
  await writeSharePages(target, { useApproved: true });
  await prepareVercelRoot(target);
}
