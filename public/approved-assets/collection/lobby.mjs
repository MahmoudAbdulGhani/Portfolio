import {lobbyReducer,initialLobby} from './lobby-state.mjs';
import {register,strip,beat} from './registration.mjs';
import {plain,noteDeparture,restoreGallery} from './bridge.mjs';
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
const mobile=matchMedia('(max-width:720px), (min-width:721px) and (max-width:900px) and (orientation:portrait)'),rm=matchMedia('(prefers-reduced-motion:reduce)'),fc=matchMedia('(forced-colors:active)');
const reduced=()=>rm.matches||fc.matches||document.hidden;
const portraitArt=()=>mobile.matches&&document.documentElement.dataset.sceneArt!=='wide';
const layer=$('braid-film'),room=$('collection'),preview=$('lobby'),reader=$('reader'),gallery=$('screens'),viewer=$('lb-viewer'),image=$('screen-image'),art=$('ribbons');
if('scrollRestoration' in history)history.scrollRestoration='manual';
const paths=new Set(['collection','lobby','reader','access','index','portfolio-footer']);
const page=r=>r==='access'?'reader':(r==='index'||r==='portfolio-footer')?'collection':r;
let route='collection',model=initialLobby(),selected=0,galleryReady=false,timers=[],fx=[],rev=0,mem={},viewerReturn=null;
const desc=[
 {label:'Guest room entry',name:'guest-access',w:1920,h:873,alt:'Lobby guest entry screen with an invitation code field and separate controls for creating a temporary room.',caption:'Guests enter an invitation code here. Creating a new room is a separate action.'},
 {label:'Share an invitation',name:'share-room',w:1920,h:867,alt:'Lobby’s invitation dialog contains a shareable room link and a QR code.',caption:'The same invitation can be shared as a link or a QR code.'},
 {label:'Inside the audio room',name:'audio-room',w:1919,h:863,alt:'The team-built Lobby room displays audio and screen-sharing controls alongside the chat.',caption:'Audio, screen sharing and chat appear together in the team’s room interface.'}];
function safeFocus(e){if(e?.getClientRects().length)e.focus({preventScroll:true})}
function underprint(){document.documentElement.dataset.calm=String(rm.matches||fc.matches);for(const n of all('[data-underprint]')){if(n.id.endsWith(portraitArt()?'phone':'wide'))n.setAttribute('href',n.dataset.underprint);else n.removeAttribute('href')}}
function stop(){rev++;for(const t of timers)clearTimeout(t);timers=[];for(const a of fx){a.onfinish=null;a.cancel()}fx=[];layer.replaceChildren();delete layer.dataset.beat}
function shot(){const img=room.querySelector('picture img');if(reduced()||!img?.complete||!img.naturalWidth||!art.complete||!art.naturalWidth||typeof Element.prototype.animate!=='function')return null;const rect=img.getBoundingClientRect(),r=register(rect,portraitArt());if(r.x<10||r.y<10||r.x>document.documentElement.clientWidth-10||r.y>innerHeight-10)return null;return{rect,r,src:img.currentSrc||img.src,phone:portraitArt()}}
function cut(s){if(!s||reduced())return;const {rect,r,src,phone}=s,id=rev,t=beat(phone),reach=Math.min(phone?78:135,r.side*.36),half=Math.max(7,Math.min(20,r.side*.044));
 const newBox={left:r.left,top:r.top,width:r.side,height:r.side};
 function sliver(url,rect,angle){const d=document.createElement('div'),im=new Image();im.src=url;im.alt='';im.draggable=false;Object.assign(im.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});const shape=strip(r.x,r.y,angle,reach,half);d.style.clipPath=shape;d.append(im);layer.append(d);return d}
 const lag=ang=>ang===42?t.back:t.front;
 // Back ribbon first; the crossing remains at one optical point until the front clears.
 for(const angle of [42,-25]){const d=sliver(art.currentSrc||art.src,newBox,angle);const a=d.animate([{clipPath:strip(r.x,r.y,angle,reach,half)},{clipPath:strip(r.x,r.y,angle,0.4,0.15)}],{delay:lag(angle)+22,duration:t.end-lag(angle)-22,easing:'cubic-bezier(.48,0,.25,1)',fill:'forwards'});fx.push(a)}
 for(const angle of [42,-25]){const d=sliver(src,rect,angle);timers.push(setTimeout(()=>{if(id===rev){d.remove();layer.dataset.beat=angle===42?'crossing':'release'}},lag(angle)))}
 layer.dataset.beat='held';timers.push(setTimeout(()=>{if(id===rev)stop()},t.end))}
