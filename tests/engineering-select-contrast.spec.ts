import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { caseImage } from './fixtures/case-image';
import { caseStudyProjects } from './fixtures/case-study-projects';

test.use({ reducedMotion: 'reduce', colorScheme: 'dark' });

// WebKit can report the paper CSS background while painting a dark native widget.
// Measure the short selected label against blank fill on the same scanline.
async function paintedContrast(png: Buffer) {
  const { data, info: { width, height, channels } } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  function linear(byte: number) {
    const v = byte / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }
  function luminance(x: number, y: number) {
    const i = (y * width + x) * channels;
    return 0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2]);
  }
  const contrasts: number[] = [];
  for (let y = Math.floor(height * 0.3); y < height * 0.7; y++) {
    const fill = luminance(Math.floor(width * 0.75), y);
    // Exclude the border, focus ring and native arrow. Only the value is in this area.
    for (let x = 8; x < width * 0.5; x++) {
      const ink = luminance(x, y);
      contrasts.push((Math.max(ink, fill) + 0.05) / (Math.min(ink, fill) + 0.05));
    }
  }
  // Require at least five glyph pixels; a single antialiasing artefact cannot pass.
  return contrasts.sort((a, b) => b - a)[4];
}

test.beforeEach(async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 320, height: 760 });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const project = caseStudyProjects.find(p => path === '/api/projects/' + p.slug);
    const data = path === '/api/projects' ? caseStudyProjects : path === '/api/profile' ? {} : project ?? [];
    return route.fulfill({ json: data });
  });
  await page.route('https://screens.example.test/**', async route =>
    route.fulfill({ contentType: 'image/png', body: await caseImage(route.request().url()) }));
});

for (const [slug, anchor, label, value] of [
  ['construction-project-management-accounting-system', 'cedar-engineering', 'Average phase progress', '75'],
  ['lobby', 'lobby-engineering', 'Fictional participant', 'mira'],
]) {
  for (const [entry, path] of [['Collection', '/?project=' + slug + '#' + anchor], ['reader', '/projects/' + slug + '#engineering']]) {
    test(entry + ': the selected ' + label.toLowerCase() + ' is readable', async ({ page }, testInfo) => {
      await page.goto(path);
      const select = page.getByRole('combobox', { name: label, exact: true });
      await select.selectOption(value);
      await expect(select).toHaveValue(value);
      await page.evaluate(() => document.fonts.ready);
      const image = await select.screenshot({ scale: 'css' });
      const ratio = await paintedContrast(image);
      if (ratio < 4.5) await testInfo.attach('closed-select', { body: image, contentType: 'image/png' });
      expect(ratio, label + ': contrast of the painted value').toBeGreaterThanOrEqual(4.5);
    });
  }
}
