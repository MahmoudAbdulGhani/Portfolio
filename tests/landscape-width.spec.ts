import { expect, test, type Page } from '@playwright/test';
import { caseImage } from './fixtures/case-image';
import { caseStudyProjects } from './fixtures/case-study-projects';

test.use({ viewport: { width: 320, height: 760 }, reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/profile') return route.fulfill({
      json: { name: 'Test owner', phone: '+1 202 555 0140', email: 'owner@example.test', socials: [], experience: [] },
    });
    if (path === '/api/site-content') return route.fulfill({
      json: [{ key: 'contact', heading: 'Contact', content: { formHeading: 'Send a message' } }],
    });
    if (path === '/api/projects') return route.fulfill({ json: caseStudyProjects });
    const project = caseStudyProjects.find(p => path === '/api/projects/' + p.slug);
    return route.fulfill({ json: project ?? [] });
  });
  await page.route('https://screens.example.test/**', async route =>
    route.fulfill({ contentType: 'image/png', body: await caseImage(route.request().url()) }));
});

async function expectNoSidewaysScroll(page: Page) {
  const sizes = await page.locator('.landscape').evaluate(async shell => {
    const root = document.documentElement;
    const available = root.clientWidth;
    const right = shell.getBoundingClientRect().right;
    window.scrollTo({ left: 500, behavior: 'instant' });
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    const travel = window.scrollX;
    window.scrollTo({ left: 0, behavior: 'instant' });
    return { available, pageWidth: root.scrollWidth, visual: window.visualViewport!.width, right, travel };
  });
  expect(sizes, 'the page must fit even when a scrollbar takes space').toEqual({
    available: sizes.available, pageWidth: sizes.available, visual: sizes.available, right: sizes.available, travel: 0,
  });
  return sizes.available;
}

for (const [name, path, ready] of [
  ['Cedar', '/projects/construction-project-management-accounting-system', '.cedar-contract'],
  ['Lobby', '/projects/lobby', '.lobby-boundary'],
  ['Contact', '/contact', '.contact-form'],
]) {
  test(name + ' fits the usable viewport without sideways travel', async ({ page, isMobile }) => {
    await page.goto(path);
    await expect(page.locator(ready)).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const available = await expectNoSidewaysScroll(page);
    if (isMobile) {
      // Mobile WebKit can pan an untouched page even when scrollWidth equals
      // clientWidth. Check the actual visible viewport at ordinary scale too.
      await page.setViewportSize({ width: 390, height: 760 });
      await expectNoSidewaysScroll(page);
    } else if (available === 320) {
      // Overlay scrollbars leave all 320px usable; exercise the classic case's
      // 310px reading width too, without overriding the component or hiding overflow.
      await page.setViewportSize({ width: 310, height: 760 });
      expect(await expectNoSidewaysScroll(page)).toBeLessThan(320);
    }
    if (path === '/contact') {
      const send = page.getByRole('button', { name: 'Send message', exact: true });
      await send.scrollIntoViewIfNeeded();
      await expect(send).toBeInViewport();
    }
  });
}
