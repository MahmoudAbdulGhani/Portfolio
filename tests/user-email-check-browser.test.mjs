import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium, expect } from '@playwright/test';
const base = new URL(process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4240');
const study='/projects/full-stack-user-management-system#email-check';

test('email demo matches case variants without making an API request', { timeout:60000 }, async t=>{
  const executablePath=process.env.REVIEW_CHROMIUM;
  const browser=await chromium.launch(executablePath?{executablePath,args:['--no-sandbox','--disable-dev-shm-usage']}:{});
  t.after(()=>browser.close());
  for (const [width, touch, reduce] of [[1440,false,false],[320,true,false],[390,true,true]]) {
    const page=await browser.newPage({viewport:{width,height:850},isMobile:touch,hasTouch:touch,reducedMotion:reduce?'reduce':'no-preference'});
    try {
      const requests=[];
      await page.route('**/*',r=>{
        const req=r.request(), u=new URL(req.url());
        if(u.origin!==base.origin || req.method()!=='GET' || u.pathname.startsWith('/api/')){
          requests.push([req.method(),u.pathname]);return r.abort();
        }
        return r.continue();
      });
      await page.goto(new URL(study,base).href);
      const panel=page.locator('[data-email-panel]');
      await expect(panel).toBeVisible();
      await expect(page.getByRole('link',{name:'View the registration tests'})).toHaveAttribute('href',/a71660b197e3aaf2aa7223318b12d7f430474205\/backend\/tests\/test_register\.py#L42-L86$/);
      const title=page.getByRole('heading',{name:'Why didn’t this create a second account?'});
      await expect(title).toBeVisible();
      const first=panel.getByRole('button',{name:'Sam@example.com',exact:true});
      const second=panel.getByRole('button',{name:'sam@example.com',exact:true});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(touch)await first.tap(); else{await first.focus();await page.keyboard.press('Enter');await expect(first).toBeFocused();}
      await expect(panel.locator('[data-email-received]')).toHaveText('Sam@example.com');
      await expect(panel.locator('[data-email-normalized]')).toHaveText('sam@example.com');
      await expect(panel.getByRole('status')).toContainText('201 Created');
      if (reduce) assert.equal(await panel.locator('[data-email-code]').evaluate(el=>el.getAnimations().length),0);
      if(touch)await second.tap();else await second.click();
      await expect(panel.getByRole('status')).toContainText('409 Conflict');
      await expect(panel.locator('[data-email-rows]')).toHaveText('1');
      assert.deepEqual(requests,[]);
      await panel.getByRole('button',{name:'Reset demo'}).click();
      await expect(panel.locator('[data-email-rows]')).toHaveText('0');
      await second.click();
      await expect(panel.getByRole('status')).toContainText('201 Created');
      await first.click();
      await expect(panel.getByRole('status')).toContainText('409 Conflict');
      await page.reload();
      await expect(panel.locator('[data-email-rows]')).toHaveText('0');
      t.diagnostic(width+'px: both case orders, reset and reload pass');
    } finally { await page.close(); }
  }
  const noJS=await browser.newPage({javaScriptEnabled:false});
  try {
    await noJS.goto(new URL(study,base).href);
    await expect(noJS.locator('[data-email-static]')).toContainText('409 Conflict');
    await expect(noJS.locator('[data-email-panel]')).toBeHidden();
  } finally { await noJS.close(); }
});