function screen(i){if(!Number.isInteger(i)||!desc[i])return;selected=i;const x=desc[i],url='media/'+x.name;$('screen-title').textContent=x.label;$('caption').textContent=x.caption;image.alt=x.alt;image.width=x.w;image.height=x.h;image.sizes='(max-width: 800px) 92vw, (max-width: 1500px) 89vw, 1430px';image.srcset=url+'-480w.webp 480w, '+url+'-960w.webp 960w, '+url+'.webp '+x.w+'w';image.src=url+'.webp';for(const b of all('[data-screen]'))b.setAttribute('aria-pressed',String(+b.dataset.screen===i));galleryReady=true}
function putGallery(p){if(p==='collection'){gallery.hidden=true;return}const slot=$(p==='lobby'?'preview-screens':'reader-screens');if(gallery.parentElement!==slot)slot.append(gallery);gallery.hidden=false;if(!galleryReady)screen(selected)}
function zoom(on){$('image-pan').classList.toggle('actual',on);$('zoom').setAttribute('aria-pressed',String(on));$('zoom').textContent=on?'Fit image':'Actual size';$('image-pan').scrollTo(0,0)}
$('enlarge').onclick=()=>{stop();const x=desc[selected];viewerReturn=document.activeElement;$('viewer-title').textContent=x.label;const im=$('large-image');im.style.setProperty('--natural',x.w+'px');im.alt=x.alt;im.width=x.w;im.height=x.h;im.src='media/'+x.name+'.webp';zoom(false);viewer.showModal()};
$('dismiss').onclick=()=>viewer.close();$('zoom').onclick=()=>zoom(!$('image-pan').classList.contains('actual'));viewer.addEventListener('close',()=>{safeFocus(viewerReturn);viewerReturn=null});
for(const b of all('[data-screen]'))b.onclick=()=>screen(+b.dataset.screen);
function record(){const el=document.activeElement;mem[page(route)]={y:scrollY,id:el?.id?.startsWith('hit-')?'tile-'+el.dataset.study:el?.id||null}}
function go(to,{back=false,quiet=false,replay=false,replace=false,animate=true}={}){if(!paths.has(to))return;const old=page(route),next=page(to),orig=animate&&old==='collection'&&to==='lobby'?shot():null;record();stop();if(viewer.open)viewer.close();room.hidden=next!=='collection';preview.hidden=next!=='lobby';reader.hidden=next!=='reader';const previous=route;route=to;document.body.dataset.page=next;putGallery(next);
 document.title=(next==='collection'?'Featured Collection':next==='reader'?'Lobby case study':'Lobby')+' · Raking Light';const bar=$('band-action');bar.textContent=next==='collection'?'All eight projects':'Replay opening';bar.href=next==='collection'?'../projects/index.html':'#lobby';
 if(location.protocol!=='about:'&&!back&&location.hash!=='#'+to)history[replace?'replaceState':'pushState']({view:to},'','#'+to);
 const restore=!replay&&(back||(next==='lobby'&&old==='reader')||(next==='collection'&&old!=='collection'));
 if(to==='access'||to==='index'||to==='portfolio-footer')$(to).scrollIntoView({block:'start',behavior:'instant'});else scrollTo({top:restore?(mem[next]?.y||0):0,behavior:'instant'});
 if(!quiet){if(to==='access')safeFocus($('access-title'));else if(to==='portfolio-footer')safeFocus($('portfolio-footer').querySelector('a'));else if(to==='index')safeFocus($('index-title'));else{const f=restore?$(mem[next]?.id||'-'):null;safeFocus(f?.getClientRects().length?f:$(next==='lobby'?'open-case':next==='reader'?'reader-title':'tile-lobby'))}}
 if(orig)cut(orig);if(next==='collection'&&old!=='collection'&&previous!=='index'&&!replay)restoreGallery()}
