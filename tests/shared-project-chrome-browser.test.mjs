import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chromium, expect } from '@playwright/test';
import { approvedDocument } from '../shared/approved-documents.js';
import { addProjectDestinations } from '../shared/approved-project-actions.js';

const base=process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4281';
const featured=['jobpilot-ai','construction-project-management-accounting-system','lobby'];
const all=[...featured,'gamezone-arena','unihub','full-stack-user-management-system','medicare-hub','home-services'];
const routes=['/projects',...all.map(slug=>'/projects/'+slug)];
const footer = html => html.match(/<footer class="folio-footer collection-colophon[^"]*"[^>]*>[\s\S]*?<\/footer>/)?.[0];
const main = html => html.match(/<main\b[\s\S]*?<\/main>/)?.[0];

test('All eight case bodies are unchanged and all nine routes share the approved footer', () => {
  const collectionFooter=footer(approvedDocument('/'));
  assert.ok(collectionFooter);
  for(const route of routes) {
    const key=route.slice(1).replace('/','--');
    const source=readFileSync(new URL('../approved-design/'+key+'.html',import.meta.url),'utf8');
    const output=approvedDocument(route);
    assert.equal(footer(output),collectionFooter,route);
    assert.equal(main(output),main(addProjectDestinations(source,key)),route);
    assert.equal((output.match(/aria-label="Main navigation"/g)||[]).length,1,route);
  }
});

for(const width of [320,390,430,768,1440]){
  test('shared portfolio chrome on all nine routes at '+width+'px',{timeout:60000},async t=>{
    const b=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM || undefined,args:['--no-sandbox']});
    t.after(()=>b.close());
    const p=await b.newPage({viewport:{width,height:850},hasTouch:width<=430,isMobile:width<=430,reducedMotion:'reduce'});
    for(const route of routes){
      const reply=await p.goto(base+route);
      assert.equal(reply.status(),200,route);
      await expect(p.getByRole('heading',{level:1}).first()).toBeVisible();
      const nav=p.getByRole('navigation',{name:'Main navigation',exact:true});
      await expect(nav.getByRole('link',{name:'Projects',exact:true})).toHaveAttribute('aria-current','page');
      for(const [name,href] of [['Collection','/'],['Projects','/projects'],['Profile','/profile'],['Contact','/contact'],['AI Job Match','/job-match']]){
        const link=nav.getByRole('link',{name,exact:true});
        await expect(link).toHaveAttribute('href',href);
        const bounds=await link.boundingBox();
        assert.ok(bounds.x>=0 && bounds.x+bounds.width<=width && bounds.height>=44,route+' '+name);
      }
      await expect(p.locator('body > .collection-masthead')).toHaveCSS('background-image',/rgb\(37, 43, 57\)/);
      const series=p.getByRole('navigation',{name:'Signature case studies'});
      if (featured.includes(route.split('/').at(-1))){
        await expect(series.locator('[aria-current]')).toHaveAttribute('href',route);
        const boxes=await series.getByRole('link').evaluateAll(es=>es.map(a=>({y:a.offsetTop,h:a.getBoundingClientRect().height})));
        assert.equal(new Set(boxes.map(a=>a.y)).size,1,'Switcher stays on one row');
        assert.ok(boxes.every(a=>a.h>=44));
        await expect(p.getByRole('navigation',{name:'Return from case study'}).getByRole('link',{name:'Back to Projects'})).toHaveAttribute('href',/\/projects#spot-/);
      } else await expect(series).toHaveCount(0);
      const contact=p.getByRole('contentinfo');
      await expect(contact.getByRole('heading',{name:'Keep in touch.'})).toBeVisible();
      await expect(contact).toHaveCSS('background-color','rgb(25, 33, 43)');
      for(const n of ['Email','LinkedIn','GitHub','Instagram','Profile & CV']){
        const link=contact.getByRole('link',{name:n,exact:true});
        await link.click({trial:true});
      }
      await expect(p.getByRole('button',{name:'Ask Portfolio AI',exact:true}).first()).toBeVisible();
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route);
    }
    if(width===390){
      await p.goto(base+'/projects/jobpilot-ai');
      const switcher=p.getByRole('navigation',{name:'Signature case studies'});
      await switcher.getByRole('link',{name:'Cedar Construction',exact:true}).tap();
      await expect(p).toHaveURL(/\/projects\/construction-project-management-accounting-system$/);
      await switcher.getByRole('link',{name:'Lobby',exact:true}).tap();
      await expect(p).toHaveURL(/\/projects\/lobby$/);
      await p.getByRole('navigation',{name:'Return from case study'}).getByRole('link',{name:'Back to Projects'}).tap();
      await expect(p).toHaveURL(/\/projects#spot-lobby$/);
    }
  });
}
