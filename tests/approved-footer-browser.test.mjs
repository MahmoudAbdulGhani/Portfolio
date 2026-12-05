import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from '@playwright/test';

// Start the read-only preview: npm run dev:motion -- --host 127.0.0.1 --port 4173
// No production requests, forms, or assistant submissions are allowed in this test.
const base = new URL(process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173');
const routes = [
  '/', '/projects', '/profile', '/contact', '/job-match', '/cv', '/terminal',
  ...['jobpilot-ai', 'construction-project-management-accounting-system', 'lobby',
    'gamezone-arena', 'unihub', 'full-stack-user-management-system', 'medicare-hub',
    'home-services'].map(slug => '/projects/' + slug),
];

test('approved pages finish inside their footer, with clear links above Ask Portfolio AI', { timeout: 180_000 }, async t => {
  const browser = await chromium.launch(process.env.REVIEW_CHROMIUM ?
    { executablePath: process.env.REVIEW_CHROMIUM, args: ['--no-sandbox'] } : {});
  t.after(() => browser.close());

  for (const width of [320, 390, 540, 541, 768, 1440]) {
    await t.test(`${width}px viewport across all ${routes.length} approved routes`, async () => {
      const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === base.origin &&
          ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
        for (const path of routes) {
          assert.equal((await page.goto(new URL(path, base).href, { waitUntil: 'load' })).status(), 200, path);
          const launcher = page.locator('body > .assistant-pinned');
          const footer = page.locator('footer,.rl-cv-foot').last();
          await launcher.waitFor({ state: 'visible' });
          await footer.waitFor({ state: 'visible' });
          if (path !== '/') {
            await page.waitForFunction(() => {
              const sheet = [...document.styleSheets].find(item => item.href?.includes('/site-assistant.css'));
              return sheet?.cssRules.length > 0;
            });
          }
          await page.evaluate(() => document.fonts.ready);
          const geometry = await footer.evaluate(async node => {
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
            await new Promise(resolve => requestAnimationFrame(resolve));
            const rect = node.getBoundingClientRect();
            const dock = document.querySelector('body > .assistant-dock-background');
            const dockVisible = dock && getComputedStyle(dock).display !== 'none';
            const covered = (dockVisible ? dock : document.querySelector('body > .assistant-pinned')).getBoundingClientRect();
            const obscuredLinks = [...node.querySelectorAll('a,button')].filter(link => {
              const r = link.getBoundingClientRect();
              return r.width && r.height && r.left < covered.right && r.right > covered.left &&
                r.top < covered.bottom && r.bottom > covered.top + 1;
            }).map(link => link.textContent.trim());
            return {
              bottomGap: document.documentElement.scrollHeight - (rect.bottom + window.scrollY),
              bodyPadding: getComputedStyle(document.body).paddingBottom,
              dockVisible,
              obscuredLinks,
            };
          });
          assert.ok(Math.abs(geometry.bottomGap) <= 1, `${path}: footer stops ${geometry.bottomGap}px from page bottom`);
          assert.equal(geometry.bodyPadding, '0px', path + ': no trailing body padding');
          assert.equal(geometry.dockVisible, width <= 540, path + ': dock breakpoint is unchanged');
          assert.deepEqual(geometry.obscuredLinks, [], path + ': footer links are reachable');
        }
      } finally {
        await page.close();
      }
    });
  }
});
