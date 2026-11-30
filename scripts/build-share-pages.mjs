import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticCard, staticPaths } from '../shared/share-cards.js';
import { renderShareDocument } from '../shared/share-document.js';

export async function writeSharePages(dir, vercel = false) {
  const index = join(dir, 'index.html'), shell = await readFile(index, 'utf8'), target = join(dir, 'share-pages');
  await mkdir(target, { recursive: true });
  await writeFile(join(target, 'shell.html'), renderShareDocument(shell, null));
  for (const path of staticPaths) {
    const html = renderShareDocument(shell, staticCard(path));
    await writeFile(join(target, (path.slice(1) || 'home') + '.html'), html);
    if (path === '/' && !vercel) await writeFile(index, html);
  }
  // Vercel gives a physical index.html precedence over conditional root rewrites.
  // Its root routes below serve either home.html or the selected Collection project.
  if (vercel) await unlink(index);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeSharePages('dist', process.argv.includes('--vercel'));
}
