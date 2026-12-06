const demo = document.querySelector('[data-email-check]');
if (demo) {
  const panel = demo.querySelector('[data-email-panel]');
  const result = demo.querySelector('[data-email-result]');
  const code = demo.querySelector('[data-email-code]');
  const received = demo.querySelector('[data-email-received]');
  const normalized = demo.querySelector('[data-email-normalized]');
  const rows = demo.querySelector('[data-email-rows]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const addresses = new Set();
  let animation;

  function render(sample) {
    const key = sample.trim().toLowerCase();
    const duplicate = addresses.has(key);
    if (!duplicate) addresses.add(key);
    panel.dataset.result = duplicate ? 'duplicate' : 'created';
    received.textContent = sample;
    normalized.textContent = key;
    code.textContent = duplicate ? '409 Conflict' : '201 Created';
    rows.textContent = String(addresses.size);
    result.textContent = duplicate
      ? 'Email already registered. No second sample account was added.'
      : 'A sample Client account was added. Try the other spelling next.';
    if (motion.matches && code.animate) {
      animation?.cancel();
      animation = code.animate([{opacity:.55,translate:'0 5px'},{opacity:1,translate:'0 0'}],
        {duration:250,easing:'cubic-bezier(.22,.72,.19,1)'});
    }
  }

  for (const button of demo.querySelectorAll('button[data-example-email]')) {
    button.addEventListener('click', () => render(button.dataset.exampleEmail));
  }
  demo.querySelector('[data-email-reset]').addEventListener('click', () => {
    animation?.cancel();
    addresses.clear();
    delete panel.dataset.result;
    received.textContent = 'Not tried yet';
    normalized.textContent = 'Not tried yet';
    code.textContent = 'Ready';
    rows.textContent = '0';
    result.textContent = 'Choose either sample email to begin.';
  });
  motion.addEventListener('change', () => { if (!motion.matches) animation?.cancel(); });
  demo.querySelector('[data-email-static]').hidden = true;
  panel.hidden = false;
}
