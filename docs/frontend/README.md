# Frontend implementation status

## Status key

- **Verified** means present in this checkout and confirmed from source, configuration, or the lockfile.
- **Proposed** means a frontend architecture choice for implementation review; it is not implemented unless explicitly marked verified.
- **Future integration** means it depends on a capability that does not exist yet.
- **Deferred** means excluded from the current frontend implementation scope.

These labels describe the Stage 5.3 frontend implementation inspected on 2026-12-03. Backend API contracts remain authoritative and are not changed by this documentation.

## Verified baseline

| Area | Verified state |
|---|---|
| Framework | `frontend/package.json`, `frontend/package-lock.json`, and installed packages agree on Next.js `16.4.6`, React `19.3.0`, and React DOM `19.3.0`. |
| Router | Next.js App Router under `frontend/src/app`. The root layout, skip link, top utility bar, sticky header, desktop disclosure navigation, mobile drawer, and global footer are implemented. Public routes include `/`, `/pages/[slug]`, `/projects`, `/projects/[slug]`, `/news`, `/news/[slug]`, `/careers`, `/careers/[slug]`, and `/contact`. |
| Homepage | `src/app/page.tsx` renders Hero Slider, About Teaser, Core Values, Featured Projects, and Latest News and Events in that order. Sections receive homepage slices as props and do not fetch independently. Project and news cards link to detail routes only for backend-provided slugs. |
| Cache Components | `frontend/next.config.ts` has `cacheComponents: true` and `partialPrefetching: true`. This setting is enabled in the current checkout; the content caching design below is proposed. |
| API | Django exposes anonymous read endpoints under `/api/v1/`, plus `/api/health/`. Homepage payload has no navigation key. |
| Frontend integration | `src/lib/api/` contains the server-only `apiGet` client, `DJANGO_API_BASE_URL` validation, `/api`-preserving URL joining, safe `ApiError` categories, timeout handling, serializer-derived contracts, request-scoped domain readers, and paginated all-office retrieval. `next.config.ts` scopes remote image optimization to the API origin's `/media/**` path. |
| Stage 5.4 routes and footer | CMS, projects, news, careers, and read-only contact routes are implemented. The footer uses the approved two-tone palette and existing API data. Exact Amharic wording remains a content-owner dependency and was not invented. |
| Validation | The Stage 5.4 implementation record reports 20 files / 195 tests. Current Stage 6 local validation passes 21 frontend test files / 203 tests, ESLint, `npx tsc --noEmit`, and an isolated clean production build. See the [production deployment readiness handoff](../architecture/operations/production-deployment.md) for exact commands, local API/browser outcomes, and limitations. |
| Stage 6 integration | Local API smoke checks and Django system, migration-drift, and 206-test checks pass. No approved staging/production API or deployment host is configured; populated content/media and deployed integration remain unverified. See the [production deployment readiness handoff](../architecture/operations/production-deployment.md). |
| Contact write | `POST /api/v1/contact/inquiries/` is conditional and disabled by default. Submission is deferred. |
| Stage 5.4 | The approved public content routes, contact page, and footer refinement are implemented. See the [implementation record](stage-5.4-plan.md#22-implementation-and-validation-record). |

## Content source

All public page content is read from the Django API through the server-only
`DJANGO_API_BASE_URL`. The former local mock-data switch and its fixtures have
been removed; the frontend no longer contains runtime company content or a
fixture fallback. Empty API lists and missing optional sections render their
existing empty states. Populate and publish content through Django Admin to
review populated layouts.

## Frontend documentation set

- [Architecture and route ownership](architecture.md)
- [API contracts and data fetching](api-contracts.md)
- [SEO, sitemap, and cache policy](seo-and-cache.md)
- [Stage 5.3 corporate UI and homepage plan](stage-5.3-plan.md) *(implemented; homepage behavior retained)*
- [Stage 5.4 public content routes and footer plan](stage-5.4-plan.md) *(implemented; exact Amharic wording remains pending)*
- [Production deployment readiness handoff](../architecture/operations/production-deployment.md) *(provider-neutral; staging/production configuration remains pending)*
- [System context](diagrams/system-context.mmd)
- [Frontend containers](diagrams/frontend-containers.mmd)
- [Frontend components](diagrams/frontend-components.mmd)
- [Route ownership](diagrams/route-ownership.mmd)
- [Homepage request sequence](diagrams/homepage-request.mmd)
- [CMS detail request sequence](diagrams/cms-detail-request.mmd)
- [Cache and future invalidation](diagrams/cache-invalidation-future.mmd)
- [Deferred contact submission](diagrams/contact-submission-deferred.mmd)
- [Paginated sitemap generation](diagrams/sitemap-pagination.mmd)

## Not included

The implemented baseline includes the Stage 5.2 frontend foundation, Stage 5.3 corporate homepage, and the approved Stage 5.4 public routes. Sister-company routes, a videos index, content caching, sitemap generation, webhook delivery, authentication, maps, and contact submission remain deferred. See the [canonical API endpoint catalogue](../architecture/api/endpoint-catalog.md) and [backend local development handoff](../architecture/operations/local-development.md).
