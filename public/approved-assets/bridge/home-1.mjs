const index=document.querySelector('.study-edition');
const buttons=[...index.querySelectorAll('.study-picker button')], panels=[...index.querySelectorAll('.decision-study')], picker=index.querySelector('.study-picker');
const motion=matchMedia('(prefers-reduced-motion:no-preference) and (forced-colors:none)');
let active=0, seen=false;
function play(){const p=panels[active];p.classList.remove('is-running');if(!motion.matches||document.hidden)return;void p.offsetWidth;p.classList.add('is-running');}
function select(n,animate=true){active=n;for(let i=0;i<panels.length;i++){panels[i].hidden=i!==n;panels[i].classList.remove('is-running');buttons[i].setAttribute('aria-pressed',String(i===n));}if(animate){seen=true;play();}}
buttons.forEach((b,n)=>b.addEventListener('click',()=>select(n)));
function sync(){if(!motion.matches)panels[active].classList.remove('is-running');}
motion.addEventListener('change',sync);picker.hidden=false;select(0,false);sync();
if('IntersectionObserver' in window)new IntersectionObserver((entries,o)=>{if(entries[0].isIntersecting){if(!seen)play();o.disconnect();}},{threshold:.2}).observe(index);
