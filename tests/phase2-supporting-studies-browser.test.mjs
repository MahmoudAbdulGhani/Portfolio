import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';
import { approvedDocument } from '../shared/approved-documents.js';

const paths = {
  unihub: '/projects/unihub',
  userManagement: '/projects/full-stack-user-management-system',
};
const staticRoot = resolve('public');
let browser;
let server;
let baseUrl = process.env.PLAYWRIGHT_BASE_URL;
const fileTypes = new Map([
  ['.css', 'text/css'], ['.mjs', 'text/javascript'], ['.js', 'text/javascript'],
  ['.svg', 'image/svg+xml'], ['.webp', 'image/webp'], ['.woff2', 'font/woff2'],
]);

// The fixture serves the release's real approved documents at their public paths.
// Set PLAYWRIGHT_BASE_URL to exercise those same paths on an actual deployment.
before(async () => {
  if (!baseUrl) {
    server = createServer(async (request, response) => {
      const path = new URL(request.url, 'http://localhost').pathname;
      const document = approvedDocument(path);
      if (document != null) {
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(document);
        return;
      }
      const asset = resolve(staticRoot, '.' + path);
      if (asset.startsWith(staticRoot + sep) && path.startsWith('/approved-assets/')) {
        try {
          const data = await readFile(asset);
          response.writeHead(200, { 'Content-Type': fileTypes.get(extname(path)) ?? 'application/octet-stream' });
          response.end(data);
          return;
        } catch { /* Not a public asset. */ }
      }
      response.writeHead(404).end();
    });
    await new Promise(resolveListening => server.listen(0, '127.0.0.1', resolveListening));
    baseUrl = 'http://127.0.0.1:' + server.address().port;
  }
  browser = await chromium.launch({ executablePath: process.env.REVIEW_CHROMIUM || undefined, args: ['--no-sandbox'] });
});

after(async () => {
  await browser?.close();
  await new Promise(resolveClose => server ? server.close(resolveClose) : resolveClose());
});

test('UniHub evidence can be opened, advanced by keyboard, and zoomed', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  try {
    await page.goto(baseUrl + paths.unihub);
    await page.getByRole('link', { name: 'Explore the student journey' }).click();
    await expect(page).toHaveURL(/#walkthrough$/);
    await expect(page.getByRole('heading', { name: 'Find the right course.' })).toBeVisible();
    await page.getByRole('tab', { name: 'Courses' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Coursework' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'Coursework' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: 'See which work is due.' })).toBeVisible();
    await page.keyboard.press('End');
    const panel = page.getByRole('tabpanel', { name: 'Grades' });
    await expect(panel.getByRole('heading')).toHaveText('Check the academic record.');
    const link = panel.getByRole('link', { name: /Enlarge screenshot/ });
    await link.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect.poll(() => page.locator('#large-image').evaluate(img => img.naturalWidth)).toBe(960);
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
  } finally {
    await page.close();
  }
});

for (const width of [320, 390, 768]) {
  test('User Management keeps real account evidence usable at ' + width + 'px', async () => {
    const page = await browser.newPage({ viewport: { width, height: 840 }, reducedMotion: 'reduce', hasTouch: true });
    try {
      await page.goto(baseUrl + paths.userManagement);
      await page.getByRole('link', { name: 'Explore the account journey' }).click();
      await page.getByRole('tab', { name: 'Sign-up' }).tap();
      const signUp = page.getByRole('tabpanel', { name: 'Sign-up' });
      await expect(signUp.getByRole('heading')).toHaveText('Keep role selection off the form.');
      await expect.poll(() => signUp.locator('img').evaluate(img => img.naturalWidth)).toBe(960);
      assert.equal(await signUp.evaluate(panel => getComputedStyle(panel).animationName), 'none');
      await page.getByRole('tab', { name: 'Role check' }).tap();
      const roleCheck = page.getByRole('tabpanel', { name: 'Role check' });
      await expect(roleCheck.getByText('Admin action denied')).toBeVisible();
      await expect(roleCheck.getByText('Admin action allowed')).toBeVisible();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      const right = await roleCheck.evaluate(panel => panel.getBoundingClientRect().right);
      assert.ok(right <= width, "the panel stays within the visible viewport");
    } finally {
      await page.close();
    }
  });
}

test('all case evidence remains discoverable without JavaScript', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 840 } });
  try {
    await page.goto(baseUrl + paths.unihub + '#walkthrough');
    await expect(page.getByRole('tablist')).toHaveCount(0);
    for (const title of ['Find the right course.', 'See which work is due.', 'Check the academic record.']) {
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
    }
  } finally {
    await page.close();
  }
});

for (const width of [320, 390, 430]) {
  test('UniHub shows readable evidence before outbound links at ' + width + 'px', async () => {
    const page = await browser.newPage({ viewport:{width,height:850}, hasTouch:true, isMobile:true, reducedMotion:'reduce' });
    try {
      await page.goto(baseUrl + paths.unihub);
      const preview = page.getByRole('link',{name:'Enlarge UniHub student dashboard screenshot'});
      const signIn = page.getByRole('link',{name:'Open sign-in: UniHub',exact:true});
      await expect(preview).toBeVisible();
      await expect(preview.locator('img')).toHaveJSProperty('naturalWidth',776);
      await expect(page.locator('#overview')).toBeHidden();
      const box = await preview.boundingBox(), link = await signIn.boundingBox();
      assert.ok(box.y < 500 && box.y + box.height < link.y, 'evidence before outbound actions');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await preview.tap();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.locator('#large-image')).toHaveJSProperty('naturalWidth',776);
      await page.keyboard.press('Escape');
      await expect(preview).toBeFocused();
    } finally { await page.close(); }
  });
}

