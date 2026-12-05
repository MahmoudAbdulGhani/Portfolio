import {getView,returnUrl} from './search.mjs';
const key='raking-project-directory-v1';const root=new URL('index.html',import.meta.url);
function read(){try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch{return null}}
function save(v){try{sessionStorage.setItem(key,JSON.stringify(v))}catch{}}
const simple=e=>e.button===0&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey;
export function remember(e,card,state){if(!simple(e)||!card)return;const data={slug:card.dataset.project,mode:state.mode,q:state.q,top:card.getBoundingClientRect().top,y:scrollY,width:document.documentElement.clientWidth,at:Date.now()};save(data);try{history.replaceState({...history.state,projectReturn:data},'')}catch{}}
export function restore(state){const hash=location.hash.startsWith('#work-')?location.hash.slice(6):'';const hist=history.state?.projectReturn;const saved=hash?read():hist,slug=hash||hist?.slug;if(!slug)return;const target=document.getElementById('work-'+slug);if(!target||target.closest('[hidden]'))return;
 const exact=saved&&saved.slug===slug&&saved.mode===state.mode&&saved.q===state.q&&Math.abs(document.documentElement.clientWidth-saved.width)<4&&Date.now()-saved.at<24*3600*1000;
 const cancel=new AbortController(),guard=()=>!cancel.signal.aborted&&target.isConnected&&target.getClientRects().length;const at=()=>{if(!guard())return;target.focus({preventScroll:true});if(exact){const y=scrollY+target.getBoundingClientRect().top-saved.top;scrollTo({top:Math.max(0,y),behavior:'instant'})}else{target.scrollIntoView({behavior:'instant',block:'center'})}};
 for(const e of ['keydown','pointerdown','wheel','touchstart','popstate','pagehide'])window.addEventListener(e,()=>cancel.abort(),{once:true,passive:true,signal:cancel.signal});at();Promise.resolve(document.fonts?.ready).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{at();cancel.abort()})))}
export function projectBack(slug){return returnUrl(root,slug,getView(location.search)).href}
