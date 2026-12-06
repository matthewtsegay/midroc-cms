# Stage 5.4 — Public Content Routes and Footer Refinement

> **Status: IMPLEMENTED (2026-12-03).** The approved frontend route scope and
> footer refinement are implemented. Exact Amharic wording remains a content
> dependency. Django is not modified.

## 1. Stage objective

Stage 5.4 will convert the approved Stage 5.3 homepage and navigation shell into
a small set of usable public corporate routes. The stage will:

- implement CMS detail pages behind existing `PAGE` and
  `about_teaser.href` links;
- connect the existing project and news cards to real published content;
- implement the existing Careers utility/navigation destination;
- add a read-only contact locations page that reuses the Stage 5.3 contact
  reader;
- refine the existing footer into the approved two-tone forest-green design
  without inventing Amharic copy or map behavior.

This stage is intentionally about public discovery and detail rendering. It
does not change Django, add authentication, or add contact submission.

## 2. Current architecture baseline

The following Stage 5.3 behavior remains authoritative and intact:

- Next.js App Router under `frontend/src/app`;
- Next.js 16.4.6 and React 19.3.0;
- Server Components by default;
- small client islands only where interaction is required;
- server-only `apiGet()` and `DJANGO_API_BASE_URL` handling;
- exact serializer-derived snake_case TypeScript contracts;
- module-level React `cache()` readers;
- request memoization via the existing API modules;
- existing `cache: "no-store"` server reads and no cross-request cache;
- existing global header, footer, loading, error, and not-found boundaries;
- image optimization restricted to the API-origin `/media/**` path;
- `cacheComponents: true` and `partialPrefetching: true`;
- existing `bg-brand-*` and `text-brand-*` Tailwind theme tokens.

Implemented routes are `/`, `/pages/[slug]`, `/projects`, `/projects/[slug]`,
`/news`, `/news/[slug]`, `/careers`, `/careers/[slug]`, and `/contact`.
Navigation `href` values remain unchanged; the approved internal destinations
now have corresponding routes.

## 3. Backend capability inventory

All pagination in this section uses DRF page-number pagination:
`{count, next, previous, results}`, default page size 12, and maximum page size
50.

| Domain | Endpoint | Method | Serializer(s) | Public visibility and pagination | Filters | Identifier / nulls |
|---|---|---|---|---|---|---|
| CMS page | `/api/v1/pages/{slug}/` | GET | `ContentPageDetailSerializer`, `ContentSectionSerializer` | Published pages only; no list pagination | None | `{slug}`; nullable `banner_image`; sections omit inactive records |
| Project categories | `/api/v1/project-categories/` | GET | `ProjectCategorySerializer` | Active categories; paginated | None implemented | category `slug`; nullable/blank text can exist |
| Projects | `/api/v1/projects/` | GET | `ProjectListSerializer`, `ProjectCategorySummarySerializer`, `ProjectImageSerializer` | Published projects in active categories; paginated | `category` (`category.slug`), `status=PLANNED|ONGOING|COMPLETED|SUSPENDED`, `featured=true|false`, `published_from`, `published_to`, `ordering=-published_at|published_at|title|category` | record `slug`; many summary fields may be blank or nullable |
| Project detail | `/api/v1/projects/{slug}/` | GET | `ProjectDetailSerializer` | Published project in active category; no list pagination | None | `{slug}`; description is always present; null/empty dates and progress possible; `images[]` |
| News | `/api/v1/news/` | GET | `NewsArticleListSerializer` | Status `PUBLISHED`; paginated | `content_type=NEWS|EVENT`, `published_from`, `published_to`, `year`, `ordering=-published_at|published_at|title` | record `slug`; `published_at` must exist for a valid published record |
| News detail | `/api/v1/news/{slug}/` | GET | `NewsArticleDetailSerializer`, `NewsMediaSerializer` | Status `PUBLISHED`; no pagination | None | `{slug}`; `media[]`; image `file` can be null, video `file` is null |
| Videos | `/api/v1/videos/` | GET | `VideoSerializer` | Published-article video media; paginated | `article`, `published_from`, `published_to`, `ordering=-published_at|published_at|display_order|-display_order|article_title` | derived from article slug + media, no detail endpoint |
| Sister companies | `/api/v1/sister-companies/` | GET | `SisterCompanyListSerializer` | Active companies; paginated | None implemented | record `slug`; nullable `logo`; `website_url` can be blank |
| Sister company detail | `/api/v1/sister-companies/{slug}/` | GET | `SisterCompanyDetailSerializer`, `SisterCompanySectionSerializer` | Active company; active sections; no pagination | None | `{slug}`; nullable images; SEO fields can be blank |
| Careers | `/api/v1/careers/` | GET | `JobOpeningListSerializer` | Status `OPEN`; paginated | `department`, `employment_type=FULL_TIME|PART_TIME|CONTRACT|INTERNSHIP|TEMPORARY`, `location`, `closing_before`, `closing_after`, `ordering=-published_at|published_at|closing_date|-closing_date|title` | record `slug`; blank department/employment/location and nullable closing/published dates |
| Career detail | `/api/v1/careers/{slug}/` | GET | `JobOpeningDetailSerializer` | Status `OPEN`; no pagination | None | `{slug}`; nullable closing date; requirements can be blank |
| Contact locations | `/api/v1/contact/locations/` | GET | `OfficeLocationSerializer`, `ContactChannelSerializer` | Active offices and public channels; paginated | None; first/primary-office selection is frontend responsibility | no detail identifier; primary is first and location `is_primary`; coordinate fields nullable; map URL can be blank |
| Contact inquiry | `POST /api/v1/contact/inquiries/` | POST | `ContactInquiryCreateSerializer`, `ContactInquiryCreatedSerializer` | Conditional route; disabled by default; throttle 5/hour | N/A | creates a private inquiry; no public read |

