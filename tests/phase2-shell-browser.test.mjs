import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from '@playwright/test';
const base = new URL(process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4192');
const routes = ['/', '/projects', '/profile', '/contact', '/job-match',
  '/projects/jobpilot-ai', '/projects/lobby', '/projects/unihub', '/projects/full-stack-user-management-system'];
const custom = /approved-assets\/assets\/cursors/;
test('desktop shares one cursor and phone has no cursor override', { timeout: 80_000 }, async t => {
  const browser = await chromium.launch(process.env.REVIEW_CHROMIUM ? {executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']} : {});
  t.after(() => browser.close());
  for (const options of [{viewport:{width:1440,height:850}}, {viewport:{width:390,height:850},hasTouch:true,isMobile:true}]) {
    const page = await browser.newPage(options);
    await page.route('**/*', route => new URL(route.request().url()).origin === base.origin && route.request().method() === 'GET' ? route.continue() : route.abort());
    try {
      for (const path of routes) {
        assert.equal((await page.goto(new URL(path,base).href, {waitUntil:'load'})).status(),200,path);
        const state = await page.evaluate(() => {
          const main = document.querySelector('main');
          const header = document.querySelector('header a');
          const text = main?.querySelector('textarea,input[type="search"],input[type="text"]');
          return { width:innerWidth, wide:document.documentElement.scrollWidth, cursor:getComputedStyle(document.body).cursor,
            nav:header && getComputedStyle(header).cursor, text:text && getComputedStyle(text).cursor };
        });
        assert.ok(state.wide <= state.width + 1, path + ' no horizontal overflow');
        if (options.hasTouch) assert.doesNotMatch(state.cursor+state.nav,custom,path);
        else {
          assert.match(state.cursor,custom,path);
          if (state.nav) assert.match(state.nav, /copper-ring/,path);
          if (state.text) assert.equal(state.text,'text',path);
        }
      }
      await page.goto(new URL('/projects',base).href, {waitUntil:'load'});
      for (const [name, href] of [['Project website: JobPilot AI','https://jobpilot-ai-omega.vercel.app/'],
        ['Live demo: GameZone Arena','https://gaming-arena-reservation-system.vercel.app/'],
        ['Open sign-in: UniHub','https://university-management-system-three-fawn.vercel.app/login'],
        ['Open app: User Management','https://fastapi-user-management.vercel.app/'],
        ['View Cedar Construction walkthrough','/projects/construction-project-management-accounting-system#record']]) {
        const link = page.getByRole('link',{name,exact:true}).filter({visible:true});
        assert.equal(await link.count(),1,name);
        assert.equal(await link.getAttribute('href'),href);
        assert.equal(await link.evaluate(el=>el.closest('a')===el && !el.parentElement.closest('a')),true);
      }
      if (process.env.PHASE2_CAPTURES) await page.screenshot({path:process.env.PHASE2_CAPTURES+'/projects-'+options.viewport.width+'.png'});
    } finally { await page.close(); }
  }
});
