const ui=document.querySelector('.workbench'),buttons=[...ui.querySelectorAll('[data-mode-button]')],steps=[...ui.querySelectorAll('[data-step]')];
function mode(selected){
  ui.dataset.mode=selected;
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.modeButton===selected));
  for(const step of steps)step.hidden=step.dataset.step!==selected;
}
mode('invite');
for(const button of buttons)button.addEventListener('click',()=>mode(button.dataset.modeButton));
const modal=document.querySelector('dialog'),frame=modal.querySelector('.screen'),image=frame.querySelector('img'),zoom=modal.querySelector('.zoom');let prior;
function scale(actual){frame.toggleAttribute('data-actual',actual);zoom.textContent=actual?'Fit screen':'Actual size';zoom.setAttribute('aria-pressed',String(actual));frame.scrollTo(0,0);}
document.addEventListener('click',e=>{const a=e.target.closest('[data-screen]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||typeof modal.showModal!=='function')return;e.preventDefault();prior=a;image.src=a.href;image.alt=a.dataset.screen;modal.querySelector('#screen-caption').textContent=a.dataset.screen;scale(false);modal.showModal();modal.querySelector('[value=close]').focus();});
zoom.addEventListener('click',()=>scale(!frame.hasAttribute('data-actual')));modal.addEventListener('close',()=>{image.removeAttribute('src');prior?.focus({preventScroll:true});});
