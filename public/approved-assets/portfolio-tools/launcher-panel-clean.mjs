let opening;
async function openFrom(button) {
  if (opening) return;
  opening = (async () => {
    try {
      const {openAssistant} = await import('./build/assistant-panel-clean.mjs');
      openAssistant(button);
    } catch {
      const note = document.createElement('span');
      note.setAttribute('role','alert');
      note.textContent = 'The assistant could not open. Try again.';
      button.after(note);
      setTimeout(()=>note.remove(),5000);
    }
  })();
  try { await opening; } finally { opening=undefined; }
}
document.addEventListener('click',event=>{
  const opener=event.target instanceof Element && event.target.closest('[data-open-portfolio-ai]');
  if(opener) { event.preventDefault(); void openFrom(opener); }
});
const url=new URL(location.href);
if(url.searchParams.get('ask')==='1' || document.body.dataset.assistantAuto==='true') {
  const openers=[...document.querySelectorAll('[data-open-portfolio-ai]')];
  const opener=openers.find(button=>button.getClientRects().length)||openers[0];
  if(opener) {
    url.searchParams.delete('ask');
    history.replaceState(history.state,'',url);
    void openFrom(opener);
  }
}
