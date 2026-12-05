import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, mkdtemp, rm, access, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import express from 'express';
import sharp from 'sharp';
import { art, origin, staticPaths } from '../shared/share-cards.js';
import { projectEntry } from '../shared/share-document.js';
import { caseStudies } from '../shared/case-study-runtime.js';
import { prepareVercelRoot, writeSharePages } from '../scripts/build-share-pages.mjs';
import { projectShareHandler } from '../server/src/lib/project-share.js';
import apiEntry from '../api/index.js';
import { prisma } from '../server/src/lib/prisma.js';

const root = 'dist', file = p => readFile(join(root,p), 'utf8');
const property = (html, key) => {
  const matches = Array.from(html.matchAll(new RegExp('<meta (?:name|property)="' + key + '" content="([^"]*)"', 'g')), m => m[1]);
  assert.equal(matches.length, 1, key + ' occurs exactly once in the first response');
  return matches[0];
};
async function entryCheck(app, fn) {
  const server = createServer(app); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await fn('http://127.0.0.1:' + server.address().port); }
  finally { await new Promise(resolve => server.close(resolve)); }
}
function appCheck(handler, fn) {
  const app = express();
  app.all(['/projects/:id', '/api/share/:id', '/'], handler);
  return entryCheck(app, fn);
}
const project = slug => ({ slug, name: art[slug].lines.join(' '), github: caseStudies[slug].repository });

