const demo = document.querySelector('[data-gz-booking]');
if (demo) {
  const booked = { start: 900, end: 960 };
  const boardStart = 840;
  const boardEnd = 1020;
  const duration = 60;
  const board = demo.querySelector('[data-gz-board]');
  const selection = demo.querySelector('[data-gz-proposal]');
  const result = demo.querySelector('[data-gz-result]');
  const buttons = [...demo.querySelectorAll('[data-gz-start]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animation;
  const clock = min => [Math.floor(min / 60), min % 60].map(n => String(n).padStart(2,'0')).join(':');
  const range = (start, end) => clock(start) + '–' + clock(end);

  function check(button) {
    const start = Number(button.dataset.gzStart);
    const end = start + duration;
    if (!Number.isFinite(start) || start < boardStart || end > boardEnd) return;
    const overlap = start < booked.end && end > booked.start;
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
    board.dataset.gzState = overlap ? 'conflict' : 'available';
    selection.style.setProperty('--gz-offset', 100 * (start - boardStart) / (boardEnd - boardStart) + '%');
    selection.hidden = false;
    if (!reducedMotion.matches && selection.animate) {
      animation?.cancel();
      animation = selection.animate([{ opacity: .5, scale: '1 .7' }, { opacity: 1, scale: '1 1' }], { duration: 250, easing:'cubic-bezier(.22,.72,.19,1)' });
    }
    const state = document.createElement('strong');
    state.textContent = overlap ? 'Conflict. ' : 'Available in this sample. ';
    const detail = overlap ?
      ' overlaps the existing booking from ' + range(Math.max(start, booked.start),Math.min(end, booked.end)) + '.' :
      ' fits without overlapping the existing booking.';
    result.replaceChildren(state, range(start,end) + detail);
  }

  for (const button of buttons) button.addEventListener('click', () => check(button));
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) animation?.cancel(); });
  demo.querySelector('.gz-static').hidden = true;
  board.hidden = false;
}
