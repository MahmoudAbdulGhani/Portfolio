const video=document.getElementById('intro-film'), still=document.querySelector('.portrait-still'), trigger=document.getElementById('intro-trigger'), label=trigger.querySelector('span'), note=document.getElementById('film-note');
let active=false;
function button(text){label.textContent=text}
function play(){
 note.textContent='Loading introduction…';
 video.play().catch(error=>{
  if(!active||error.name==='AbortError')return;
  button('Play introduction');note.textContent='Press play in the video controls';
 });
}
trigger.addEventListener('click',()=>{
 if(!active){
  active=true;trigger.setAttribute('aria-expanded','true');
  video.hidden=false;still.hidden=true;play();
 }else if(video.paused||video.ended){play();}
 else{video.pause();}
});
video.addEventListener('play',()=>button('Pause introduction'));
video.addEventListener('playing',()=>{note.textContent='Playing · 12 seconds';});
video.addEventListener('pause',()=>{if(!video.ended){button('Play introduction');note.textContent='Paused';}});
video.addEventListener('ended',()=>{button('Replay introduction');note.textContent='12 seconds';});
video.addEventListener('error',()=>{video.hidden=true;still.hidden=false;active=false;trigger.setAttribute('aria-expanded','false');button('Play introduction');note.textContent='Video unavailable · read transcript below';});
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), track=document.querySelector('.track span'), list=document.querySelector('.record'), entries=[...list.querySelectorAll('.entry')];
let pending=false;
function progress(){
 pending=false;
 if(reduce.matches){track.style.removeProperty('transform');entries.forEach(e=>e.classList.remove('current'));return;}
 let box=list.getBoundingClientRect(), anchor=innerHeight*.64;
 let amount=Math.max(.04,Math.min(1,(anchor-box.top)/Math.max(1,box.height)));
 track.style.transform='scaleY('+amount+')';
 for(const item of entries)item.classList.toggle('current',item.getBoundingClientRect().top<=anchor);
}
function queue(){if(!pending){pending=true;requestAnimationFrame(progress)}}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});reduce.addEventListener('change',queue);queue();
const rule=document.querySelector('.quiet-folio .colophon-inner');
if(rule && !reduce.matches && 'IntersectionObserver' in window){
 const footerObserver=new IntersectionObserver(records=>{if(records.some(row=>row.isIntersecting)){rule.classList.add('is-playing');footerObserver.disconnect();}},{threshold:.18});
 footerObserver.observe(rule);
}
