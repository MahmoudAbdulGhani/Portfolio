import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium, expect } from '@playwright/test';
import { approvedDocument } from '../shared/approved-documents.js';

const base = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4274';
const footer = html => html.match(/<footer class="folio-footer collection-colophon[^"]*"[^>]*>[\s\S]*?<\/footer>/)?.[0];

test('Projects uses the exact approved Collection contact footer', () => {
  const collection = footer(approvedDocument('/'));
  assert.ok(collection);
  assert.equal(footer(approvedDocument('/projects')), collection);
});

test('Projects contact footer and recruiter path work at phone and desktop widths', { timeout: 65000 }, async t => {
  const browser = await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM || undefined,args:['--no-sandbox']});
  t.after(()=>browser.close());
  for(const width of [320,390,768,1440]) {
    const page = await browser.newPage({viewport:{width,height:850},hasTouch:width<=430,isMobile:width<=430,reducedMotion:'reduce',acceptDownloads:true});
    try {
      await page.goto(base);
      await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Projects',exact:true}).click();
      await expect(page).toHaveURL(/\/projects$/);
      const contact=page.getByRole('contentinfo');
      await expect(contact.getByRole('heading',{name:'Keep in touch.'})).toBeVisible();
      await expect(contact).toHaveCSS('background-color','rgb(25, 33, 43)');
      for(const name of ['Email','LinkedIn','GitHub','Instagram','Profile & CV']) {
        const link=contact.getByRole('link',{name,exact:true});
        await link.click({trial:true});
      }
      await expect(page.getByRole('button',{name:'Ask Portfolio AI',exact:true}).first()).toBeVisible();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await contact.getByRole('link',{name:'Profile & CV',exact:true}).click();
      await expect(page).toHaveURL(/\/profile$/);
      await expect(page.getByRole('link',{name:'Download CV',exact:true})).toBeVisible();
      await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Projects',exact:true}).click();
      await page.getByRole('link',{name:'Read JobPilot AI case study',exact:true}).first().click();
      await expect(page).toHaveURL(/\/projects\/jobpilot-ai/);
      const cv = page.locator('main').getByRole('link',{name:'Profile & CV',exact:true});
      await expect(cv).toBeVisible();
      await cv.click();
      await expect(page).toHaveURL(/\/profile$/);
      const view = page.getByRole('link',{name:'View CV',exact:true});
      await expect(view).toHaveAttribute('href','/cv');
      await view.click();
      await expect(page).toHaveURL(/\/cv$/);
      await expect(page.getByRole('heading',{name:'CV',exact:true})).toBeVisible();
      const pdf = page.getByRole('link',{name:'Open PDF in browser',exact:true});
      await expect(pdf).toHaveAttribute('href','/api/cv.pdf?preview=1');
      if(width===390) {
        const response = await page.request.get(base + '/api/cv.pdf?preview=1');
        assert.equal(response.status(),200);
        assert.equal((await response.body()).subarray(0,5).toString(),'%PDF-');
      }
      t.diagnostic(width+'px: footer links accessible and both paths reach Profile/CV');
    } finally { await page.close(); }
  }
});