### Publication and visibility evidence

- CMS: `ContentPage.status=PUBLISHED` is required.
- Projects: `is_published=True` and `category.is_active=True`.
- News: `status=PUBLISHED`; drafts and archived records are excluded.
- Sister companies: `is_active=True`; detail sections must be active.
- Careers: `status=OPEN`; drafts and closed jobs are excluded and detail is
  `404`.
- Contact: offices require `is_active=True`; channels require
  `is_public=True`.
- Hidden records return `404`, not `403`.

### Existing navigation destinations

Stage 5.3 established these navigation behaviors:

- Django `PAGE` items emit `/pages/{slug}` for published pages.
- homepage `about_teaser.href` is `/pages/{slug}`;
- `INTERNAL` links preserve the configured internal `href`, for example
  `/projects`, `/news`, `/careers`, or `/contact`;
- `EXTERNAL` links preserve safe absolute HTTP(S) URLs;
- `NONE` links are non-clickable.

Stage 5.4 must not rewrite these values. A supported backend href will be
implemented at the matching frontend route. Unsupported configured destinations
must remain visible only according to Stage 5.3 fallback behavior and reach the
global not-found boundary.

## 4. Recommended Stage 5.4 scope

Implement a logically connected **About, Projects, News, Careers, and Contact**
stage:

1. `/pages/[slug]` — published CMS page detail;
2. `/projects` and `/projects/[slug]` — published project discovery/detail;
3. `/news` and `/news/[slug]` — published news and event discovery/detail;
4. `/careers` and `/careers/[slug]` — open job discovery/detail;
5. `/contact` — public office and public-channel information;
6. footer refinement — approved two-tone forest-green layout and existing real
   footer data, while preserving the global layout.

This scope is selected because it:

- covers the verified CMS About link and career utility destination;
- activates project and news cards that already exist on the homepage;
- uses complete paginated and detail contracts without backend changes;
- reuses existing shared cards, API client, navigation, contact, and layout
  components;
- avoids domains for which a separate UX decision or enumeration contract is
  missing;
- keeps the implementation within normal Next.js route and server-reader work.

The route scope is final. `/sister-companies`, `/companies`, `/videos`,
separate CMS indexes, sitemap routes, authentication, and inquiry submission
are excluded.

## 5. Explicit exclusions

Stage 5.4 will **not** implement:

- sister company index or detail routes;
- `/videos` or a media-only page;
- core-values or awards index routes;
- sitemap generation or generated sitemap files;
- publish webhooks or tag/path invalidation;
- authentication or staff login;
- contact inquiry submission;
- map embedding;
- a CMS page index;
- a full-text search service;
- client-side pagination or route-dependent client state;
- newly invented Amharic copy;
- new third-party UI or CMS dependencies.

## 6. Deferred features

| Feature | Reason for deferral | Future dependency |
|---|---|---|
| `/companies`, `/companies/[slug]` | Complete backend exists, but existing navigation evidence does not establish a required main-menu destination and the group card/IA needs separate approval | Approved navigation placement and IA |
| `/videos` | Backend is complete, but no existing navigation destination requires it | Approved media/navigation design |
| Awards/core-values separate pages | Backend endpoints exist, but homepage already owns core values and awards lack an approved route | Approved corporate IA |
| CMS page index | Backend has detail-by-slug only; no public list endpoint exists | Future CMS index contract or approved static slug source |
| Sitemap | CMS slugs cannot be enumerated and no caching/revalidation integration exists | Paginated discovery plus publish invalidation policy |
| Contact submission | Route is optional and disabled; no approved privacy, UX, or email workflow | Explicit enablement and security/UX review |
| Map embed | The Stage 5.4 contact scope explicitly excludes maps and map embeds | Future approved map/privacy implementation |
| Amharic footer content | No Amharic text or exact wording exists in source | Exact approved wording and placement |

