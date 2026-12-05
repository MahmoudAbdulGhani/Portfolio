import { readFileSync } from 'node:fs';
import baseConfig from './vite.config.js';
import { reviewFixtures } from './scripts/review-fixtures.mjs';
import { approvedDocument } from './shared/approved-documents.js';
import { renderShareDocument } from './shared/share-document.js';
import { projectCard, staticCard } from './shared/share-cards.js';
const config = baseConfig({ mode: 'development', command: 'serve' });

// Explicit review mode: public CMS snapshot only; no requests reach production.
config.server.allowedHosts = ['terminal.local'];
config.server.proxy = {};
// Generated QA recordings can be locked while Playwright finalizes them on
// Windows. Serve them normally without making the frontend watcher own them.
config.server.watch = { ...config.server.watch, ignored: ['**/docs/design/**', '**/.motion-preview/**'] };
config.plugins.push({ name: 'readonly-motion-preview',
  // Explicit frontend fixture; never changes browser/OS preferences or production.
  transformIndexHtml: {
    order: 'pre',
    handler(html, context) {
      const params = new URL(context.originalUrl || '/', 'http://localhost').searchParams;
      const tags = [];
      if (params.get('review_motion') === 'reduced') tags.push({ tag: 'script', injectTo: 'head-prepend', children: `
        const nativeMatchMedia = window.matchMedia.bind(window);
        window.matchMedia = query => ['(prefers-reduced-motion:reduce)', '(prefers-reduced-motion)'].includes(query.replaceAll(' ', ''))
          ? { matches: true, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return true; } }
          : nativeMatchMedia(query);
      ` });
      // Freeze real CSS keyframes for visual review, never included in production.
      const phase = { assembly: 0.12, opening: 0.32 }[params.get('review_laptop')];
      if (phase) tags.push({ tag: 'style', injectTo: 'head', children: `
        .chapter-laptop-opening.is-open.motion-enabled .chapter-lid,
        .chapter-laptop-opening.is-open.motion-enabled .chapter-screen-content,
        .chapter-laptop-opening.is-open.motion-enabled.is-cinematic .chapter-laptop-camera {
          animation-play-state: paused!important;
          animation-delay: calc(var(--opening-duration) * -${phase})!important;
        }
      ` });
      return tags.length ? { html, tags } : html;
    },
  },
  configureServer(server) {
  server.middlewares.use((req, res, next) => {
    if (req.url?.startsWith('/__motion-review')) {
      const tablet = req.url.includes('tablet');
      const narrow = req.url.includes('narrow');
      const params = new URL(req.url, 'http://localhost').searchParams;
      const requested = params.get('route');
      const wide = params.get('viewport') === 'wide';
      const compact = params.get('viewport') === 'compact';
      const portrait = params.get('viewport') === 'tablet-portrait';
      const allowed = ['/', '/projects', '/profile', '/contact', '/job-match', '/cv', '/terminal', ...JSON.parse(readFileSync('.motion-preview/public-content.json', 'utf8'))['/api/projects'].map(project => `/projects/${project.slug}`)];
      const route = allowed.includes(requested) ? requested : req.url.includes('projects') ? '/projects' : '/';
      const fixture = ['success', 'failure'].includes(params.get('fixture')) ? params.get('fixture') : '';
      const reduced = params.get('motion') === 'reduced';
      const query = new URLSearchParams();
      if (fixture) query.set('review_fixture', fixture);
      if (reduced) query.set('review_motion', 'reduced');
      const source = `${route}${query.size ? `?${query}` : ''}`;
      const width = wide ? 1920 : compact ? 1366 : portrait ? 768 : tablet ? 1024 : narrow ? 320 : 390;
      const height = wide || compact ? 640 : 844;
      const scale = wide ? 0.66 : compact ? 0.92 : 1;
      res.setHeader('Content-Type', 'text/html');
      res.end(`<html><head><meta charset="utf-8"><style>body{margin:0;background:#ddd;font:14px system-ui}p{text-align:center;margin:10px}.review-frame{width:${width * scale}px;height:${height * scale}px;margin:auto}iframe{display:block;border:0;width:${width}px;height:${height}px;transform:scale(${scale});transform-origin:top left}</style></head><body><p>${reduced ? "LOCAL REDUCED-MOTION FIXTURE · " : ""}${fixture ? `LOCAL TEST FIXTURE: ${fixture} — no production requests · ` : ""}${wide ? '1920×640' : compact ? '1366×640' : tablet ? 'Tablet width' : 'Mobile width'} review — live frontend in a viewport</p><div class="review-frame"><iframe title="Portfolio responsive review" src="${source}"></iframe></div></body></html>`); return;
    }
    if (!req.url?.startsWith('/api/')) {
      const route = new URL(req.url ?? '/', 'http://localhost').pathname;
      const document = approvedDocument(route);
      if (!document || !['GET','HEAD'].includes(req.method)) return next();
      const records = JSON.parse(readFileSync('.motion-preview/public-content.json', 'utf8'))['/api/projects'];
      const card = route.startsWith('/projects/') ? projectCard(records.find(row => row.slug === route.slice('/projects/'.length))) : staticCard(route);
      if (!card) return next();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(req.method === 'HEAD' ? undefined : renderShareDocument(document, card));
      return;
    }
    if (reviewFixtures(req, res)) return;
    if (req.url.split('?')[0] === '/api/cv.pdf' && (req.method === 'GET' || req.method === 'HEAD')) {
      try {
        res.setHeader('Content-Type', 'application/pdf');
        res.end(req.method === 'HEAD' ? undefined : readFileSync('.motion-preview/public-cv.pdf'));
      } catch {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ message: 'The CV is unavailable in this preview.' }));
      }
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 403;
      res.end(JSON.stringify({ message: 'This preview is read-only. Open the live portfolio to send messages or use AI.' })); return;
    }
    try {
      const content = JSON.parse(readFileSync('.motion-preview/public-content.json', 'utf8'));
      const path = req.url.split('?')[0];
      const project = path.startsWith('/api/projects/') ? content['/api/projects'].find((item) => item.slug === path.slice('/api/projects/'.length)) : undefined;
      const body = content[path] ?? project;
      res.statusCode = body ? 200 : 404;
      res.end(JSON.stringify(body ?? { message: 'This endpoint is unavailable in the read-only preview.' }));
    } catch {
      res.statusCode = 503;
      res.end(JSON.stringify({ message: 'Run npm run preview:content to prepare the public CMS snapshot.' }));
    }
  });
}});
export default config;
