const $ = (selector) => document.querySelector(selector);
const editor = $('#role'), compare = $('#compare'), clear = $('#clear');
const panel = $('#brief-state'), heading = $('#brief-title'), subtitle = $('#brief-subtitle');
const list = $('.brief-list'), projects = $('.project-strip'), announce = $('#announcement');
const tip = $('#editor-error'), download = $('#role-cv'), cvState = $('#cv-state');
const covers = {
  'jobpilot-ai': 'jobpilot-ai', lobby: 'lobby',
  'construction-project-management-accounting-system': 'construction-project-management-accounting-system',
  'gamezone-arena': 'gamezone-arena', unihub: 'unihub',
  'full-stack-user-management-system': 'full-stack-user-management-system',
  'medicare-hub': 'medicare-hub', 'home-services': 'home-services',
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const states = {
  idle: ['Evidence brief', 'Paste a job description to see relevant evidence and questions to discuss.'],
  loading: ['Building your brief', 'Comparing the role with documented portfolio evidence.'],
  custom: ['Your role comparison', 'Evidence is limited to the portfolio and the role you entered.'],
  error: ['Comparison interrupted', 'The job description is still in the editor.'],
};
let active, cvToken = '', retryAt = 0, retryTimer;
function mode(state, detail) {
  panel.dataset.state = state;
  heading.textContent = states[state][0];
  subtitle.textContent = detail || states[state][1];
  for (const view of panel.querySelectorAll('[data-state-view]')) view.hidden = !view.dataset.stateView.split(' ').includes(state);
  const blocked = Date.now() < retryAt;
  compare.disabled = state === 'loading' || blocked;
  $('#retry').disabled = blocked;
  announce.textContent = state === 'idle' ? '' : heading.textContent;
}
function error(message = '') {
  tip.textContent = message; tip.hidden = !message;
  if (message) editor.setAttribute('aria-invalid', 'true');
  else editor.removeAttribute('aria-invalid');
}
function update() {
  $('#counter').textContent = editor.value.length.toLocaleString('en-US') + ' / 8,000';
  clear.disabled = !editor.value;
}
function add(name, status, value, slug) {
  const li = document.createElement('li'), label = document.createElement('div');
  const title = document.createElement('strong'), badge = document.createElement('span'), detail = document.createElement('p');
  title.className = 'requirement'; title.textContent = name;
  badge.className = 'pill' + (status === 'Not shown' ? ' gap' : status === 'Related experience' ? ' related' : '');
  badge.textContent = status; label.append(title, badge);
  detail.className = 'proof-text'; detail.textContent = value;
  if (slug) {
    const a = document.createElement('a');
    a.href = '/projects/' + slug; a.textContent = 'Open case study';
    detail.append(document.createElement('br'), a);
  }
  li.append(label, detail); list.append(li);
}
function render(report) {
  list.replaceChildren(); projects.replaceChildren();
  for (const [name, status, items] of [
    ['Relevant strength', 'Demonstrated', report.strongMatches],
    ['Relevant experience', 'Related experience', report.relevantExperience],
    ['Partial match', 'Related experience', report.partialMatches],
    ['Requirement to discuss', 'Not shown', report.gaps],
  ]) for (const value of (Array.isArray(items) ? items : [])) if (typeof value === 'string' && value.trim()) add(name, status, value);
  const seen = new Set();
  for (const item of (Array.isArray(report.relevantProjects) ? report.relevantProjects : [])) {
    if (!item || !Object.hasOwn(covers, item.slug) || seen.has(item.slug)) continue;
    seen.add(item.slug);
    const link = document.createElement('a'), label = document.createElement('span'), img = document.createElement('img');
    label.textContent = item.name || item.slug; link.className = 'project-card'; link.href = '/projects/' + item.slug;
    img.src = '/approved-assets/projects/covers/' + covers[item.slug] + '-480.webp';
    img.alt = ''; img.width = 480; img.height = 300; img.loading = 'lazy';
    img.addEventListener('error', () => img.remove(), { once: true });
    link.append(img, label); projects.append(link);
    if (item.evidence) add(label.textContent, 'Project evidence', item.evidence, item.slug);
  }
  $('#related-projects').hidden = !seen.size;
  $('#no-keywords').hidden = list.children.length !== 0;
  if (!reduced.matches) for (const node of [$('.rule-draw'), list]) {
    node.classList.remove('arriving');
    requestAnimationFrame(() => node.classList.add('arriving'));
  }
}
async function readReport(response, onStatus) {
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const fallback = 'The comparison service is unavailable. Please try again.';
    throw Object.assign(new Error(data?.message || fallback), { retry: data?.retryAfter ?? response.headers.get('Retry-After') });
  }
  if (!response.headers.get('Content-Type')?.includes('text/event-stream')) return await response.json();
  if (!response.body) throw new Error('The comparison did not return a report.');
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = '', report, done = false;
  function consume() {
    buffer = buffer.replace(/\r\n/g, '\n');
    const frames = buffer.split('\n\n');
    buffer = frames.pop() || '';
    for (const frame of frames) {
      const kind = /^event:\s*(.+)$/m.exec(frame)?.[1];
      const data = [...frame.matchAll(/^data:\s*(.*)$/gm)].map((row) => row[1]).join('\n');
      if (!data) continue;
      const value = JSON.parse(data);
      if (kind === 'error') throw Object.assign(new Error(value.message || 'The comparison stopped.'), { retry: value.retryAfter });
      if (kind === 'status' && value.message) onStatus(value.message);
      if (kind === 'result') report = value;
      if (kind === 'done') done = true;
    }
  }
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      buffer += decoder.decode(next.value, { stream: true }); consume();
    }
    buffer += decoder.decode(); consume();
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (!done || !report) throw new Error('The comparison ended before the report was complete. Please try again.');
  return report;
}
function focusResult() {
  if (!matchMedia('(max-width:49rem)').matches) return;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
}
async function start() {
  if (active || Date.now() < retryAt) return;
  const description = editor.value.trim();
  error('');
  if (description.length < 80 || description.length > 8000) {
    error('Enter between 80 and 8,000 characters before comparing.'); editor.focus(); return;
  }
  const controller = new AbortController();
  active = controller; cvToken = ''; cvState.textContent = ''; download.disabled = true;
  mode('loading');
  const timeout = setTimeout(() => controller.abort('timeout'), 60000);
  try {
    const response = await fetch('/api/job-match', {
      method: 'POST', credentials: 'same-origin', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ jobDescription: description, stream: true }),
    });
    const payload = await readReport(response, (message) => { if (active === controller) subtitle.textContent = message; });
    if (active !== controller) return;
    if (!payload?.result?.matchLevel) throw new Error('No comparison report was returned.');
    cvToken = typeof payload.cvToken === 'string' ? payload.cvToken : '';
    download.disabled = !cvToken;
    if (!cvToken) cvState.textContent = 'Tailored CV is unavailable for this report. You can still download the original.';
    render(payload.result);
    mode('custom', [payload.result.matchLevel, payload.result.overallMatch].filter(Boolean).join(' · '));
    focusResult();
  } catch (cause) {
    if (active !== controller) return;
    const seconds = Number(cause.retry);
    if (Number.isFinite(seconds) && seconds > 0) {
      retryAt = Date.now() + Math.min(seconds, 86400) * 1000;
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => { if (panel.dataset.state !== 'loading') { compare.disabled = false; $('#retry').disabled = false; } }, retryAt - Date.now());
    }
    mode('error', controller.signal.aborted ? 'The comparison took too long. Please try again.' : cause.message);
    focusResult();
  } finally { clearTimeout(timeout); if (active === controller) active = undefined; }
}
function reset() {
  active?.abort('edited'); active = undefined; cvToken = '';
  update(); error(); mode('idle');
}
editor.addEventListener('input', reset);
clear.addEventListener('click', () => { editor.value = ''; reset(); editor.focus(); });
compare.addEventListener('click', start);
$('#retry').addEventListener('click', start);
download.addEventListener('click', async () => {
  if (!cvToken || download.disabled) return;
  const token = cvToken; download.disabled = true; cvState.textContent = 'Preparing the tailored CV…';
  try {
    const response = await fetch('/api/job-match/tailored-cv', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/pdf' },
      body: JSON.stringify({ token }),
    });
    if (!response.ok || !response.headers.get('Content-Type')?.includes('application/pdf')) throw new Error('The tailored PDF could not be prepared.');
    const blob = await response.blob();
    if (await blob.slice(0, 5).text() !== '%PDF-') throw new Error('The server did not return a PDF.');
    if (token !== cvToken) return;
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'Mahmoud-Hussein-Abdul-Ghani-Tailored-CV.pdf';
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    cvState.textContent = 'The tailored PDF is ready.';
  } catch (cause) { if (token === cvToken) cvState.textContent = cause.message + ' Use the original CV or try again.'; }
  finally { if (token === cvToken) download.disabled = false; }
});
mode('idle'); update();
