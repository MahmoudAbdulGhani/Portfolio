import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import express from 'express';
import { chromium, expect } from '@playwright/test';
import apiEntry from '../api/index.js';
import { prisma } from '../server/src/lib/prisma.js';
import { origin, isFeaturedShare, staticPaths } from '../shared/share-cards.js';
import { projectEntry } from '../shared/share-document.js';
import { caseStudyProjects } from './fixtures/case-study-projects.ts';

test('the compiled case document boots on a new visit and on refresh, using the actual HTTP function', async t => {
  const records=caseStudyProjects.map(p=>({...p,updatedAt:new Date(p.updatedAt)}));
  const restore=[];
  function mock(model,method,fn){const prev=prisma[model][method];prisma[model][method]=fn;restore.push(()=>{prisma[model][method]=prev;});}
  mock('project','findMany',async()=>records);
  mock('project','findFirst',async({where})=>records.find(p=>p.slug===where.slug)??null);
  mock('project','update',async()=>({}));
  mock('profile','findFirst',async()=>({name:'Mahmoud Hussein Abdul Ghani',socials:[],experience:[],focusAreas:[]}));
  mock('siteSection','findMany',async()=>[]);
  t.after(()=>restore.reverse().forEach(f=>f()));

  const host=express();host.use(express.static('dist',{index:false,redirect:false}));
  host.get(staticPaths,(req,res,next)=>req.path==='/'&&isFeaturedShare(req.query.project)?next():res.sendFile(resolve('dist/share-pages',(req.path.slice(1)||'home')+'.html')));
  host.use(apiEntry);
  const server=host.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  t.after(()=>new Promise(r=>server.close(r)));const site='http://127.0.0.1:'+server.address().port;

  const {stdout}=await promisify(execFile)(process.execPath,['scripts/check-deployed-share.mjs',site],{timeout:70_000});
  assert.ok(stdout.includes('read-only share and discovery checks passed ('+records.length+' published projects)'));
  const browser=await chromium.launch(process.env.REVIEW_CHROMIUM?{executablePath:process.env.REVIEW_CHROMIUM}:{});t.after(()=>browser.close());
  for(const width of [390,1440]) await t.test(width+'px direct visit, in-app navigation and document reload',async()=>{
    const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
    try{
      await ctx.route('**/*', r=>new URL(r.request().url()).origin===site?r.continue():r.abort());
      const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      const response=await page.goto(site+'/?project=lobby',{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200);await page.getByRole('link',{name:'Open case study',exact:true}).click();
      await expect(page.locator('.case-heading h1')).toHaveText('Lobby');
      assert.equal((await page.reload({waitUntil:'domcontentloaded'})).status(),200);
      await expect(page.locator('.case-heading h1')).toHaveText('Lobby');
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',origin+'/share-cards/v1/lobby.jpg');
      // Real files are parsed by the browser under the API's normal headers.
      await expect.poll(()=>page.evaluate(css=>Array.from(document.styleSheets).some(s=>s.href?.endsWith(css)&&s.cssRules.length>0),projectEntry.css)).toBe(true);
      assert.equal(await page.locator('script[src="'+projectEntry.js+'"]').count(),1);
      const fresh=await page.goto(site+'/projects/jobpilot-ai',{waitUntil:'domcontentloaded'});
      assert.equal(fresh.status(),200);await expect(page.locator('.case-heading h1')).toHaveText('JobPilot AI');assert.deepEqual(errors,[]);
    }finally{await ctx.close();}
  });
});
