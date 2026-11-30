import { socialTags } from './share-cards.js';

const start = '<!--share:start-->', end = '<!--share:end-->';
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
