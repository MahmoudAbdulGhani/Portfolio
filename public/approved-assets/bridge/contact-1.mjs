const form=document.querySelector('#message-demo'),modes=document.querySelector('.modes'),send=document.querySelector('.send'),help=document.querySelector('.mode-help'),message=document.querySelector('#message'),subject=document.querySelector('#subject'),output=document.querySelector('.feedback'),emailHref=document.querySelector('#direct-email').href;
const text={project:{help:'Tell me what you’re building, what it should do, and any timeline you have in mind.',subject:'Project name or idea',message:'What would you like to build?'},hiring:{help:'Share the role, the team, and whether the work is remote, hybrid, or on-site.',subject:'Role or collaboration',message:'Tell me about the role or collaboration.'}};
function setMode(mode){modes.dataset.mode=mode;for(const b of modes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));const t=text[mode];form.closest('.joined').dataset.mode=mode;for(const prompt of help.querySelectorAll('[data-prompt]'))prompt.setAttribute('aria-hidden',String(prompt.dataset.prompt!==mode));document.querySelector('#enquiry-announcement').textContent=help.querySelector('[data-prompt='+mode+']').textContent;subject.placeholder=t.subject;message.placeholder=t.message}
for(const b of modes.querySelectorAll('button'))b.addEventListener('click',()=>setMode(b.dataset.mode));
function show(kind,value,withEmail=false){output.dataset.kind=kind;output.classList.remove('shown');output.textContent=value;if(withEmail){const a=document.createElement('a');a.href=emailHref;a.textContent='Open email instead';output.append(document.createElement('br'),a)}requestAnimationFrame(()=>output.classList.add('shown'))}
const required=[document.querySelector('#name'),document.querySelector('#email'),message];const errors={name:'Enter your name.',email:'Enter a valid email address.',message:'Enter a message.'};
function mark(field,bad){const error=document.getElementById(field.id+'-error');field.toggleAttribute('aria-invalid',bad);if(bad)field.setAttribute('aria-invalid','true');error.hidden=!bad;error.textContent=bad?errors[field.id]:''}
for(const field of required)field.addEventListener('input',()=>{if(field.hasAttribute('aria-invalid'))mark(field,false)});
form.addEventListener('submit',async event=>{event.preventDefault();if(send.disabled)return;let first=null;for(const f of required){const invalid=!f.value.trim()||!f.validity.valid;mark(f,invalid);if(invalid&&!first)first=f}if(first){show('error','Check the highlighted fields.');first.focus();return}const topic=subject.value.trim()||(modes.dataset.mode==='hiring'?'Hiring or collaboration enquiry':'Project enquiry');
const label=send.textContent;
send.disabled=true;send.textContent='Sending…';
try{
 const response=await fetch('/api/messages',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:document.querySelector('#name').value.trim(),email:document.querySelector('#email').value.trim(),subject:topic,message:message.value.trim(),website:form.elements.namedItem('website')?.value||''})});
 const data=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(data?.message||'The message could not be sent. Please try again.');
 form.reset();show('success','Your message was received.');
}catch(cause){show('error',cause.message||'The message could not be sent. Please try again.',true);}
finally{send.disabled=false;send.textContent=label;}
});

send.disabled=false;
