import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from '@playwright/test';

const base = new URL(process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4212');

test('GameZone checks a sample time without booking or taking payment', { timeout:60000 }, async t => {
  const executablePath = process.env.REVIEW_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath, args:['--no-sandbox','--disable-dev-shm-usage'] } : {});
  t.after(() => browser.close());
  for (const [width,reduced,js] of [[1440,false,true],[320,false,true],[390,true,true],[390,false,false]]) {
    const page = await browser.newPage({ viewport:{width,height:880}, hasTouch:width<500,
      isMobile:width<500, reducedMotion:reduced?'reduce':'no-preference', javaScriptEnabled:js });
    try {
      const requests=[];
      await page.route('**/*', async route => {
        const req=route.request();
        if (new URL(req.url()).origin===base.origin && req.method()==='GET') return route.continue();
        requests.push(req.method());
        return route.abort();
      });
      const response=await page.goto(new URL('/projects/gamezone-arena',base).href,{waitUntil:'load'});
      assert.equal(response.status(),200);
      const demo=page.locator('[data-gz-booking]');
      assert.equal(await demo.getByRole('heading',{name:'Can this session fit?'}).count(),1);
      assert.ok(await page.locator('#engineering').count(),'existing evidence preserved');
      if (!js) {
        assert.ok(await demo.getByText(/Example: 14:30/).isVisible());
        assert.equal(await demo.getByRole('button').count(),0);
        continue;
      }
      await page.locator('[data-gz-board]').waitFor();
      assert.ok(await demo.getByText('Sample data',{exact:true}).isVisible());
      assert.match(await demo.getByRole('status').textContent(),/Choose a start time/);
      const keys=['14:00','14:30','16:00'];
      const buttons=keys.map(name=>demo.getByRole('button',{name,exact:true}));
      const state=demo.getByRole('status');
      requests.length=0;
      if (width<500) await buttons[1].tap();
      else {
        await buttons[1].focus();
        await page.keyboard.press('Enter');
        assert.ok(await buttons[1].evaluate(el=>el===document.activeElement));
      }
      assert.match(await state.textContent(),/Conflict\. 14:30–15:30 overlaps the existing booking from 15:00–15:30/);
      assert.equal(await buttons[1].getAttribute('aria-pressed'),'true');
      assert.equal(await demo.locator('[data-gz-proposal]').evaluate(el=>el.getAnimations().some(a=>a.playState==='running')),!reduced);
      await buttons[2].click();
      assert.match(await state.textContent(),/Available in this sample\. 16:00–17:00/);
      assert.equal(await buttons[1].getAttribute('aria-pressed'),'false');
      assert.equal(await buttons[2].getAttribute('aria-pressed'),'true');
      await buttons[0].click();
      assert.match(await state.textContent(),/Available in this sample\. 14:00–15:00/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(requests.filter(method=>method!=='GET'),[]);
      assert.equal(await page.evaluate(()=>localStorage.getItem('gamezone-booking')),null);
      await page.reload();
      await page.locator('[data-gz-board]').waitFor();
      assert.match(await state.textContent(),/Choose a start time/);
      t.diagnostic(width+'px '+(reduced?'reduced-motion':'motion')+': overlapping slot rejected; both adjoining endpoints available');
    } finally { await page.close(); }
  }
});
