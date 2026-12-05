// Search terms come only from the case's real title, discipline, and recorded stack.
export const cleanQuery=v=>String(v??'').slice(0,100);
export function normal(v){return String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z\d]+/g,' ').trim().replace(/\s+/g,' ')}
const tokens=v=>normal(v).split(' ').filter(Boolean);
export function indexProject(p){const words=normal([p.title,p.sourceName,p.field,p.slug,...p.stack].join(' '));const joined=[p.title,p.sourceName,p.field,...p.stack].map(s=>normal(s).replaceAll(' ','')).join(' ');return {p,words,joined,tags:p.stack.map(value=>({value,spaced:normal(value),compact:normal(value).replaceAll(' ','')}))}}
export function filterProjects(index,q){const wanted=tokens(q);if(!wanted.length)return index.map(({p})=>({slug:p.slug,match:[]}));return index.filter(x=>wanted.every(t=>x.words.includes(t)||x.joined.includes(t))).map(x=>({slug:x.p.slug,match:x.tags.filter(t=>wanted.some(w=>t.spaced.includes(w)||t.compact.includes(w))).map(t=>t.value)}))}
export function getView(search=''){const p=search instanceof URLSearchParams?search:new URLSearchParams(search);const m=p.get('view')??p.get('mode')??'';return{mode:m.toLowerCase()==='index'?'index':'gallery',q:cleanQuery(p.get('q'))}}
export function setView(url,state){const u=new URL(url);u.searchParams.delete('mode');if(state.mode==='index')u.searchParams.set('view','index');else u.searchParams.delete('view');if(state.q)u.searchParams.set('q',cleanQuery(state.q));else u.searchParams.delete('q');return u}
export function caseUrl(base,reader,state,featured){const u=setView(new URL(reader,base),state);u.searchParams.set('from','projects');if(featured)u.hash='reader';return u}
export function returnUrl(base,slug,state){const u=setView(new URL(base),state);u.hash='work-'+slug;return u}