## 7. Route definitions

| Route | Purpose | Dynamic parameter | Backend source | Reader(s) | Loading / error / 404 |
|---|---|---|---|---|---|
| `/pages/[slug]` | Published CMS content page with ordered active sections | `slug` from a published CMS navigation item or `about_teaser.slug/href` | `GET /api/v1/pages/{slug}/` | `getContentPage(slug)` | Segment loading boundary; existing/global error boundary; `404` on `ApiError` HTTP 404 or missing published record |
| `/projects` | Project cards, category/status filters, pagination | none | `GET /api/v1/projects/`, optionally `GET /api/v1/project-categories/` | `getProjects(params)`, `getProjectCategories(params)` | Segment loading boundary; safe 400 handling for invalid controls; empty state; existing error boundary |
| `/projects/[slug]` | Full project summary, detail, metadata, and image gallery | `slug` from published project list/cards | `GET /api/v1/projects/{slug}/` | `getProject(slug)` | Segment loading boundary; global error; `404` for unpublished/missing slug |
| `/news` | News/event list with content-type/date filters and pagination | none | `GET /api/v1/news/` | `getNews(params)` | Segment loading boundary; safe 400 handling; empty state; existing error boundary |
| `/news/[slug]` | News/event body and ordered media | `slug` from published news list/homepage | `GET /api/v1/news/{slug}/` | `getNewsArticle(slug)` | Segment loading boundary; global error; `404` for hidden/missing slug |
| `/careers` | Open-job list and filters | none | `GET /api/v1/careers/` | `getCareers(params)` | Segment loading boundary; safe 400 handling; “No open roles” empty state; existing error boundary |
| `/careers/[slug]` | Open job description and requirements | `slug` from open-job list/homepage | `GET /api/v1/careers/{slug}/` | `getCareer(slug)` | Segment loading boundary; global error; `404` for closed/draft/missing slug |
| `/contact` | All office locations and public contact channels | none | `GET /api/v1/contact/locations/` across all pages | `getAllOfficeLocations()` | Segment loading boundary; empty office/channel state; existing error boundary; no submission UI |

### List-page behavior

The projects, news, and careers list pages are Server Component pages. Filters
are read from the server-side route `searchParams` and converted only into
verified Django query parameters. No list page will use client-side fetching
or add a stateful client component.

- projects use the allowlist `category`, `status`, `featured`, `published_from`,
  `published_to`, `ordering`, `page`, and `page_size`;
- news uses the allowlist `content_type`, `published_from`, `published_to`, `year`,
  `ordering`, `page`, and `page_size`;
- careers use the allowlist `department`, `employment_type`, `location`,
  `closing_before`, `closing_after`, `ordering`, `page`, and `page_size`;
- Previous and Next links preserve every active, verified filter and
  `page_size`; they change only `page`;
- pagination links use validated local page state and DRF `previous`/`next`
  only to determine whether a link is available. Do not fetch or blindly trust
  arbitrary absolute URLs from those response fields;
- do not propagate arbitrary query parameters into API requests or links;
- the complete `{count, next, previous, results}` envelope remains the
  TypeScript and presentation contract;
- no “load more” control or infinite scrolling is introduced;
- invalid filter values receive a safe 400-style state and are not sent to
  Django as unvalidated arbitrary values;
- when `results` is empty, render a meaningful domain-specific state such as
  “No projects match these filters”, “No news or events are available”, or
  “No open positions are available” rather than fabricated records.

### Route pattern validation

The pre-implementation inventory found no existing `pages`, `projects`,
`news`, `careers`, or `contact` route folders or route groups. The implemented
route tree was subsequently verified by the production build. Dynamic slugs
come from backend `SlugField` values and are never synthesized in frontend
code. `/news/[slug]` uses the news article slug, not a separate media or video
identifier. `/careers/[slug]` uses open-job slugs only.

## 8. Backend endpoint mapping

For all list routes, preserve the DRF response envelope and pass only the
route-specific verified filter allowlist, `page`, and `page_size`. Do not
invent names, silently coerce backend choices, or pass arbitrary query
parameters through even though Django may ignore unknown parameters.

