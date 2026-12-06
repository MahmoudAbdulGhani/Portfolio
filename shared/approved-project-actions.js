// Reviewed public destinations. A sign-in or marketing page is not a demo.
const releases = {
  'jobpilot-ai': ['JobPilot AI', 'MahmoudAbdulGhani/jobpilot-ai', 'Project website', 'https://jobpilot-ai-omega.vercel.app/'],
  lobby: ['Lobby', 'Ahmad-khalaf517/lobby', 'Open app', 'https://lobby-hub.vercel.app/'],
  'gamezone-arena': ['GameZone Arena', 'MahmoudAbdulGhani/Gaming-Arena-Reservation-System', 'Live demo', 'https://gaming-arena-reservation-system.vercel.app/'],
  'construction-project-management-accounting-system': ['Cedar Construction', 'MahmoudAbdulGhani/Construction-Project-Management-Accounting-System', null, null, '#record'],
  unihub: ['UniHub', 'MahmoudAbdulGhani/university-management-system', 'Open sign-in', 'https://university-management-system-three-fawn.vercel.app/login', '#walkthrough'],
  'full-stack-user-management-system': ['User Management', 'MahmoudAbdulGhani/fastapi-user-management', 'Open app', 'https://fastapi-user-management.vercel.app/'],
  'medicare-hub': ['Medicare Hub', 'MahmoudAbdulGhani/Clinic-management-system', null, null, '#engineering'],
  'home-services': ['Home Services', 'MahmoudAbdulGhani/home-services', 'Live demo', 'https://home-services-coral.vercel.app/'],
};

function actions(slug, index) {
  const [name, repo, label, url, section] = releases[slug];
  const casePath = index ? '/projects/' + slug : '';
  const walk = section && (index || !url) ? `<a class="project-destination${url ? '' : ' is-primary'}" href="${casePath}${section}" aria-label="View ${name} walkthrough">View walkthrough</a>` : '';
  const web = url ? `<a class="project-destination is-primary" href="${url}" aria-label="${label}: ${name}">${label}</a>` : '';
  const code = `<a class="project-destination" href="https://github.com/${repo}" aria-label="${name} on GitHub">GitHub</a>`;
  return `<nav class="project-destinations ${index ? 'project-destinations--index' : 'project-destinations--case'}" aria-label="${name} links">${web}${walk}${code}</nav>`;
}

export function addProjectDestinations(html, key) {
  if (key === 'projects') {
    return html.replace(/<article\b[\s\S]*?<\/article>/g, article => {
      const match = article.match(/\bid="(work|spot)-([^"]+)"/);
      if (!match || !Object.hasOwn(releases, match[2])) return article;
      const extra = actions(match[2], true);
      if (match[1] === 'spot') {
        const [name] = releases[match[2]];
        const accent = article.match(/data-accent="([^"]+)"/)?.[1] ?? 'job';
        // Separate real links from the card surface, so the demo never nests
        // inside the case-study anchor or falls outside the fixed grid card.
        return article.replace(/<a class="(featured[^"]*)" id="([^"]+)"([^>]*)>/, (_tag, classes, id) => `<div class="${classes}" id="${id}">`)
          .replace('<span class="cta">Read case study</span>',
            `<div class="featured-actions"><a class="cta" href="/projects/${match[2]}" data-featured-link="yes" data-project-link="${name}" data-accent="${accent}" aria-label="Read ${name} case study">Read case study</a>${extra}</div>`)
          .replace('</a></article>', '</div></article>');
      }
      return article.replace(/(<a\b[^>]+class="case-link"[^>]*>[\s\S]*?<\/a>)/, '$1' + extra);
    });
  }
  const slug = key.startsWith('projects--') ? key.slice(10) : null;
  if (!slug || !Object.hasOwn(releases, slug)) return html;
  const extra = actions(slug, false);
  if (slug === 'full-stack-user-management-system' && html.includes('<!--user-study-project-destinations-->')) {
    return html.replace('<!--user-study-project-destinations-->', extra);
  }
  if (slug === 'unihub' && html.includes('<!--unihub-project-destinations-->')) {
    return html.replace('<!--unihub-project-destinations-->', extra);
  }
  // Signature cases keep their in-page primary CTA. Supporting cases have a
  // separate heading block so outbound links never sit inside a figure/link.
  if (html.includes('class="hero-cta"')) {
    if (slug === 'construction-project-management-accounting-system') {
      return html.replace(/(<a\b[^>]+class="hero-cta"[^>]+>[\s\S]*?<\/a>)/, (_match, cta) => cta + extra.replace(/<a\b[^>]+href="#record"[^>]*>[\s\S]*?<\/a>/, ''));
    }
    return html.replace(/(<a\b[^>]+class="hero-cta"[^>]+>[\s\S]*?<\/a>)/, '$1' + extra);
  }
  return html.replace(/(<header class="story-head">[\s\S]*?<\/header>)/, '$1' + extra);
}
