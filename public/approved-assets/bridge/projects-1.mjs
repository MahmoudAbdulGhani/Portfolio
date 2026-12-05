const controls=[...document.querySelectorAll('[data-view-button]')],search=document.querySelector('#project-search'),feature=document.querySelector('.featured-section'),listing=document.querySelector('.listing'),rows=[...listing.querySelectorAll(":scope > .project")],count=document.querySelector('#project-count'),listHead=document.querySelector('#index-heading'),empty=document.querySelector('.empty'),additional=document.querySelector('.additional'),bridge=document.querySelector('.handoff');
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
let view='gallery',prev='';
const viewParams=()=>new URLSearchParams(location.search);
function save(){
 const u=new URL(location.href);
 if(view==='index')u.searchParams.set('view','index');else u.searchParams.delete('view');
 const q=search.value.trim();
 if(q)u.searchParams.set('q',q);else u.searchParams.delete('q');
 try{history.replaceState({...history.state,projectIndex:{y:scrollY}},'',u);}
 catch{}
}
function setFromUrl(){const p=viewParams();view=p.get('view')==='index'?'index':'gallery';search.value=p.get('q')||'';}
function match(row,query){return query.toLowerCase().split(/\s+/).filter(Boolean).every(part=>row.dataset.search.toLowerCase().includes(part));}
function render(animate){
 const q=search.value.trim(), active=Boolean(q),key=view+'|'+q;
 const before=new Map();
 if(animate&&!quiet.matches&&prev!==key)for(const row of rows)if(!row.hidden){const a=row.getBoundingClientRect();before.set(row,a.top);}
 prev=key;
 for(const button of controls)button.setAttribute('aria-pressed',String(button.dataset.viewButton===view));
 listing.dataset.view=view;
 feature.hidden=active||view==='index';
 for(const note of document.querySelectorAll('.pair-heading'))note.hidden=feature.hidden;
 listHead.textContent=active?'Search results':view==='index'?'Project index':'More projects';
 const matching=rows.filter(row=>match(row,q));const showAll=active||view==='index';
 for(const row of rows)row.hidden=!matching.includes(row)||(!showAll&&row.dataset.featured==='true');
 additional.classList.toggle('separated',!feature.hidden);
 const shown=active?matching.length:showAll?rows.length:rows.filter(r=>!r.hidden).length;
 count.textContent=shown+' '+(shown===1?'project':'projects');
 empty.hidden=matching.length!==0;
 if(animate&&!quiet.matches){
  for(const row of rows)if(!row.hidden){
   const old=before.get(row), now=row.getBoundingClientRect().top;
   const dist=old===undefined?7:Math.max(-38,Math.min(38,old-now));
   if(dist||old===undefined)row.animate([{opacity:old===undefined?.64:1,transform:'translateY('+dist+'px)'},{opacity:1,transform:'translateY(0)'}],{duration:185,easing:'cubic-bezier(.2,.74,.3,1)'});
  }
 }
}
setFromUrl();render(false);
try{history.scrollRestoration='manual';}catch{}
function restore(){
 const y=history.state?.projectIndex?.y;
 if(y>0)requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo(0,y)));
}
restore();
for(const button of controls)button.addEventListener('click',()=>{if(view!==button.dataset.viewButton){view=button.dataset.viewButton;render(true);save();}});
search.addEventListener('input',()=>{render(true);save();});
search.addEventListener('keydown',e=>{if(e.key==='Escape'&&search.value){search.value='';render(true);save();}});
empty.querySelector('button').addEventListener('click',()=>{search.value='';render(true);save();search.focus();});
window.addEventListener('pagehide',save);
window.addEventListener('pageshow',e=>{bridge.className='handoff';bridge.hidden=true;if(e.persisted){setFromUrl();render(false);restore();}});
window.addEventListener('popstate',()=>{setFromUrl();render(false);restore();});
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-project-link]');
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
 save();
 if(!a.dataset.featuredLink||quiet.matches||a.origin!==location.origin)return;
 bridge.className='handoff '+a.dataset.accent;
 bridge.querySelector('strong').textContent=a.dataset.projectLink;
 bridge.hidden=false;bridge.classList.add('active');
 // Preserve native navigation and browser Back; do not delay the link.
});

const photo=document.querySelector('.photo-viewer'),photoStage=photo.querySelector('.photo-stage'),photoImage=photoStage.querySelector('img'),zoomButton=photo.querySelector('[data-actual-toggle]');
let photoLink, fitWidth=false;
function photoScale(actual){
 photoStage.toggleAttribute('data-actual',actual);
 zoomButton.setAttribute('aria-pressed',String(actual));
 zoomButton.textContent=actual?(fitWidth?'Fit width':'Fit screen'):'Actual size';
 photoStage.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-preview]');
 if(!a||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||typeof photo.showModal!=='function')return;
 e.preventDefault();photoLink=a;fitWidth=a.dataset.fitWidth==='true';photoStage.toggleAttribute('data-fit-width',fitWidth);
 photo.querySelector('#photo-title').textContent=a.dataset.preview;
 photoImage.alt=a.dataset.preview;photoImage.src=a.href;photoScale(false);photo.showModal();photo.querySelector('[value=close]').focus();
});
zoomButton.addEventListener('click',()=>photoScale(!photoStage.hasAttribute('data-actual')));
photo.addEventListener('close',()=>{photoImage.removeAttribute('src');photoLink?.focus({preventScroll:true});});
if('IntersectionObserver' in window&&!quiet.matches){
 const entering=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting&&!entry.target.hidden){entry.target.classList.add('just-entered');entering.unobserve(entry.target);}
 },{threshold:.15});
 for(const row of rows)entering.observe(row);
}
const desk=document.querySelector('.screen-desk'),switches=[...desk.querySelectorAll('[data-booking-switch]')],screens=[...desk.querySelectorAll('[data-booking-pane]')];
function chooseScreen(key){
 for(const b of switches)b.setAttribute('aria-pressed',String(b.dataset.bookingSwitch===key));
 for(const s of screens){
   const active=s.dataset.bookingPane===key;s.classList.remove('swapped');s.hidden=!active;
   if(active&&!quiet.matches)requestAnimationFrame(()=>{if(!s.hidden)s.classList.add('swapped');});
 }
}
for(const b of switches)b.addEventListener('click',()=>chooseScreen(b.dataset.bookingSwitch));

const homeDevices=document.querySelector('#home-device-views');
if(homeDevices){
 const picks=[...homeDevices.querySelectorAll('[data-device-choice]')];
 const panels=[...homeDevices.querySelectorAll('.zoom-shot')];
 homeDevices.dataset.device='desktop';
 for(const item of picks)item.addEventListener('click',()=>{
   const value=item.dataset.deviceChoice;
   if(homeDevices.dataset.device===value)return;
   homeDevices.dataset.device=value;
   for(const pick of picks)pick.setAttribute('aria-pressed',String(pick===item));
   for(const panel of panels)panel.classList.remove('device-swap');
   const selected=document.getElementById('home-'+value+'-screen');
   if(!quiet.matches)requestAnimationFrame(()=>{if(homeDevices.dataset.device===value)selected.classList.add('device-swap')});
 });
}
