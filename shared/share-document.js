import { socialTags } from './share-cards.js';

const start = '<!--share:start-->', end = '<!--share:end-->';
// The API and the Vite output are separate deployment artifacts. The server can
// render this document without reading dist or fetching the public site.
export const projectEntry = { js: '/assets/project-entry.js', css: '/assets/project-entry.css' };
export const projectShell = `<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><meta name="theme-color" content="#07090f">
${start}${end}
<link rel="stylesheet" crossorigin href="${projectEntry.css}">
<script type="module" crossorigin src="${projectEntry.js}"></script>
</head><body><div id="root"></div></body></html>`;
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
export function renderShareDocument(shell, card) {
  const a = shell.indexOf(start), b = shell.indexOf(end);
  if (a < 0 || b < a) throw new Error('Compiled application shell is missing the share head.');
  const tags = card ? [
    '<title>' + escape(card.title) + '</title>',
    '<meta name="description" content="' + escape(card.description) + '">',
    '<meta name="robots" content="index, follow">',
    '<link rel="canonical" href="' + escape(card.url) + '">',
    ...Object.entries(socialTags(card)).map(([key, value]) => '<meta ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + escape(value) + '">'),
  ] : ['<title>Portfolio</title>', '<meta name="robots" content="noindex, nofollow">'];
  return shell.slice(0, a + start.length) + '\n    ' + tags.join('\n    ') + '\n    ' + shell.slice(b);
}