test('UniHub opens its actual walkthrough from Projects and has three distinct project screens', async () => {
  const page = await browser.newPage({ viewport:{width:1440,height:900} });
  try {
    await page.goto(baseUrl + '/projects');
    const shortcut = page.getByRole('link',{name:'View UniHub walkthrough',exact:true});
    await expect(shortcut).toHaveAttribute('href','/projects/unihub#walkthrough');
    await shortcut.click();
    await expect(page).toHaveURL(/\/projects\/unihub#walkthrough$/);
    await expect(page.locator('#overview')).toBeVisible();
    await expect(page.locator('.unihub-mobile-evidence')).toBeHidden();
    const assets=await page.locator('#walkthrough article[data-study-panel] img').evaluateAll(els=>els.map(el=>el.getAttribute('src')));
    assert.equal(assets.length,3);
    assert.equal(new Set(assets).size,3);
    await page.getByRole('tab',{name:'Coursework',exact:true}).click();
    const shot=page.getByRole('tabpanel',{name:'Coursework',exact:true}).getByRole('link',{name:/Enlarge screenshot/});
    await expect(shot).toHaveAttribute('href','/approved-assets/phase2/unihub-assignments.webp');
    await shot.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('#large-image')).toHaveJSProperty('naturalWidth',1524);
    await page.keyboard.press('Escape');
    await expect(shot).toBeFocused();
  } finally { await page.close(); }
});

for (const width of [320, 390, 430, 768, 1440]) {
  test('User Management opens with uncropped evidence at ' + width + 'px', async () => {
    const page = await browser.newPage({ viewport:{width,height:850}, reducedMotion:'reduce', hasTouch:width<769 });
    try {
      await page.goto(baseUrl + paths.userManagement);
      await expect(page.getByRole('heading',{level:1})).toHaveText('User Management');
      const screenshot = page.getByRole('link',{name:'Enlarge Public platform statistics'});
      const app = page.getByRole('link',{name:'Open app: User Management',exact:true});
      const img = screenshot.locator('img');
      await expect(img).toHaveJSProperty('naturalWidth',1920);
      const view = await img.boundingBox();
      assert.ok(view.y < 680 && view.width > 230, JSON.stringify(view));
      assert.ok(Math.abs(view.width / view.height - 1920/877) < .015);
      assert.ok(view.y + view.height < (await app.boundingBox()).y);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(width<769) await screenshot.tap(); else await screenshot.click();
      const dialog=page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('#large-image')).toHaveJSProperty('naturalWidth',1920);
      const close=dialog.getByRole('button',{name:'Close',exact:true});
      await expect(close).toBeVisible();
      await close.click();
      await expect(screenshot).toBeFocused();
      await page.getByRole('link',{name:'Try the email check',exact:true}).click();
      await expect(page).toHaveURL(/#email-check$/);
      await expect(page.getByRole('heading',{name:'Why didn’t this create a second account?'})).toBeVisible();
      await expect(page.getByRole('link',{name:'View the PostgreSQL test'})).toHaveAttribute('href', /test_integration_db\.py#L229-L243$/);
    } finally { await page.close(); }
  });
}

for (const width of [320, 390, 768, 1440]) {
  test('User Management keeps the Collection navigation and contact footer at ' + width + 'px', async () => {
    const page = await browser.newPage({ viewport:{width,height:850}, reducedMotion:'reduce', hasTouch:width<769 });
    try {
      await page.goto(baseUrl + paths.userManagement);
      const nav = page.getByRole('navigation',{name:'Main navigation'});
      await expect(nav.getByRole('link',{name:'Projects',exact:true})).toHaveAttribute('aria-current','page');
      await expect(nav.locator('[aria-current]')).toHaveCount(1);
      for (const [name, url] of [['Collection','/'],['Projects','/projects'],['Profile','/profile'],['Contact','/contact'],['AI Job Match','/job-match']]) {
        const link=nav.getByRole('link',{name,exact:true});
        await expect(link).toHaveAttribute('href',url);
        const box=await link.boundingBox();
        assert.ok(box.x>=0 && box.x+box.width<=width && box.height>=44, name + ' fits');
      }
      const header=page.locator('body > .collection-masthead');
      await expect(header).toHaveCSS('background-image',/rgb\(37, 43, 57\)/);
      await expect(header).toHaveCSS('position',width>=901?'sticky':'relative');
      const footer=page.getByRole('contentinfo');
      await expect(footer.getByRole('heading',{name:'Keep in touch.'})).toBeVisible();
      await expect(footer).toHaveCSS("background-color","rgb(25, 33, 43)");
      await expect(footer.getByRole('link',{name:'Email',exact:true})).toHaveAttribute('href',/^mailto:/);
      await expect(footer.getByRole('link',{name:'LinkedIn',exact:true})).toHaveAttribute('href',/^https:\/\/linkedin\.com/);
      for(const name of ['GitHub','Instagram','Profile & CV']) await expect(footer.getByRole('link',{name,exact:true})).toBeVisible();
      await expect(footer.getByRole('link',{name:'Write to me'})).toHaveCount(0);
      const profile = footer.getByRole("link",{name:"Profile & CV",exact:true});
      await profile.scrollIntoViewIfNeeded();
      await profile.click({ trial:true });
      await expect(page.getByRole('button',{name:'Ask Portfolio AI',exact:true}).first()).toBeVisible();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    } finally { await page.close(); }
  });
}
