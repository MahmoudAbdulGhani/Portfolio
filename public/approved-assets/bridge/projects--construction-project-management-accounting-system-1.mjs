const ui=document.querySelector('.workbench'),buttons=[...ui.querySelectorAll('[data-mode-button]')],notes=[...ui.querySelectorAll('[data-note]')];
function mode(m){ui.dataset.mode=m;for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.modeButton===m));for(const n of notes)n.hidden=n.dataset.note!==m;}
mode('finance');for(const b of buttons)b.addEventListener('click',()=>mode(b.dataset.modeButton));
const modal=document.querySelector('dialog'),frame=modal.querySelector('.screen'),image=frame.querySelector('img'),zoom=modal.querySelector('.zoom');let prior;
function scale(actual){frame.toggleAttribute('data-actual',actual);zoom.textContent=actual?'Fit screen':'Actual size';zoom.setAttribute('aria-pressed',String(actual));frame.scrollTo(0,0);}
document.addEventListener('click',e=>{const a=e.target.closest('[data-screen]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||typeof modal.showModal!=='function')return;e.preventDefault();prior=a;image.src=a.href;image.alt=a.dataset.screen;modal.querySelector('#screen-caption').textContent=a.dataset.screen;scale(false);modal.showModal();modal.querySelector('[value=close]').focus();});
zoom.addEventListener('click',()=>scale(!frame.hasAttribute('data-actual')));modal.addEventListener('close',()=>{image.removeAttribute('src');prior?.focus({preventScroll:true});});