Previous and Next links derive their enabled state from the DRF response:
`previous !== null` and `next !== null`. Preserve all active verified filters
and `page_size`, changing only `page`. Generate page values from validated
local page state; do not fetch arbitrary absolute `next` or `previous` URLs.
Continue to use the existing server-only `apiGet()` client, `cache: "no-store"`,
and request-scoped React `cache()` wrappers.

| Route | HTTP call | Accepted response | Omitted/nullable handling |
|---|---|---|---|
| `/pages/[slug]` | `GET /api/v1/pages/{slug}/` | `ContentPageDetail` | null banner omitted; empty SEO fields not treated as metadata; only active sections are returned |
| `/projects` | `GET /api/v1/projects/?...` | `PaginatedResponse<ProjectList>` | null cover/dates/progress/start/end and blank text handled locally |
| `/projects/[slug]` | `GET /api/v1/projects/{slug}/` | `ProjectDetail` | nullable and blank fields; omit absent cover/gallery items |
| `/news` | `GET /api/v1/news/?...` | `PaginatedResponse<NewsArticleList>` | list has no image or media field; cards remain text-only |
| `/news/[slug]` | `GET /api/v1/news/{slug}/` | `NewsArticleDetail` | use `media[].file` for `IMAGE`; use `media[].external_url` as an ordinary external link for `VIDEO`; do not call `/videos/` |
| `/careers` | `GET /api/v1/careers/?...` | `PaginatedResponse<JobOpeningList>` | blank optional fields and nullable close/publish dates omitted |
| `/careers/[slug]` | `GET /api/v1/careers/{slug}/` | `JobOpeningDetail` | blank requirements and nullable closing date handled locally |
| `/contact` | `GET /api/v1/contact/locations/?page={n}` for each page | `PaginatedResponse<OfficeLocation>` | follow trusted page-number requests until `next` is `null`; do not assume `page_size=50` includes all locations |

## 9. TypeScript contract requirements

The existing `PaginatedResponse<T>`, project, news, career, CMS, navigation, and
contact interfaces remain the source of truth. Add only missing domain readers;
do not duplicate or reshape contract interfaces already in
`frontend/src/lib/api/types.ts`.

No model field should be renamed to camelCase. The only normalization permitted
is a presentation-only view model such as sorted channels or safe link resolution.

Required existing contracts:

- `ContentPageDetail`, `ContentSection`;
- `ProjectCategory`, `ProjectList`, `ProjectDetail`, `ProjectImage`;
- `NewsArticleList`, `NewsArticleDetail`, `NewsMedia`;
- `JobOpeningList`, `JobOpeningDetail`;
- `OfficeLocation`, `ContactChannel`;
- `PaginatedResponse<T>`.

Readers must explicitly include their return types and preserve backend `null`
and optional-field behavior. `open_jobs` remains optional and is not needed on
new routes.

## 10. API reader responsibilities

Create no duplicate generic client behavior:

| File | Responsibility |
|---|---|
| `lib/api/pages.ts` | `getContentPage(slug)` with request-scoped `cache()` around `apiGet<ContentPageDetail>("/v1/pages/${encodeURIComponent(slug)}/")` |
| `lib/api/projects.ts` | `getProjectCategories()` and `getProjects(searchParams)` / `getProject(slug)`; only verified query keys |
| `lib/api/news.ts` | `getNews(searchParams)` and `getNewsArticle(slug)` |
| `lib/api/careers.ts` | `getCareers(searchParams)` and `getCareer(slug)` |
| `lib/api/contact.ts` | remain the owner of office readers; add a request-scoped `getAllOfficeLocations()` reader that follows the fixed `/v1/contact/locations/` endpoint with validated page numbers until `next` is `null`; add no inquiry or write API |

Slug path segments will be encoded with `encodeURIComponent`; route validation
should prevent a slash or malformed slug from constructing an API path.
Search parameters are server-side and should be validated against documented
whitelists before calling `apiGet`.

Paginated readers construct requests only for fixed, verified endpoints and
validated page numbers. Treat DRF `next` as evidence that another page exists,
not as a URL to fetch. The contact reader increments a validated page number
and continues until `next` is `null`.

Each domain reader will use `apiGet` with `cache: "no-store"` for now. Any
future cross-request caching will be a separate, documented cache policy and
must not alter the existing request-memoized reader behavior.

The existing `getOfficeLocations()` and `getPrimaryOfficeLocation()` readers
remain intact for the footer. The contact page uses `getAllOfficeLocations()`
to display every location; do not change footer data fetching just to support
that page. A `page_size=50` request does not guarantee all locations fit in one
page.

## 11. Component and directory structure

