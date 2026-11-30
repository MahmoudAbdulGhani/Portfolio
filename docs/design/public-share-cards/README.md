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

The home and supporting documents are static. A project request checks the same publication flags as the existing public API and reuses the compiled app shell. A successful project document can be cached at Vercel for up to 60 seconds. Underlying gallery and portrait assets, the existing interactions and database records are untouched.

- `npm run build` retains the local preview entry. `npm run build:vercel` moves the public root behind the Vercel root rules so a physical index cannot mask a featured selection. The share function includes the compiled neutral shell.
- `node --test tests/share-document.test.mjs` after building checks the shipped handler and actual JPEGs, GET/HEAD, the HTML returned to ordinary clients and LinkedIn/X user agents, hidden and slow records, and the production packaging rules.
- Browser checks exercise selected Collection → case study → Projects → Back, a missing route, and the complete User Management gallery. The eight current public CMS records were also checked separately against the compiled renderer. These checks do not claim that a social platform has refreshed its own cache.
- To regenerate all artwork and this contact sheet, run `npm run images:share -- --proof`. The JPEGs are committed so generation is not part of a normal build. Bump the card directory version when replacing published artwork.

After production promotion, inspect the initial HTML and fetch its image on the public domain. For an existing LinkedIn share, use LinkedIn’s [Post Inspector](https://www.linkedin.com/post-inspector/) to request a fresh preview. [Open Graph protocol](https://ogp.me/) · [LinkedIn image requirements](https://www.linkedin.com/help/linkedin/answer/a521928/make-your-website-shareable-on-linkedin).
