import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from '@playwright/test';

const base = new URL(process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4198');
const job = '/projects/jobpilot-ai';

test('Collection to JobPilot preserves navigation and delivers one visual treatment', { timeout: 60000 }, async t => {
  const executablePath = process.env.REVIEW_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath, args:['--no-sandbox','--disable-dev-shm-usage'] } : {});
  t.after(() => browser.close());
  for (const [name, selector, mobile, reduced, bypass] of [
    ['desktop sculpture', '#tile-job', false, false, false],
    ['phone first tap', '#tile-job', true, false, false],
    ['lower index link', '#index-job', false, false, false],
    ['without compositor opt-in', '#tile-job', false, false, true],
    ['reduced motion', '#tile-job', false, true, false],
    ['direct case link', null, false, false, false],
  ]) {
    const page = await browser.newPage({
      viewport: { width: mobile ? 390 : 1440, height: 900 },
      hasTouch: mobile, isMobile: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference',
    });
    try {
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== base.origin || route.request().method() !== 'GET') return route.abort();
        if (bypass && url.pathname === job && route.request().isNavigationRequest()) {
          const response = await route.fetch();
          const body = await response.text();
          assert.match(body, /<link[^>]+href="\/approved-assets\/portfolio-tools\/passage\.css"[^>]*>/);
          return route.fulfill({ response, body: body.replace(/<link[^>]+href="\/approved-assets\/portfolio-tools\/passage\.css"[^>]*>/, '') });
        }
        return route.continue();
      });
      await page.addInitScript(() => {
        const events = window.passageTestEvents = [];
        window.addEventListener('pagereveal', event => {
          event.viewTransition?.ready.then(() => events.push('native ready'), () => {});
        });
        new MutationObserver(() => {
          if (document.documentElement.dataset.phase2JobPassage === 'in') events.push('named handoff');
        }).observe(document, { attributeFilter: ['data-phase2-job-passage'], subtree: true });
        document.addEventListener('animationstart', event => {
          if (event.animationName === 'phase2-job-arrive') events.push('fallback played');
        }, true);
      });
      const response = await page.goto(new URL(selector ? '/' : job, base).href,
        { waitUntil: mobile ? 'domcontentloaded' : 'load' });
      assert.equal(response.status(), 200);
      if (selector) {
        if (mobile) await page.locator(selector).tap();
        else await page.locator(selector).click();
        await page.waitForURL(new URL(job, base).href);
      }
      await page.waitForTimeout(800);
      const events = await page.evaluate(() => window.passageTestEvents);
      const native = events.includes('named handoff') && events.includes('native ready');
      const fallbacks = events.filter(event => event === 'fallback played').length;
      if (!selector || reduced) assert.ok(!native && fallbacks === 0, name);
      else if (bypass) assert.equal(fallbacks, 1, name);
      else assert.ok((native ? 1 : 0) + fallbacks === 1, name + ': ' + events);
      t.diagnostic(name + ': ' + (native ? 'native handoff' : fallbacks ? 'rendered fallback' : 'no motion'));
      if (selector) {
        await page.goBack({ waitUntil: 'domcontentloaded' });
        assert.equal(new URL(page.url()).pathname, '/');
        assert.equal(await page.evaluate(() => document.documentElement.dataset.phase2JobPassage), undefined);
      }
    } finally { await page.close(); }
  }
});
