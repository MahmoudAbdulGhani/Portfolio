// Let the browser carry only the chosen title between the directory and its case.
const directory = '/projects';
const readerPath = /^\/projects\/readers\/([a-z0-9-]+)\.html$/;
const ownership = new WeakMap();
function headingFor(otherHref) {
  if (!otherHref) return null;
  const other = new URL(otherHref, location.href);
  if (other.origin !== location.origin) return null;
  const current = location.pathname;
  const target = readerPath.exec(other.pathname);
  if (current === directory && target) return document.getElementById('name-' + target[1])?.querySelector('span');
  if (readerPath.test(current) && other.pathname === directory) return document.querySelector('.read-head h1');
  return null;
}
function linkTitles(event, otherHref) {
  const transition = event.viewTransition;
  if (!transition) return;
  const heading = headingFor(otherHref);
  const rect = heading?.getBoundingClientRect();
  if (document.documentElement.dataset.calm === 'true' ||
      matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches) {
    transition.ready.catch(() => {});
    transition.skipTransition();
    return;
  }
  // Other page changes share the copper mark at the masthead.
  if (!rect || rect.width === 0 || rect.bottom <= 0 || rect.top >= innerHeight) return;
  ownership.set(heading, transition);
  heading.style.viewTransitionName = 'project-heading';
  const clear = () => {
    if (ownership.get(heading) === transition) {
      heading.style.removeProperty('view-transition-name');
      ownership.delete(heading);
    }
  };
  transition.finished.then(clear, clear);
}
addEventListener('pageswap', e => linkTitles(e, e.activation?.entry?.url));
addEventListener('pagereveal', e => linkTitles(e, window.navigation?.activation?.from?.url));
