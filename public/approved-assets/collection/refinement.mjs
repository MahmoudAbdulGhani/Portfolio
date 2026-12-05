const motion=matchMedia('(prefers-reduced-motion:no-preference) and (forced-colors:none)');
const hover=matchMedia('(hover:hover) and (pointer:fine)');
const figures=[...document.querySelectorAll('.decision-figure')];
const colophon=document.querySelector('.colophon-inner');
function play(el){if(!motion.matches || document.hidden)return;el.classList.remove('is-playing');void el.getBoundingClientRect();el.classList.add('is-playing')}
for(const figure of figures){
 const link=figure.closest('a');
 link.addEventListener('pointerenter',()=>{if(hover.matches)play(figure)});
 link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))play(figure)});
}
const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting&&motion.matches&&!document.hidden){play(entry.target);observer.unobserve(entry.target)}}},{threshold:.36});
function watch(){observer.disconnect();for(const el of [...figures,colophon]){if(motion.matches)observer.observe(el);else el.classList.remove('is-playing')}}
motion.addEventListener('change',watch);
if(document.hidden)document.addEventListener('visibilitychange',()=>{if(!document.hidden)watch()},{once:true});else watch();
