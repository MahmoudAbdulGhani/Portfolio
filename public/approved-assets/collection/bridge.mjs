// Only a short-lived same-origin request from this Collection can start a photographed cut.
// Direct links and reloads open the requested content immediately. No network state or user data.
const key='raking-featured-path-v1',backKey=key+'-return';
const get=k=>{try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch{return null}};
const set=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}};
const drop=k=>{try{sessionStorage.removeItem(k)}catch{}};
export const plain=e=>e.button===0&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey;
export function noteDeparture(project,link,img){const r=img?.getBoundingClientRect();const b={project,id:link.id?.startsWith('hit-')?'tile-'+project:link.id||'tile-'+project,y:scrollY,relativeTop:r?.top??0,screenWidth:document.documentElement.clientWidth,art:!!link.closest('.scene-inner'),at:Date.now()};set(key,b);set(backKey,b)}
export function takeArrival(project){const m=get(key);drop(key);return location.hash==='#preview'&&m?.project===project&&m.art&&Math.abs(Date.now()-m.at)<6500&&Math.abs(document.documentElement.clientWidth-m.screenWidth)<4?m:null}
export function restoreGallery(){const b=get(backKey);if(!b||Date.now()-b.at>86400000)return;drop(backKey);const el=document.getElementById(b.id)||document.getElementById('tile-'+b.project);if(!el)return;const same=Math.abs(document.documentElement.clientWidth-b.screenWidth)<4;
 const apply=()=>{if(!el.getClientRects().length)return;el.focus({preventScroll:true});if(same)scrollTo({top:b.y,behavior:'instant'});else el.scrollIntoView({block:'center',behavior:'instant'})};
 apply();const guard=new AbortController();for(const k of ['pointerdown','wheel','keydown','touchstart','pagehide','popstate'])window.addEventListener(k,()=>guard.abort(),{once:true,passive:true,signal:guard.signal});
 // On a fresh document the pre-font page may be shorter than the remembered scroll position.
 Promise.resolve(document.fonts?.ready).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!guard.signal.aborted&&el.getClientRects().length)apply();guard.abort()})))}
export function alignArriving(m,img){if(!m||!img)return;scrollTo({top:Math.max(0,scrollY+img.getBoundingClientRect().top-m.relativeTop),behavior:'instant'})}