Preserve existing shared components and use domain folders for route-specific
presentation:

```text
frontend/src/
├── app/
│   ├── pages/[slug]/page.tsx
│   ├── projects/
│   │   ├── page.tsx
│   │   └── [slug]/page.tsx
│   ├── news/
│   │   ├── page.tsx
│   │   └── [slug]/page.tsx
│   ├── careers/
│   │   ├── page.tsx
│   │   └── [slug]/page.tsx
│   └── contact/page.tsx
├── components/
│   ├── pages/
│   ├── projects/
│   ├── news/
│   ├── careers/
│   ├── contact/
│   ├── shared/
│   └── layout/Footer.tsx
└── lib/api/
    ├── client.ts
    ├── types.ts
    ├── pages.ts
    ├── projects.ts
    ├── news.ts
    ├── careers.ts
    └── contact.ts
```

Suggested responsibilities:

- `components/shared/Pagination.tsx` — server-rendered page links using the
  response `next`/`previous` envelope and explicit validated page numbers;
  Previous and Next labels are accessible and disabled/omitted at boundaries;
- `components/projects/ProjectGrid.tsx` — reuse `ProjectCard.tsx`;
- `components/projects/ProjectGallery.tsx` — server-only image display;
- `components/news/NewsGrid.tsx` — reuse or extend `NewsCard.tsx` only where it
  remains faithful to the list contract;
- `components/news/NewsMediaList.tsx` — display detail `media[]` image media
  and ordinary external video links; this is not a video gallery or player;
- `components/careers/JobList.tsx`, `JobDetail.tsx`;
- `components/contact/OfficeGrid.tsx`, `ContactChannels.tsx`;
- `components/pages/CmsSection.tsx` — layout switch for actual
  `layout_type` values.

No duplicate project/news API or card implementation may be introduced.
`ProjectCard.tsx` and `NewsCard.tsx` are the existing shared presentation
owners. Detail routes must not fake a link or button on unsupported fields.

## 12. Data-fetching strategy

- Server Component pages fetch their domain data.
- Module-level React `cache()` wrappers deduplicate reads within one render.
- Navigation and footer reads remain separate and reuse existing readers.
- Project/news/career list pages fetch only their list endpoints plus any
  category data actually needed for controls.
- Dynamic detail pages fetch one detail endpoint only; a detail route must not
  fetch the corresponding list to resolve a slug.
- Page, project, news, career, and contact reads stay server-only.
- Keep client islands only for genuinely interactive controls already approved
  by the component plan; do not make whole route pages client components.
- Pagination and server-side filter controls are rendered through Server
  Components. Native form submission or links may change the route query
  string; no client API fetching is introduced.
- Navigation must continue to be one `getMainNavigation()` call for the render.
- The footer will continue to reuse `getHomePage()`, `getMainNavigation()`, and
  `getPrimaryOfficeLocation()`.

## 13. Loading, error, and not-found behavior

- Add route-segment `loading.tsx` only where it provides a stable, domain-shaped
  skeleton. Reuse the existing global loading boundary for routes that do not
  need a distinct frame.
- Unexpected API failures remain in `error.tsx` at the smallest relevant
  segment; no Django response body or raw URL is displayed.
- HTTP 404 from detail readers maps to `notFound()`.
- CMS pages, projects, news, and careers use `404` for hidden records.
- Invalid filter choices return a user-safe validation state; do not display raw
  Django 400 payloads.
- Empty list results render a reviewed empty state, not fabricated entries.
- Null images, empty arrays, and blank optional text are omitted honestly.
- Contact lists empty office or channel sets as unavailable, with no map.

## 14. Metadata and SEO strategy

No route may invent page title or description fields.

- Root metadata remains the current site-level title/description baseline.
- CMS detail metadata uses non-empty `seo_title` and `seo_description` first.
  If either is empty, use the corresponding non-empty visible `title` and
  `introduction` fields as fallbacks.
- Sister-company SEO fields are not used because that route is deferred.
- Project metadata uses the visible `title` and `summary`.
- News metadata uses the visible `title` and `summary`.
- Career metadata uses the visible `title` and `description`.
- Contact metadata uses a title based on the visible “Contact” page name and
  actual site-level copy only if it is already available.
- SEO values never replace or suppress the visible page heading.
- No canonical URL is invented or generated from a Django absolute URL, API
  `next` URL, build host, or environment guess.
- No route invents publication dates or SEO fields.
- Backend `published_at` is display data only unless a separate approved
  metadata policy is introduced; no route fabricates `lastModified`.
- Sitemap generation remains excluded.

### News media behavior

