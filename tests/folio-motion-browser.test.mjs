import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from '@playwright/test';

const base = new URL(process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4198');
const cases = ['jobpilot-ai','construction-project-management-accounting-system','lobby',
  'gamezone-arena','unihub','full-stack-user-management-system','medicare-hub','home-services'];
const routes = ['/', '/projects', '/profile', '/contact', '/job-match', ...cases.map(slug => '/projects/' + slug)];

test('visible motion runs on the approved layouts and never gates content', {timeout:90000}, async t => {
  const executablePath = process.env.REVIEW_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath, args:['--no-sandbox','--disable-dev-shm-usage'] } : {});
  t.after(() => browser.close());
  for (const [width, reduced, js] of [[1440,false,true],[390,false,true],[390,true,true],[390,false,false]]) {
    const page = await browser.newPage({
      viewport:{width,height:880}, hasTouch:width===390, isMobile:width===390, javaScriptEnabled:js,
      reducedMotion:reduced?'reduce':'no-preference',
    });
    await page.route('**/*', route => new URL(route.request().url()).origin===base.origin && route.request().method()==='GET' ? route.continue() : route.abort());
    await page.addInitScript(() => {
      const seen = window.folioSeen = new Set();
      document.addEventListener('animationstart', event => {
        if (event.animationName === 'users-evidence-arrival' && event.target.matches('.users-evidence')) {
          seen.add('users-evidence-arrival');
        }
      }, true);
      new MutationObserver(entries => {
        for (const entry of entries) {
          if (entry.attributeName === 'data-folio-playing') {
            const kind=entry.target.dataset.folioPlaying;
            if (kind) seen.add(kind);
          }
          if (entry.attributeName === 'data-folio-light') seen.add('light');
        }
      }).observe(document,{attributeFilter:['data-folio-light','data-folio-playing'],subtree:true});
    });
    for (const route of js&&!reduced ? routes : ['/', '/projects/jobpilot-ai','/projects/unihub','/projects/full-stack-user-management-system']) {
      const response = await page.goto(new URL(route,base).href,{waitUntil:'load'});
      assert.equal(response.status(),200,route);
      assert.equal(await page.locator('main h1').first().count(),1,route);
      if (js&&!reduced) {
        const desired = route==='/'?'light':'type';
        await page.waitForFunction(flag => window.folioSeen.has(flag), desired);
        if(route.startsWith('/projects/')){
          // The redesigned User Management reader uses its own CSS entrance.
          // Every other reader uses the shared media animation.
          const media = route.endsWith('/full-stack-user-management-system') ? 'users-evidence-arrival' : 'media';
          await page.waitForFunction(flag => window.folioSeen.has(flag), media, { timeout: 7000 });
          await page.evaluate(() => scrollTo(0,document.documentElement.scrollHeight));
          await page.waitForFunction(() => Number(document.documentElement.style.getPropertyValue('--folio-read'))>.5);
        }
      } else if(js) assert.equal(await page.evaluate(()=>window.folioSeen.size),0,route);
      const fit = await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
      assert.ok(fit, route+' '+width+' no horizontal overflow');
    }
    await page.close();
  }
});