function replay(){go('collection',{quiet:true,replace:true,animate:false,replay:true});const pic=room.querySelector('picture img'),pt=register(pic.getBoundingClientRect(),portraitArt());if(pt.y<innerHeight*.15||pt.y>innerHeight*.85)scrollTo({top:scrollY+pt.y-innerHeight*.58,behavior:'instant'});if(reduced()){go('lobby',{replace:true,replay:true,animate:false});return}const id=rev;timers.push(setTimeout(()=>{if(id===rev)go('lobby',{replace:true,replay:true})},230))}
function paint(){const person=model.participant,joined=model.members.includes(person),phase=model.phase;for(const r of all('[name=guest]'))r.checked=r.value===person;$('join').disabled=joined;$('join').textContent=joined?'Joined room':'Join room';$('membership').textContent=joined?'Active member':phase==='rejected'?'Join rejected':'Not joined';$('permission').textContent=phase==='allowed'?'Permitted':phase==='denied'?'Denied':'Not checked';$('ledger').dataset.member=String(joined);$('ledger').dataset.permit=String(phase==='allowed');$('ledger').dataset.phase=phase;
 const fallback=person==='mira'?'Mira has an invitation. Try checking call access first.':'Rowan is blocked from joining this room.';
 const reason=phase==='allowed'?'Mira is an active member of this open room. Call access is permitted.':phase==='denied'?(person==='mira'?'An invitation alone doesn’t grant call access. Mira needs to join the room.':'Rowan has no active membership, so the call check stops here.'):phase==='rejected'?'Rowan is blocked from joining. No membership was created.':phase==='joined'?'Mira is now a member. Check call access separately.':joined?'Mira is a member. Check whether she can enter the call.':fallback;
 $('outcome').textContent=reason}
function act(a){model=lobbyReducer(model,a);paint()}
for(const r of all('[name=guest]'))r.onchange=()=>{if(r.checked)act({type:'participant',participant:r.value})};
$('join').onclick=()=>{act({type:'join'});if($('join').disabled)safeFocus($('check'))};$('check').onclick=()=>act({type:'attempt'});$('reset').onclick=()=>act({type:'reset'});
document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||!plain(e))return;
 if(a.id==='band-action'){if(page(route)==='collection')return;e.preventDefault();replay();return}
 if(a.dataset.study&&a.dataset.study!=='lobby'){noteDeparture(a.dataset.study,a,room.querySelector('picture img'));return}
 if(a.dataset.to){e.preventDefault();go(a.dataset.to)}});
window.addEventListener('popstate',()=>{const h=location.hash.slice(1),to=paths.has(h)?h:'collection';go(to,{back:true,animate:false});const id=rev,f=document.activeElement,y=scrollY;requestAnimationFrame(()=>{if(id===rev&&to===route&&f?.getClientRects().length){scrollTo({top:y,behavior:'instant'});safeFocus(f)}})});
window.addEventListener('pagehide',stop);window.addEventListener('pageshow',ev=>{if(ev.persisted&&page(route)==='collection')restoreGallery()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});for(const pref of [rm,fc,mobile])pref.addEventListener('change',()=>{stop();underprint()});
for(const k of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(k,()=>{if(layer.childElementCount)stop()},{capture:true,passive:true});
window.addEventListener('resize',()=>{if(layer.childElementCount)stop()});
underprint();paint();const start=location.hash.slice(1);go(paths.has(start)?start:'collection',{quiet:true,animate:false,back:true});if(page(route)==='collection'&&route!=='index'&&route!=='portfolio-footer')restoreGallery();