The news list endpoint and `NewsArticleListSerializer` expose no image or media
field. Listing cards remain text-only. News detail renders only the `media[]`
collection from `GET /api/v1/news/{slug}/`; it does not call the separate
`/api/v1/videos/` endpoint.

- For `media_type=IMAGE`, use `media[].file` with the existing `next/image`
  configuration and API-origin `/media/**` allowlist.
- For `media_type=VIDEO`, use `media[].external_url` as an ordinary external
  link. Do not embed videos, create a video player, or create a video gallery.
- `NewsMediaSerializer` exposes no `alt_text`. Do not automatically treat
  `caption` as equivalent to image alt text. Use meaningful alt text only when
  an approved image description is available. Use `alt=""` only when the image
  is genuinely decorative or its information is already conveyed by nearby
  content. Do not invent descriptive text.
- No Django model or serializer changes are part of this frontend stage.

## 15. Responsive and accessibility requirements

- Use semantic `<main>`, `<article>`, `<nav>`, `<section>`, `<ul>`, and
  `<address>` elements.
- Every page has one clear heading and a skip-link-compatible layout.
- Preserve existing keyboard/focus patterns in cards and navigation.
- Filters use native labels and controls, visible focus rings, and no client
  menu-only treatment.
- Pagination links have a clear accessible name and expose current page state.
- Images use real backend `alt_text`/`image_alt` fields when those fields exist.
  News media has no `alt_text`; follow the specific news image accessibility
  rules in Section 14 and never invent a description.
- External media and external websites communicate new-tab behavior only when
  applicable.
- Layout remains single-column at narrow widths and progressively expands with
  existing Tailwind breakpoints.
- Respect `prefers-reduced-motion`.

## 16. Footer color refinement requirements

The footer refinement is a direct change to [Footer.tsx](../../frontend/src/components/layout/Footer.tsx)
and [globals.css](../../frontend/src/app/globals.css). It will not claim that
the new card or Amharic content already exists.

Primary approved palette:

| Role | Hex |
|---|---|
| Main footer background, left/center regions | `#1A4D38` |
| Right overlapping card | `#1E6B46` |
| Gold accent | `#C9A227` |

Required source changes:

- add explicit footer CSS tokens in `globals.css`, for example
  `--brand-footer-main: #1A4D38` and
  `--brand-footer-card: #1E6B46`, exposed through `@theme inline`;
- change `FooterView`'s top-level footer background from
  `bg-brand-dark` to the new main-footer token;
- implement the brighter right-side card as the responsive presentation region
  for the existing `Get in Touch` content, preserving the API-provided public
  channel labels and values; no overlapping card exists in the current source;
- keep the main/footer regions and existing office, navigation, and contact
  data responsibilities intact; do not add fictional card copy;
- keep existing gold text/links on `--brand-gold`; existing
  `--brand-gold: #c9a227` already matches the requested accent;
- update ring offsets and borders that currently use `ring-offset-brand-dark`
  or white-opacity borders so the card and fallback remain visually consistent;
- update `FooterFallback` to use the main-footer token rather than
  `bg-brand-dark`;
- do not change footer API responsibilities or remove `Container`.

The right card must appear visibly brighter than the main footer and overlap
the main footer in a responsive two-tone composition. It must not obscure
content, escape the viewport, or introduce a decorative z-index treatment.
On compact layouts, the card becomes a normal stacked/bracketed region rather
than relying on negative offsets or overflow.

### Amharic content dependency

No Amharic text exists in the frontend source. Stage 5.4 **must not invent** it.
The exact approved Amharic wording remains pending. If Amharic copy is supplied
later, implementation must receive it explicitly, including:

- every label;
- every sentence;
- exact punctuation and diacritics;
- whether the English and Amharic text appear together;
- where Amharic appears on mobile and desktop.

Until this wording is supplied, only the layout and exact color tokens may be
planned; no text claim or translation may be added.

### Contact page behavior

The contact page is read-only and uses `getAllOfficeLocations()` from the
existing `lib/api/contact.ts` domain module. It renders all active office
locations and public channels, following DRF pagination until `next` is
`null`. The reader uses the existing server-only API client and a fixed
`/v1/contact/locations/` endpoint with validated, incrementing `page` values;
it uses `next` only to determine whether another page exists and never fetches
the returned absolute URL. Do not assume `page_size=50` guarantees one-page
completeness.

The existing `getOfficeLocations()` and `getPrimaryOfficeLocation()` behavior
used by the footer remains unchanged. Do not unnecessarily change the footer's
data fetching. The contact page does not render `map_embed_url`, latitude,
longitude, an iframe, an embedded map, or inquiry submission controls.

