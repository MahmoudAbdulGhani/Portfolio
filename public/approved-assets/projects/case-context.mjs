import {projectBack} from './origin.mjs';
const meta=document.querySelector('meta[name="study-slug"]');const slug=meta?.content;
if(slug){const p=new URLSearchParams(location.search),via=p.get('from')==='projects',support=document.body.hasAttribute('data-archive-reader');
 if(via||support){const href=projectBack(slug);
 for(const a of document.querySelectorAll('[data-archive-back]'))a.href=href;
 if(via){for(const a of document.querySelectorAll('#reader a[data-go="preview"],#reader a[data-to="lobby"]')){a.removeAttribute('data-go');a.removeAttribute('data-to');a.href=href;a.textContent='Back to Projects';a.setAttribute('aria-label','Back to Projects')}
 for(const a of document.querySelectorAll('.portfolio-header nav a')){if(a.textContent.trim()==='Projects')a.href=href}}
 }}