test('all public static entries have a single canonical and a complete initial share card; the neutral shell does not', async () => {
  for (const path of staticPaths) {
    const html = await file('share-pages/' + (path.slice(1) || 'home') + '.html');
    assert.equal(property(html,'og:url'), origin + path);
    assert.equal(property(html,'twitter:title'), property(html,'og:title'));
    assert.equal(property(html,'twitter:description'), property(html,'og:description'));
    assert.equal(property(html,'twitter:image'), property(html,'og:image'));
    assert.equal(property(html,'twitter:card'), 'summary_large_image');
    assert.equal(property(html,'robots'),'index, follow');
    assert.match(html, /<script type="module"[^>]*src="\/(?:approved-assets|assets)\//);
    assert.ok(html.includes('<link rel="canonical" href="' + origin + path + '">'));
  }
  const base = await file('share-pages/shell.html');
  assert.equal(property(base,'robots'),'noindex, nofollow');
  assert.doesNotMatch(base,/property="og:|name="twitter:|rel="canonical"/);
});

test('the shipped API queries only public projects; title, canonical and a unique real JPEG agree for all eight readers and featured links', async () => {
  const previous = prisma.project.findFirst, queries = [];
  prisma.project.findFirst = async ({where,select}) => {
    assert.deepEqual(select,{slug:true,name:true,description:true,github:true});
    const {slug} = where; assert.deepEqual(where, {slug,published:true,showOnPortfolio:true}); queries.push(slug);
    return Object.hasOwn(art, slug) ? project(slug) : null;
  };
  try {
    await entryCheck(apiEntry, async host => {
      const images = new Set(), bots = ['LinkedInBot/1.0','Twitterbot/1.0','Mozilla/5.0'];
      for (const slug of Object.keys(art)) {
        const urls = ['/projects/' + slug + '?utm_source=feed&slug=wrong&shareProject=other', '/api?shareProject='+slug];
        if (['jobpilot-ai','lobby','construction-project-management-accounting-system'].includes(slug)) urls.push('/?other=1&project='+slug, '/api/share/'+slug+'?slug=wrong');
        const baselines = new Map();
        for(const path of urls) for(const agent of bots) {
          const res = await fetch(host+path,{headers:{'user-agent':agent}});
          assert.equal(res.status,200); assert.match(res.headers.get('content-type'),/text\/html/);
          const html=await res.text(), url=origin+'/projects/'+slug, src=property(html,'og:image');
          const selection = path.startsWith('/?');
          assert.match(html, /\/approved-assets\//);
          if (selection) assert.match(html, /Featured Collection/);
          else assert.ok(html.includes('<meta name="study-slug" content="'+slug+'"'));
          assert.equal(property(html,'og:title'),art[slug].lines.join(' ')+' | Mahmoud Hussein Abdul Ghani');
          assert.ok(property(html,'og:description').length>35);
          assert.equal(property(html,'og:description'),property(html,'twitter:description'));
          assert.equal(property(html,'og:type'),'article'); assert.equal(property(html,'og:url'),url);
          assert.ok(html.includes('<link rel="canonical" href="'+url+'">'));
          assert.equal(src,origin+'/share-cards/v1/'+slug+'.jpg');
          assert.equal(property(html,'twitter:image'),src); assert.equal(property(html,'og:image:type'),'image/jpeg');
          assert.equal(property(html,'og:image:width'),'1200'); assert.equal(property(html,'og:image:height'),'630');
          assert.equal(property(html,'og:image:alt'),property(html,'twitter:image:alt'));
          assert.ok(property(html,'og:image:alt').length>24); images.add(src);
          if(baselines.has(selection)) assert.equal(html,baselines.get(selection));
          else baselines.set(selection,html);
        }
      }
      assert.equal(images.size,8); assert.equal(new Set(queries).size,8);
      for(const path of ['/projects/lobby','/?project=lobby','/api?shareProject=lobby']) {
        const head=await fetch(host+path,{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
      }
      const ignored=await fetch(host+'/api/health?shareProject=lobby');assert.equal((await ignored.json()).ok,true);
      const missing=await fetch(host+'/projects/missing');assert.equal(missing.status,404);
      assert.doesNotMatch(await missing.text(),/Cannot GET|property="og:|twitter:image/);
    });
  }finally{prisma.project.findFirst=previous;}
  for(const name of ['collection', ...Object.keys(art)]) {
    const jpg=await readFile(join(root,'share-cards/v1',name+'.jpg'));
    const meta=await sharp(jpg).metadata();assert.equal(meta.format,'jpeg');
    assert.deepEqual([meta.width,meta.height],[1200,630]);assert.ok(jpg.length<300000);
    await sharp(jpg).resize(90).raw().toBuffer();
  }
});

test('unpublished/missing, malformed and unavailable projects never return another card or a cacheable error', async()=>{
  const visited=[];
  await appCheck(projectShareHandler({lookupTimeoutMs:30,getProject:async slug=>{
    if(slug==='delayed')return new Promise(()=>{});
    visited.push(slug);if(slug==='unavailable')throw new Error('temporarily unavailable');
    if(slug==='unpublished')return {...project('lobby'),published:false};
    if(slug==='hidden')return {...project('lobby'),showOnPortfolio:false};
    return null;
  }}),async host=>{
    for(const [path,status] of [['/projects/does-not-exist',404],['/projects/unpublished',404],['/projects/hidden',404],['/projects/unavailable',503],['/projects/delayed',503],['/?slug=bad!slug',404]]){
      const res=await fetch(host+path),body=await res.text();assert.equal(res.status,status);
      assert.equal(res.headers.get('cache-control'),'no-store');assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow');
      assert.doesNotMatch(body,/property="og:|name="twitter:|rel="canonical"/);assert.ok(body.includes(projectEntry.js));
    }
    const post=await fetch(host+'/projects/lobby',{method:'POST'});assert.equal(post.status,405);
    assert.deepEqual(visited,['does-not-exist','unpublished','hidden','unavailable']);
  });
});

test('a newly published project gets its CMS identity and safe generic artwork; unrelated replacements do not inherit the original case',async()=>{
  await appCheck(projectShareHandler({getProject:async slug=>({slug,name:'A & B <demo>',description:'Use "simple" controls & review.',github:null})}),async host=>{
    for(const slug of ['new-project','lobby']){
      const r=await fetch(host+'/projects/'+slug);assert.equal(r.status,200);const html=await r.text();
      assert.equal(property(html,'og:title'),'A &amp; B &lt;demo&gt; | Mahmoud Hussein Abdul Ghani');
      assert.equal(property(html,'og:description'),'Use &quot;simple&quot; controls &amp; review.');
      assert.equal(property(html,'og:image'),origin+'/share-cards/v1/collection.jpg');assert.doesNotMatch(html,/<demo>/);
    }
  });
});

test('the build ships both deployable app entries beside their relative chunks and routes documents to the actual API function', async()=>{
  const dir=await mkdtemp(join(tmpdir(),'portfolio-share-build-'));
  try{
    await mkdir(join(dir,'share-pages'),{recursive:true});await writeFile(join(dir,'index.html'),await file('share-pages/shell.html'));
    await writeSharePages(dir);assert.equal(await readFile(join(dir,'index.html'),'utf8'),await readFile(join(dir,'share-pages/home.html'),'utf8'));
    await prepareVercelRoot(dir);await assert.rejects(access(join(dir,'index.html')),{code:'ENOENT'});
    await access(join(dir,'share-pages/home.html'));await access(join(dir,'share-pages/shell.html'));
    const conf=JSON.parse(await readFile('vercel.json','utf8')), rules=conf.rewrites, featured=rules.find(r=>r.source==='/'&&r.has);
    assert.equal(conf.buildCommand,'npm run build:vercel');assert.deepEqual(Object.keys(conf.functions),['api/index.js']);
    const shell=await file('share-pages/shell.html');
    for(const [ext,reference] of Object.entries(projectEntry)){
      const original=shell.match(new RegExp('/assets/index-[A-Za-z0-9_-]+\\.'+ext+'(?=")'))?.[0];assert.ok(original);
      assert.deepEqual(await readFile(join(root,reference)),await readFile(join(root,original)));
    }
    const q=new RegExp('^(?:'+featured.has[0].value+')$');assert.equal(featured.has[0].key,'project');
    for(const slug of Object.keys(art))assert.equal(q.test(slug),['jobpilot-ai','lobby','construction-project-management-accounting-system'].includes(slug));
    assert.equal(featured.destination,'/api?shareProject=:featured');assert.ok(rules.indexOf(featured)<rules.findIndex(r=>r.source==='/'&&!r.has));
    assert.ok(rules.some(r=>r.destination==='/api?shareProject=:slug'));assert.equal(rules.at(-1).destination,'/share-pages/shell.html');
    assert.equal(rules.find(r=>r.source==='/sitemap.xml').destination,'/api');
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('public and API discovery routes agree; robots advertises the working sitemap and sitemap includes only public URLs', async()=>{
  const prior=prisma.project.findMany;
  prisma.project.findMany=async ({where})=>{
    assert.deepEqual(where,{published:true,showOnPortfolio:true});
    return Object.keys(art).map(slug=>({slug,updatedAt:new Date('2026-01-01T00:00:00Z')}));
  };
  try{await entryCheck(apiEntry,async host=>{
    const copies=await Promise.all(['/sitemap.xml','/api/sitemap.xml'].map(async p=>{const r=await fetch(host+p);
      assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/application\/xml/);return r.text();}));
    assert.equal(copies[0],copies[1]);
    assert.deepEqual([...copies[0].matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),[...staticPaths,...Object.keys(art).map(s=>'/projects/'+s)].map(p=>origin+p));
    for(const path of ['/robots.txt','/api/robots.txt']){
      const r=await fetch(host+path);assert.equal(r.status,200);
      assert.equal((await r.text()).trim(),(await readFile('public/robots.txt','utf8')).trim());
    }
  });}finally{prisma.project.findMany=prior;}
});
