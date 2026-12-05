import { prisma } from './prisma.js';
import { slugSchema } from './validation.js';
import { isFeaturedShare, projectCard } from '../../../shared/share-cards.js';
import { projectShell, renderShareDocument } from '../../../shared/share-document.js';
import { approvedDocument } from '../../../shared/approved-documents.js';
import { caseStudyFor } from '../../../shared/case-study-runtime.js';
const lookup = slug => prisma.project.findFirst({
  where: { slug, published: true, showOnPortfolio: true },
  select: { slug: true, name: true, description: true, github: true },
});

export function projectShareHandler({ getProject = lookup, lookupTimeoutMs = 3500, getDocument = approvedDocument } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD'); return res.status(405).end();
    }
    // The route segment wins over tracking/query parameters, including ?slug=.
    const url = new URL(req.originalUrl ?? req.url ?? '/', 'http://route.local');
    const pathSlug = /^\/(?:projects|api\/share)\/([a-z0-9-]+)\/?$/.exec(url.pathname)?.[1];
    const selection = url.pathname === '/' ? url.searchParams.get('project') : null;
    const rewritten = /^\/api\/?$/.test(url.pathname) ? req.query?.shareProject : null;
    const slug = slugSchema.safeParse(pathSlug ?? (isFeaturedShare(selection) ? selection : rewritten));
    let card = null, row, status = 404;
    if (slug.success) {
      let timer;
      try {
        row = await Promise.race([getProject(slug.data), new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Project lookup timed out')), lookupTimeoutMs);
        })]);
        card = projectCard(row);
        if (card) status = 200;
      } catch { status = 503; res.setHeader('Retry-After', '30'); }
      finally { clearTimeout(timer); }
    }
    if (card) {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=60');
    } else res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    const selectedCollection = Boolean(isFeaturedShare(url.searchParams.get('project')) && !pathSlug);
    const design = card && caseStudyFor(row) && getDocument(selectedCollection ? '/' : '/projects/' + slug.data);
    res.status(status).end(req.method === 'HEAD' ? undefined : renderShareDocument(design || projectShell, card));
  };
}

// The deployed Express entry receives the original public URL. Some adapters
// instead expose the destination URL with the route parameter in its query.
export function mountProjectDocuments(app) {
  const serve = projectShareHandler();
  app.all(['/projects/:slug', '/api/share/:slug'], serve);
  app.all('/', (req, res, next) => isFeaturedShare(req.query.project) ? serve(req, res) : next());
  app.all('/api', (req, res, next) => Object.hasOwn(req.query, 'shareProject') ? serve(req, res) : next());
}
