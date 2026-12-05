// Optional post-deploy smoke check. Public GET requests only; never calls the
// project-detail API, which counts a view, or any third-party sharing service.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { art, isFeaturedShare, origin, projectCard, socialTags, staticCard, staticPaths } from '../shared/share-cards.js';
import { projectEntry } from '../shared/share-document.js';

const site = new URL(process.argv[2] || origin).origin;
const requireApproved = process.argv.includes('--require-approved');
const decode = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[k]);
const get = (path, agent = 'Portfolio release check') => fetch(new URL(path, site), {
  headers: { 'user-agent': agent }, redirect: 'manual', signal: AbortSignal.timeout(18_000),
});
async function cardAt(path, card, agent) {
  const res = await get(path, agent); assert.equal(res.status, 200, `HTTP ${res.status}`);
  const head = (await res.text()).split('</head>')[0];
  if (requireApproved && (!path.startsWith('/projects/') || Object.hasOwn(art, path.slice('/projects/'.length)))) {
    assert.ok(head.includes('<meta name="portfolio-design" content="approved-motion-color-v72">'), 'Approved design not served');
  }
  const tags = new Map(); const canon = [];
  for (const [tag] of head.matchAll(/<(?:meta|link)\b[^>]*>/gi)) {
    const attrs = Object.fromEntries([...tag.matchAll(/\b([\w:-]+)="([^"]*)"/g)].map(([,k,v]) => [k,decode(v)]));
    if (attrs.rel === 'canonical') canon.push(attrs.href);
    const key = attrs.property || attrs.name;
    if (key) tags.set(key,[...(tags.get(key) || []),attrs.content]);
  }
  assert.deepEqual(canon,[card.url],'canonical');
  for(const [key,value] of Object.entries(socialTags(card))) assert.deepEqual(tags.get(key),[value],key);
}

const publicList = await get('/api/projects');
if (publicList.status !== 200 || !publicList.headers.get('content-type')?.includes('json')) {
  throw new Error(`Cannot verify public project records (HTTP ${publicList.status}). Sign-in protected previews cannot pass an anonymous crawler check.`);
}
const records = await publicList.json(), tasks = [];
const queue = (name, run) => tasks.push({ name, run });
for (const path of staticPaths) queue(path, () => cardAt(path, staticCard(path), 'Twitterbot/1.0'));
for(const path of ['/profile','/projects/lobby']) queue(path+'/',async()=>{
  const r=await get(path+'/');assert.equal(r.status,308,'Expected a permanent redirect');
  assert.equal(new URL(r.headers.get('location'),site).href,site+path,'Redirect must retain the project and host');
});
for (const row of records) {
  const card = projectCard(row); assert.ok(card, 'Published record missing its card');
  const path = '/projects/'+row.slug;
  queue(path, () => cardAt(path, card, 'LinkedInBot/1.0'));
  if(isFeaturedShare(row.slug)) queue('/?project='+row.slug, () => cardAt('/?project='+row.slug, card, 'Twitterbot/1.0'));
}
for (const name of ['collection', ...Object.keys(art)]) {
  const path='/share-cards/v1/'+name+'.jpg';
  queue(path, async () => {
    const res=await get(path); assert.equal(res.status,200); assert.match(res.headers.get('content-type') || '', /image\/jpeg/);
    const bytes=Buffer.from(await res.arrayBuffer()), expected=await readFile(new URL('../public'+path,import.meta.url));
    assert.ok(bytes.equals(expected), 'Live JPEG differs from the approved card');
  });
}
for(const [ext,path] of Object.entries(projectEntry)) queue(path,async()=>{
  const res=await get(path); assert.equal(res.status,200); assert.match(res.headers.get('content-type') || '',ext==='js'?/javascript/:/text\/css/);
  assert.ok((await res.arrayBuffer()).byteLength>0);
});
queue('/robots.txt', async()=>{const r=await get('/robots.txt');assert.equal(r.status,200);assert.ok((await r.text()).includes('Sitemap: '+origin+'/sitemap.xml'));});
queue('/sitemap.xml', async()=>{
  const r=await get('/sitemap.xml');assert.equal(r.status,200);assert.match(r.headers.get('content-type') || '',/xml/);
  const xml=await r.text();for(const p of [...staticPaths,...records.map(x=>'/projects/'+x.slug)]) assert.ok(xml.includes('<loc>'+origin+p+'</loc>'),p);
});
queue('missing project',async()=>{
  const r=await get('/projects/no-such-public-share-test-project');assert.equal(r.status,404);const html=await r.text();
  assert.ok(html.includes('noindex, nofollow') && html.includes('id="root"') && !html.includes('property="og:image"'),'Expected a neutral app document');
});

const failures=[];let next=0;
async function worker(){while(next<tasks.length){const t=tasks[next++];try{await t.run();}catch(e){failures.push(`${t.name}: ${e.message.split('\n')[0]}`);}}}
await Promise.all([worker(),worker(),worker()]);
console.log(`${site}: ${tasks.length-failures.length}/${tasks.length} read-only share and discovery checks passed (${records.length} published projects).`);
for(const failure of failures) console.error(failure);
if(failures.length)process.exitCode=1;
