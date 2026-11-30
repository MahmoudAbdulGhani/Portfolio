// The canonical domain is deliberately independent of the request Host/preview URL.
import { caseStudyFor } from './case-study-runtime.js';
import { projectDisplayName } from './content-integrity-runtime.js';

export const origin = 'https://mahmoud-portfolio-omega.vercel.app';
export const owner = 'Mahmoud Hussein Abdul Ghani';
export const cardDirectory = '/share-cards/v1';
export const cardWidth = 1200;
export const cardHeight = 630;
const homeAlt = 'Mahmoud Abdul Ghani’s Engineered Landscape portfolio, with the three original project sculptures.';

// Art direction only. A matching public CMS record and source repository are
// required before a project is given any of its reviewed artwork or case copy.
export const art = {
  'jobpilot-ai': { lines: ['JobPilot AI'], caption: 'Review before saving', alt: 'the Resume Library showing two saved CVs' },
  lobby: { lines: ['Lobby'], caption: 'From invitation to call', alt: 'the community workspace with messages and voice channels' },
  'construction-project-management-accounting-system': { lines: ['Cedar', 'Construction'], caption: 'From cost to forecast', alt: 'the project overview with financial figures and progress panels' },
  'gamezone-arena': { lines: ['GameZone', 'Arena'], caption: 'Reserve a session', alt: 'the gaming arena dashboard and upcoming bookings' },
  unihub: { lines: ['UniHub'], caption: 'Inside a university portal', alt: 'the university dashboard with an enrollment chart' },
  'full-stack-user-management-system': { lines: ['User', 'Management'], caption: 'Roles and permissions', alt: 'the user administration table with account filters' },
  'medicare-hub': { lines: ['Medicare Hub'], caption: 'The appointment workflow', alt: 'the clinic homepage and its original reception illustration' },
  'home-services': { lines: ['Home Services'], caption: 'From Figma to React', alt: 'the implemented landing page with two service workers' },
};

const pages = {
  '/': [owner + ' | Full-Stack Software Engineer', 'Explore the software behind the sculptures: interactive case studies in AI-assisted applications, construction finance and real-time communication.'],
  '/projects': ['Projects', 'Browse software case studies by Mahmoud Abdul Ghani, with product screens, engineering decisions and working demonstrations.'],
  '/profile': ['Profile', 'Meet Mahmoud Abdul Ghani, a full-stack software engineer. Explore his experience, education and technical work, or download his CV.'],
  '/contact': ['Contact', 'Contact Mahmoud Abdul Ghani about software engineering roles, freelance projects and collaboration.'],
  '/job-match': ['AI Job Match', 'Compare a job description with Mahmoud’s project experience and skills, then download a tailored CV.'],
  '/cv': ['CV', 'View and download Mahmoud Abdul Ghani’s software engineering CV.'],
  '/terminal': ['Developer Terminal', 'Explore Mahmoud’s projects, skills and experience through an interactive portfolio terminal.'],
};
export const staticPaths = Object.keys(pages);
export const isFeaturedShare = slug => ['jobpilot-ai', 'lobby', 'construction-project-management-accounting-system'].includes(slug);

const clean = (v, max) => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  return s.length <= max ? s : s.slice(0, max - 1).replace(/\s+\S*$/, '').trimEnd() + '…';
};
const make = (path, title, description, image = 'collection', alt = homeAlt, type = 'website') => ({
  url: origin + path, title, description, image: origin + cardDirectory + '/' + image + '.jpg', alt, type,
});
export function staticCard(path) {
  const entry = Object.hasOwn(pages, path) ? pages[path] : null;
  return entry && make(path, path === '/' ? entry[0] : entry[0] + ' | ' + owner, entry[1]);
}
export function projectCard(project) {
  if (!project || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || project.slug.length > 120 || project.published === false || project.showOnPortfolio === false) return null;
  const study = Object.hasOwn(art, project.slug) && caseStudyFor(project);
  const name = clean(study ? projectDisplayName(project) : project.name, 95);
  if (!name) return null;
  const description = clean(study?.summary || project.description, 225) || 'Explore ' + name + ', a software project in Mahmoud Abdul Ghani’s portfolio.';
  return make('/projects/' + project.slug, name + ' | ' + owner, description,
    study ? project.slug : 'collection', study ? name + ' — ' + art[project.slug].alt + '.' : homeAlt, 'article');
}
// Both the initial HTML and client-side navigation use this exact set of tags.
export function socialTags(card) {
  return {
    'og:type': card.type, 'og:site_name': owner, 'og:title': card.title,
    'og:description': card.description, 'og:url': card.url, 'og:image': card.image,
    'og:image:type': 'image/jpeg', 'og:image:width': String(cardWidth), 'og:image:height': String(cardHeight), 'og:image:alt': card.alt,
    'twitter:card': 'summary_large_image', 'twitter:title': card.title,
    'twitter:description': card.description, 'twitter:image': card.image, 'twitter:image:alt': card.alt,
  };
}
