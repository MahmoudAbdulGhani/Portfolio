const mast=document.querySelector('.collection-masthead nav');
const links=[...mast.querySelectorAll('a')], current=mast.querySelector('[aria-current]');
const desktop=matchMedia('(min-width:901px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
let pointed=null, initial=0;
function draw(){
 if(!desktop.matches || document.body.dataset.page!=='collection'){delete mast.dataset.track;return}
 const target=pointed||links.find(l=>l.matches(':focus-visible'))||current;
 const base=mast.getBoundingClientRect(), r=target.getBoundingClientRect();
 const inset=target.matches('.masthead-tool')?parseFloat(getComputedStyle(target).paddingInlineStart)||0:0;
 mast.style.setProperty('--mark-x', (r.left-base.left+inset)+'px');
 mast.style.setProperty('--mark-width', Math.max(0,r.width-2*inset)+'px');
 if(!mast.hasAttribute('data-track')){
  mast.dataset.track='placed';cancelAnimationFrame(initial);
  initial=requestAnimationFrame(()=>{if(mast.dataset.track==='placed')mast.dataset.track='ready'});
 }
}
links.forEach(l=>{l.addEventListener('pointerenter',()=>{pointed=l;draw()});l.addEventListener('focus',()=>{pointed=null;draw()})});
mast.addEventListener('pointerleave',()=>{pointed=null;draw()});
mast.addEventListener('focusout',()=>requestAnimationFrame(draw));
desktop.addEventListener('change',()=>{pointed=null;draw()});
const layout=new ResizeObserver(draw);layout.observe(mast);links.forEach(l=>layout.observe(l));
new MutationObserver(()=>{pointed=null;draw()}).observe(document.body,{attributes:true,attributeFilter:['data-page']});
document.fonts?.ready.then(draw);draw();