## 17. Testing strategy

Use the existing Vitest and React static-markup test patterns, plus targeted
reader tests:

- verify every route's source calls the expected reader and endpoint;
- verify `404` behavior for `ApiError` HTTP 404;
- verify pagination, filters, and empty states;
- verify CMS layout switching and inactive sections already omitted by API;
- verify project cards are now linked to `/projects/[slug]` only when real slugs
  exist;
- verify news cards link to `/news/[slug]` only for real slugs;
- verify career cards link to `/careers/[slug]` only for open jobs;
- verify homepage behavior remains unchanged;
- verify no project/news detail link is rendered without a slug;
- verify Previous and Next preserve all active allowlisted filters and
  `page_size`, change only `page`, and discard unrelated query parameters;
- verify no pagination reader fetches arbitrary absolute DRF `next` or
  `previous` URLs;
- verify `getAllOfficeLocations()` follows multiple pages through `next=null`
  and that the footer continues using the unchanged primary-office reader;
- verify news list cards remain text-only and detail image alt behavior does not
  infer alt text from `caption`;
- verify footer colors/tokens, two-tone structure, fallback, and absence of
  invented Amharic text;
- verify safe external and internal navigation href preservation;
- verify no contact write reader or form is introduced;
- verify news image media uses the existing image configuration and video media
  renders only as ordinary external links;
- verify footer card responsiveness and exact main/card/gold tokens;
- verify mobile, desktop, focus, heading, landmark, and reduced-motion behavior;
- run `npm run test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.

## 18. Implementation sequence

1. Add only missing contracts/checks and domain readers.
2. Add project readers and `/projects` / `/projects/[slug]`.
3. Add news readers and `/news` / `/news/[slug]`; connect existing `NewsCard`.
4. Add CMS page reader and `/pages/[slug]`; connect the existing About teaser.
5. Add career readers and `/careers` / `/careers/[slug]`.
6. Add `/contact` using `getAllOfficeLocations()` while leaving
   `getOfficeLocations()` and `getPrimaryOfficeLocation()` unchanged for the
   footer.
7. Refine `Footer.tsx` and footer tokens; keep Amharic copy unchanged until its
   exact approved wording is supplied.
8. Add loading/not-found/metadata coverage.
9. Run the targeted tests and full frontend validation suite.
10. Re-run navigation link checks to confirm backend `href` values remain exact.

## 19. Dependencies and risks

### Dependencies

- Django remains deployed and exposes the listed endpoints anonymously.
- API media URLs remain reachable under the existing Next.js image policy.
- Main navigation includes real destination data for route verification.
- Exact Amharic wording is supplied before any Amharic content is implemented.

### Risks

- Navigation can contain a destination not represented in this scope.
- CMS detail pages are discoverable only through navigation or an existing
  `about_teaser.href`; they have no public list endpoint.
- News media is available only through article detail; list cards cannot
  preview it from the list contract.
- Project and career filters require controlled UI and validation.
- Cache Components plus `cache: "no-store"` require streaming boundaries and
  can expose longer backend latency.
- Footer overlap can affect accessibility or obscure content if it is not
  genuinely responsive.
- A no-data CMS/seed environment can make route acceptance tests appear 404.

## 20. Resolved decisions and remaining dependency

The approved planning decisions resolve the previously unresolved scope and UX
questions:

1. the implementation scope is the eight listed route patterns;
2. list filters use only verified Django query parameters;
3. list pagination uses server-rendered Previous and Next links;
4. list and detail content remain Server Component-driven;
5. CMS metadata uses non-empty SEO fields and visible title/introduction
   fallbacks;
6. project, news, and career metadata uses visible title and summary/description
   fields;
7. no canonical URLs or invented publication dates are generated;
8. news image media uses `next/image`; news video media uses external links;
9. `/contact` is read-only and does not include maps or inquiry submission;
10. the footer uses `#1A4D38`, `#1E6B46`, and `#C9A227` in a responsive
    two-tone composition.

**Remaining dependency:** exact approved Amharic wording and placement. It
must be supplied by the content owner before implementation of Amharic text.

## 21. Acceptance criteria

Stage 5.4 will be complete only when:

- the home route remains implemented and unchanged in behavior;
- `/pages/[slug]`, `/projects`, `/projects/[slug]`, `/news`,
  `/news/[slug]`, `/careers`, `/careers/[slug]`, and `/contact` exist;
- every route uses only the actual Django endpoints and serializers documented
  above;
- every dynamic route is driven by a real backend slug;
- backend `href` values remain byte-for-byte exact for navigation and
  `about_teaser.href`;
