import { access, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticCard, staticPaths } from '../shared/share-cards.js';
import { renderShareDocument } from '../shared/share-document.js';

export async function writeSharePages(dir) {
  const index = join(dir, 'index.html'), shell = await readFile(index, 'utf8'), target = join(dir, 'share-pages');
  await mkdir(target, { recursive: true });
  await writeFile(join(target, 'shell.html'), renderShareDocument(shell, null));
  for (const path of staticPaths) {
    const html = renderShareDocument(shell, staticCard(path));
    await writeFile(join(target, (path.slice(1) || 'home') + '.html'), html);
    if (path === '/') await writeFile(index, html);
  }
}

// Use Vite's resolved output directory, including for isolated review builds.
export function sharePageArtifacts() {
  return { name: 'public-share-pages', apply: 'build', writeBundle({ dir }) { return writeSharePages(dir); } };
}

export async function prepareVercelRoot(dir) {
  // Vercel serves an on-disk index before conditional root rewrites. Remove it
  // only in the hosting build, after checking both replacement entries exist.
  await Promise.all(['home','shell'].map(name => access(join(dir, 'share-pages', name + '.html'))));
  await unlink(join(dir, 'index.html'));
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--vercel')) {
  await prepareVercelRoot('dist');
}
