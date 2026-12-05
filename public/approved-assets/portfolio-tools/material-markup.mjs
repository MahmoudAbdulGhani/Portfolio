// The three artworks are the same transparent originals used by the featured studies.
export const pieces = {
  copper: '/approved-assets/jobpilot/assets/obj-jobpilot-ai.webp',
  ribbon: '/approved-assets/collection/media/ribbons.webp',
  beam: '/approved-assets/assets/cedar-beams.webp',
};
const editions = new Set(['gallery','selector','profile','contact','evidence','terminal','reader','copper','ribbon','beam']);
export const passingFragments = '<span class="mat-flight mat-flight-far"><i></i></span><span class="mat-flight mat-flight-near"><i></i></span>';
export function sceneContents(edition) {
  if (!editions.has(edition)) return '';
  const all = edition === 'gallery' || edition === 'selector';
  const displayed = all ? ['beam','ribbon','copper'] : pieces[edition] ? [edition] : [];
  const art = displayed.map(material =>
    `<span class="mat-piece" data-piece="${material}"><span class="mat-rest"><img width="680" height="680" src="${pieces[material]}" alt="" decoding="async" loading="${edition === 'gallery' ? 'eager' : 'lazy'}" draggable="false"></span></span>`
  ).join('');
  const samples = displayed.length ? '' : '<span class="mat-sample mat-sample-back"></span><span class="mat-sample mat-sample-front"></span>';
  return `<span class="mat-wall"></span><span class="mat-daylight"></span><span class="mat-floor"></span>
    <span class="mat-plinth mat-plinth-back"></span><span class="mat-plinth mat-plinth-front"></span>${art}${samples}
    ${passingFragments}`;
}
export function sceneHTML(edition) {
  return `<portfolio-scene data-material-edition="${edition}" data-scroll-art="material" aria-hidden="true" inert>${sceneContents(edition)}</portfolio-scene>`;
}
