// Rebuild only when the approved cover, font or composition changes.
// Converting the bundled fonts to paths makes the lettering identical on CI.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { openSync } from 'fontkit';
import sharp from 'sharp';
import { art, cardDirectory, cardWidth as width, cardHeight as height } from '../shared/share-cards.js';

const out = join('public', cardDirectory.slice(1));
const paper = '#ecebe3', ink = '#202629', rust = '#a44424', muted = '#505952';
const sans = openSync('node_modules/@fontsource/manrope/files/manrope-latin-500-normal.woff2');
const mono = openSync('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2');

function lettering(font, label, x, y, size, color, maxWidth = Infinity, tracking = 0) {
  const run = font.layout(label), widthUnits = run.positions.reduce((n, p) => n + p.xAdvance, 0);
  const scale = Math.min(size / font.unitsPerEm, (maxWidth - tracking * (run.glyphs.length - 1)) / widthUnits);
  let cursor = 0;
  const paths = run.glyphs.map((glyph, i) => {
    const p = run.positions[i];
    const path = '<path transform="translate(' + (cursor + p.xOffset) + ' ' + p.yOffset + ')" d="' + glyph.path.toSVG() + '"/>';
    cursor += p.xAdvance + tracking / scale;
    return path;
  });
  return '<g fill="' + color + '" transform="translate(' + x + ' ' + y + ') scale(' + scale + ' ' + (-scale) + ')">' + paths.join('') + '</g>';
}
const svg = content => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">' + content + '</svg>');
async function card(slug, lines, caption, illustrations) {
  const home = slug === 'collection', x = 54;
  const titleY = lines.length === 1 ? 316 : 278;
  const overlay = svg([
    '<path d="M54 103H1146 M54 538H1146" stroke="#aaaFA4"/>',
    '<path d="M54 103h48" stroke="' + rust + '" stroke-width="4"/>',
    lettering(mono, 'ENGINEERED LANDSCAPE', x, 75, 24, ink, 470, 1.35),
    lettering(mono, home ? 'PORTFOLIO' : 'CASE STUDY', 1000, 75, 19, muted, 145, 0.4),
    ...lines.map((line, i) => lettering(sans, line, x - 3, titleY + i * 76, home ? 79 : 74, ink, 435, -2.5)),
    lettering(sans, caption, x, lines.length === 1 ? 373 : 409, 29, muted, 460, -.45),
    lettering(mono, home ? 'MAHMOUD HUSSEIN ABDUL GHANI' : 'MAHMOUD ABDUL GHANI', x, 585, 22, ink, 475, .65),
  ].join(''));
  await sharp({ create: { width, height, channels: 3, background: paper } })
    .composite([...illustrations, { input: overlay }]).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(join(out, slug + '.jpg'));
}
await mkdir(out, { recursive: true });
for (const [slug, record] of Object.entries(art)) {
  // Preserve the full 16:10 gallery artwork; no screenshot is cropped into 1.91:1.
  const input = await sharp('public/projects/gallery-covers/' + slug + '.webp').resize(616, 385, { fit: 'contain', background: paper }).png().toBuffer();
  await card(slug, record.lines, record.caption, [{ input, left: 530, top: 128 }]);
}
const installations = [];
for (const [key, left, top, w, h] of [['archive', 530, 251, 179, 220], ['jobpilot', 674, 157, 303, 300], ['lobby', 944, 238, 206, 222]]) {
  const input = await sharp('public/landscape/' + key + '-sculpture.webp').trim({ threshold: 8 })
    .resize(w, h, { fit: 'contain', background: '#00000000' }).png().toBuffer();
  installations.push({ input, left, top });
}
await card('collection', ['Mahmoud', 'Abdul Ghani'], 'Full-stack software engineer', installations);
if (process.argv.includes('--proof')) {
  const tiles = [];
  for (const [i, name] of ['collection', ...Object.keys(art)].entries()) {
    tiles.push({ input: await sharp(join(out, name + '.jpg')).resize(360, 189).png().toBuffer(),
      left: (i % 3) * 370 + 10, top: Math.floor(i / 3) * 199 + 10 });
  }
  await mkdir('docs/design/public-share-cards', { recursive: true });
  await sharp({ create: { width: 1120, height: 607, channels: 3, background: '#d1d0c6' } })
    .composite(tiles).jpeg({ quality: 88, mozjpeg: true }).toFile('docs/design/public-share-cards/review.jpg');
}
console.log('Wrote one Collection card and eight project cards.');