- projects/news/career cards link only to implemented routes and real slugs;
- list pagination and approved filters follow the DRF contract;
- Previous and Next preserve supported filters and `page_size` while changing
  only `page`, and do not fetch arbitrary response URLs;
- contact displays all office locations by following pagination until `next`
  is `null`, while footer office data fetching remains unchanged;
- news list cards remain text-only; news detail uses only `media[]`, applies
  the documented image accessibility rule, and renders video URLs as ordinary
  external links;
- detail 404s are handled through `notFound()` and hidden records do not leak;
- CMS, project, news, career, and contact fields preserve nullability;
- no inquiry form or write endpoint is rendered;
- no sister-company, videos, sitemap, webhook, map, or auth behavior is added;
- the footer uses the approved main/card/gold token values and no invented
  Amharic copy;
- loading, error, not-found, responsive, and accessibility behavior pass
  existing test patterns;
- `npm run test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass;
- no Django source or migration is changed.

## 22. Implementation and validation record

### Implemented scope

Stages 5.4.1–5.4.7 are implemented in the frontend:

- **5.4.1 — API contracts and server readers:** added typed, server-only readers
  for CMS pages, projects, news, careers, and complete office-location
  pagination. Readers use the existing `apiGet()` client, request-scoped React
  `cache()` wrappers, validated route-specific filters, and the verified DRF
  response contracts.
- **5.4.2 — CMS detail:** implemented `/pages/[slug]` with backend-driven
  content, ordered sections, SEO metadata, and genuine-404 handling.
- **5.4.3 — Projects:** implemented `/projects` and `/projects/[slug]`, including
  approved filters, server-rendered pagination, category data, detail metadata,
  and genuine-404 handling.
- **5.4.4 — News:** implemented `/news` and `/news/[slug]`. Listing cards remain
  text-only; detail media uses only the detail response's `media[]`. Images use
  the documented accessibility rule, and `VIDEO` entries are external links,
  not embeds.
- **5.4.5 — Careers:** implemented `/careers` and `/careers/[slug]` using the
  exposed open-career fields. No application submission or unsupported
  application fields were added.
- **5.4.6 — Contact:** implemented read-only `/contact`, displaying every
  published office location and safe public contact channels. No form, map, or
  write endpoint was added.
- **5.4.7 — Footer and integration:** applied the approved two-tone footer
  palette, retained the existing footer office readers, and connected existing
  project/news cards to their implemented detail routes.

The homepage and global layout remain in place. No Django source, dependency,
authentication, contact submission, map, or video-embedding behavior was added.
The exact Amharic wording and placement remain a content-owner dependency; no
Amharic copy was invented.

### Validation results

Recorded validation from the frontend directory:

| Check | Result |
|---|---|
| Focused Stage 5.4 route and component tests | Passed in the serial full-suite run |
| Full frontend tests: `npm run test -- --maxWorkers=1` | **20 test files, 195 tests passed** |
| ESLint: `npm run lint` | Passed |
| TypeScript: `npx tsc --noEmit` | Passed |
| Production build: `npm run build` with process-level `USE_MOCK_DATA=false` | Passed |

The successful production build was run with the mock-data switch explicitly
disabled; the `.env.local` setting was not changed. The build reported the
approved public routes: `/`, `/pages/[slug]`, `/projects`, `/projects/[slug]`,
`/news`, `/news/[slug]`, `/careers`, `/careers/[slug]`, and `/contact`.

### Browser review and limitations

The local API was unavailable during final browser review. Its last available
project-list response contained zero published projects and three categories;
it therefore did not provide populated project content for visual review. Do
not treat the local fixtures as live backend data.

For layout-only review, a temporary production preview ran with
`USE_MOCK_DATA=true`, which serves local fixtures only for the homepage,
navigation, and contact readers. At **1440×900**, the contact/footer layout and
brighter right-side footer card were inspected. At **390×844**, the contact
page, stacked footer card, and mobile menu were inspected; the document had no
horizontal overflow, and the mobile menu exposed its existing destinations.
These checks confirm the rendered layout for those fixture-backed surfaces,
not live integration or populated CMS, project, news, or career content. The
temporary preview was stopped after review.

> Stage 6 integration note: the `USE_MOCK_DATA` switch, its fixtures, and the
> `public/mock/` assets described above have since been removed. The frontend
> now reads every public page from the Django API only; the historical
> fixture-backed preview can no longer be reproduced.

No files were deleted as part of this implementation. The repository reports
the top-level `frontend/`, `backend/`, `docs/`, and `.vscode/` directories as
untracked, so Git status/diff cannot establish a complete before-and-after
change inventory for the checkout.
