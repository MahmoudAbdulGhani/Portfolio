# What a shared portfolio link shows

Previously, the first HTML response for the homepage, JobPilot and Lobby said “Portfolio” and “Professional portfolio.” and supplied no image. A social crawler did not see the title that React added later.

![All nine cards at 360 pixels each](./review.jpg)

The first card is the Collection. Each of the eight project cards pairs a short title with the complete existing gallery cover. The JPEGs are 1200 × 630 and 34–69 KiB; the cards do not load as part of the visible page. The displayed text uses the portfolio’s existing Manrope and IBM Plex Mono.

| Link | Expected preview |
| --- | --- |
| `/` | Mahmoud Hussein Abdul Ghani, Full-Stack Software Engineer; the three sculptures |
| `/projects/:slug` | The published project’s title, case description, cover and alt text |
| `/?project=jobpilot-ai`, `/?project=lobby`, or the Cedar selection | Same card as its case study. The visitor still opens the Collection, and the canonical URL is the reader. |
| Projects, Profile, Contact, Job Match, CV or Terminal | The page’s own title and description with the Collection artwork |
| A newly published project without reviewed artwork | Its public CMS name and description with the Collection artwork |
| A hidden, missing or unavailable project | No project card; an uncacheable 404 or retryable 503. Review and admin paths remain excluded. |

## Delivery and checks

The home and supporting documents are static. Project documents are served by the existing Express function, using the same publication rules as the public project list. Their script and stylesheet are copies of that release’s actual Vite entry files, in the same directory as the original chunks. The two stable names revalidate on each visit. The function does not need a frontend build directory at runtime. A successful project document can be cached at Vercel for up to 60 seconds.

- `npm run build` retains the local preview entry. `npm run build:vercel` moves the public root behind the Vercel root rules so a physical index cannot mask a featured selection.
- `node --test tests/share-document.test.mjs` after building checks the shipped handler and actual JPEGs, GET/HEAD, the HTML returned to ordinary clients and LinkedIn/X user agents, hidden and slow records, and the production packaging rules.
- Browser checks exercise selected Collection → case study → Projects → Back, a missing route, and the complete User Management gallery. The eight current public CMS records were also checked separately against the compiled renderer. These checks do not claim that a social platform has refreshed its own cache.
- To regenerate all artwork and this contact sheet, run `npm run images:share -- --proof`. The JPEGs are committed so generation is not part of a normal build. Bump the card directory version when replacing published artwork.

After production promotion, inspect the initial HTML and fetch its image on the public domain. For an existing LinkedIn share, use LinkedIn’s [Post Inspector](https://www.linkedin.com/post-inspector/) to request a fresh preview. [Open Graph protocol](https://ogp.me/) · [LinkedIn image requirements](https://www.linkedin.com/help/linkedin/answer/a521928/make-your-website-shareable-on-linkedin).

## Production routing incident · November 30, 2026

On the public deployment of `a6fd126`, the seven fixed pages returned their correct share metadata and all nine JPEGs matched the approved bytes. All eight `/projects/:slug` links and three selected Collection links returned HTTP 404 on a fresh request. In Chrome, clicking Collection → Lobby → Open case study worked; opening the same `/projects/lobby` URL in a new tab displayed `Cannot GET /projects/lobby`. The public sitemap returned the same Express 404, while `/api/sitemap.xml` returned valid XML. The public static `robots.txt` did not advertise it.

The earlier test mounted the generator by itself. Changing it to request the actual deployed `api/index.js` entry reproduced the 404. The fix routes the original reader and Collection URLs through that entry, serves the same sitemap handler at both URLs and advertises the production sitemap in `robots.txt`. Direct links ending in `/` also returned 404 in production. Public reader and page URLs now redirect to their canonical spelling; API, asset and private routes are unaffected. The packaged-function test deliberately has no `dist` folder. The browser regression uses Vercel’s official route compiler, fixture CMS records and the real JS/CSS and Express entry to open, navigate and refresh at 390px and 1440px.

To verify a live release without submitting anything or incrementing project view counts:

```sh
node scripts/check-deployed-share.mjs https://mahmoud-portfolio-omega.vercel.app
```

This checks the raw HTML, canonical URLs and artwork for every published case, all three Collection links, the seven fixed pages, all nine original JPEGs, both app assets, sitemap, robots and a missing project. The regression suite also runs this check against a compiled local release. An authenticated Preview, a fixture run and an actual public post are different tests; this command does not publish a post or claim to clear platform caches.
