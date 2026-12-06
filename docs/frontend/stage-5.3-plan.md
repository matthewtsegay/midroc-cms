# Stage 5.3 implementation plan — architecture-aligned corporate homepage

## Status

**Implemented on 2026-12-02.** The Stage 5.3 application components, API readers, configuration, and tests are present in `frontend/`. No Django backend file or API contract was changed.

This revision supersedes the earlier Stage 5.3 drafts. It records the approved decisions for the API module boundary, future-route card links, desktop navigation, and request deduplication.

**Phase definition:** no standalone Stage 5.3 phase file exists in the repository. This plan uses the supplied Stage 5.3 brief as the phase definition and verified source inspection as the baseline.

**Last inspected:** 2026-12-03.

**Repository baseline note:** `git status --short` reports `?? .vscode/`, `?? backend/`, `?? docs/`, and `?? frontend/`. The repository has no baseline commit, so Git cannot prove that backend files are unchanged. This planning task did not edit backend files; backend behavior below comes from direct source inspection.

## 1. Verified baseline

| Area | Verified state |
|---|---|
| Framework | Next.js `16.4.6`, React `19.3.0`, React DOM `19.3.0`. |
| App Router | `frontend/src/app/` contains the implemented `layout.tsx`, homepage `page.tsx`, `loading.tsx`, `error.tsx`, `global-error.tsx`, `not-found.tsx`, `globals.css`, and `favicon.ico`. No future route files or placeholder route directories are present. |
| Current chrome | `TopBar`, `SiteHeader`, `Navbar`, `MobileMenu`, and `Footer` are implemented. Desktop navigation uses native `<details>`/`<summary>`; `MobileMenu` is the only chrome client island. |
| Current homepage | The five-section corporate homepage is implemented at `/`. No future corporate content routes exist. |
| API client | `src/lib/api/` contains the server-only `apiGet`, `DJANGO_API_BASE_URL` validation, `/api`-preserving `joinApiUrl`, safe `ApiError` categories, a configurable timeout, health read, and serializer-derived contracts. |
| Cache Components | `cacheComponents: true` and `partialPrefetching: true` are enabled in `next.config.ts`. |
| Homepage API | `GET /api/v1/home/` returns `site_profile`, `hero_slides`, `about_teaser`, `featured_projects`, `core_values`, `latest_news`, and optional `open_jobs`. |
| Navigation API | `GET /api/v1/navigation/main/` is the verified main menu endpoint. Items support `PAGE`, `INTERNAL`, `EXTERNAL`, and `NONE`, nested `children`, and a maximum backend depth of three. |
| Contact API | `GET /api/v1/contact/locations/` is paginated and ordered primary-first by the backend. |
| Styles | `src/app/globals.css` is imported by `src/app/layout.tsx`. It uses Tailwind CSS 4 with the implemented green/gold token set and no dark-mode inversion. |
| Local media | `frontend/public/` contains no local brand media. No approved logo or company photography exists locally, so the UI uses API media or a text wordmark. |
| Media URLs | Django media fields serialize as absolute URLs when the serializer has request context. Verified local shape: `http://127.0.0.1:8000/media/...`. |
| Unknown content | No approved Staff Login URL, map embed treatment, icon vocabulary for `CoreValue.icon`, or news list image field exists. |

## 2. Exact Stage 5.3 scope

### In scope

- The global layout and public chrome: top utility bar, sticky main navigation, mobile menu, and footer.
- The `/` homepage with this exact section order:
  1. Hero Slider
  2. About Teaser
  3. Core Values
  4. Featured Projects
  5. Latest News and Events
- Server-only reads for the homepage aggregate, main navigation, and footer office location.
- Reuse of the existing API client, contracts, safe `ApiError`, timeout behavior, and `/api` URL construction.
- The green-and-gold design system in the existing global stylesheet.
- Responsive styling and keyboard/assistive-technology accessibility.
- Focused tests and documentation updates.

### Out of scope

- Implementing future routes: About, CMS pages, projects listing/detail, sister companies, news/media listing/detail, careers listing/detail, and contact.
- Contact inquiry submission, authentication, Staff Login, sitemap generation, publish webhooks, or a new caching policy.
- A map embed, autoplay carousel, icon library, animation library, or any other new dependency.
- A separate `/api/v1/site-profile/` request for the homepage or global layout.
- A homepage jobs section. `open_jobs` remains an optional, untouched API field.
- Django model, serializer, view, migration, or endpoint changes.
- Commits, resets, or discarding existing work.

### Route outcome

Stage 5.3 adds no public route files beyond `/`.

- **Project and news cards:** Stage 5.3 does not create links to unimplemented detail routes. Project and news cards render as semantic, non-interactive content. No `/projects/[slug]`, `/news/[slug]`, "Read More", or "View All" destination is added unless the destination route is implemented in a later approved phase.
- **Main navigation:** the navigation API is authoritative. Backend-provided `href` values are preserved exactly and not rewritten or silently replaced. Some navigation destinations may temporarily lead to not-found pages until their corresponding routes are implemented in later stages.
- **Future linking:** detail-page linking for projects and news is a later-stage responsibility.

## 3. Final target directory structure

Annotations: **existing** = retained; **updated** = existing file changed; **renamed** = existing file moved to the requested PascalCase name; **new** = created in Stage 5.3.

```text
frontend/src/
├── app/
│   ├── layout.tsx                 existing, updated
│   ├── page.tsx                   existing, replaced
│   ├── loading.tsx                existing, updated
│   ├── error.tsx                  existing, retained
│   ├── global-error.tsx           existing, retained
│   ├── not-found.tsx              existing, retained
│   ├── favicon.ico                existing
│   └── globals.css                existing location, updated
│
├── components/
│   ├── layout/
│   │   ├── TopBar.tsx             new
│   │   ├── SiteHeader.tsx         new
│   │   ├── Navbar.tsx             renamed from navbar.tsx, rewritten
│   │   ├── MobileMenu.tsx         new, client boundary
│   │   └── Footer.tsx             renamed from footer.tsx, rewritten
│   │
│   ├── home/
│   │   ├── HeroSlider.tsx         new, client boundary
│   │   ├── AboutTeaser.tsx        new
│   │   ├── CoreValuesSection.tsx  new
│   │   ├── ProjectsShowcase.tsx   new
│   │   └── LatestNewsSection.tsx  new
│   │
│   ├── shared/
│   │   ├── ProjectCard.tsx        new
│   │   ├── NewsCard.tsx           new
│   │   ├── ValueCard.tsx          new
│   │   └── SectionHeading.tsx     new
│   │
│   └── ui/
│       ├── Container.tsx          new
│       ├── Button.tsx             new
│       └── Card.tsx               new
│
├── lib/
│   └── api/
│       ├── client.ts              existing
│       ├── env.ts                 existing
│       ├── errors.ts              existing
│       ├── health.ts              existing
│       ├── index.ts               existing
│       ├── url.ts                 existing
│       ├── home.ts                new
│       ├── navigation.ts          new
│       ├── contact.ts             new
│       └── types.ts               existing
│
└── test/
    └── mocks/
        └── server-only.ts         existing
```

Co-located `*.test.ts`/`*.test.tsx` files are test assets, not runtime modules, and are not repeated in the tree above.

### Approved API reader structure

The approved domain/reader surface is:

```text
src/lib/api/
├── client.ts
├── home.ts
├── navigation.ts
├── contact.ts
└── types.ts
```

`contact.ts` remains separate from `home.ts`. Existing Stage 5.2 support modules `env.ts`, `errors.ts`, `url.ts`, `health.ts`, and `index.ts` remain in place and are reused; they are not removed, duplicated, or folded into the domain readers. `index.ts` may re-export the new readers for convenience.

### File-placement decisions

1. **`globals.css` stays at `src/app/globals.css`.** Next.js imports it from `layout.tsx` as `./globals.css`. Moving it to `src/styles/globals.css` would add churn without changing behavior. The target `styles/` directory is therefore intentionally not created in Stage 5.3.
2. **PascalCase migration is limited to the two existing component files.** `navbar.tsx` becomes `Navbar.tsx` and `footer.tsx` becomes `Footer.tsx`; imports in `layout.tsx` are updated. This avoids a mixed convention. Because Windows path handling can be case-insensitive, the rename must use a temporary name or a case-aware rename step, then be verified by directory listing.
3. **API access stays under `src/lib/api/`.** `client.ts`, `env.ts`, `errors.ts`, `url.ts`, and `types.ts` remain the foundation. `home.ts` and `navigation.ts` add endpoint-specific readers.
4. **`contact.ts` is approved as a domain module.** It provides the server-side reader for `/api/v1/contact/locations/`, reuses the existing server-only API client and `types.ts` contracts, preserves pagination and serializer field names, and does not duplicate generic client behavior. Do not move contact functionality into `home.ts` merely to preserve an earlier four-module shape; API modules stay organized by domain.
5. **No `site-profile.ts` module is created.** The homepage aggregate is the only company-identity source for Stage 5.3.

## 4. Component responsibilities and boundaries

### Root layout

`src/app/layout.tsx` remains a Server Component. It:

1. Keeps the existing Geist font setup.
2. Imports the existing `./globals.css`.
3. Renders a skip link to `#main-content`.
4. Renders `SiteHeader` inside a focused `<Suspense>` boundary with a height-stable header skeleton.
5. Renders page content in `<main id="main-content">`.
6. Renders `Footer` inside a focused `<Suspense>` boundary with a height-stable footer skeleton.

The layout does not await API data itself. It composes async Server Components inside Suspense so the static shell is not blocked by one broad fallback.

### `components/layout/`

| File | Boundary | Responsibility |
|---|---|---|
| `TopBar.tsx` | Server | Slim utility strip. Receives `siteProfile` and navigation items. Shows the real `site_profile.tagline` when non-empty. Shows Careers only when the API navigation contains an approved internal destination exactly `/careers`. Omits Staff Login and other utility links because no approved URL source exists. Returns `null` when there is no real content. Does not fetch. |
| `SiteHeader.tsx` | Server | Async shell for the top bar and main navigation. Reads the memoized homepage payload for `site_profile` and the memoized navigation payload. Catches expected chrome failures and degrades. Renders `TopBar` first, then a sticky main header with the brand/wordmark, desktop `Navbar`, and `MobileMenu`. |
| `Navbar.tsx` | Server | Renders Django-provided top-level items and nested desktop dropdowns up to the backend depth. Preserves API titles, ordering, and hrefs. Uses native `<details>`/`<summary>` disclosure with semantic `<nav>`/list elements and visible focus styles. No separate desktop Client Component. Does not fetch. |
| `MobileMenu.tsx` | Client | Small client island for the mobile drawer. Receives already-fetched navigation items. Owns the mobile toggle, nested accordion/disclosure controls, Escape handling, focus management, and focus restoration. Prefer native browser dialog behavior where a modal drawer is appropriate; do not add a custom focus trap unless native behavior is insufficient. Does not fetch. |
| `Footer.tsx` | Server | Async footer. Reuses the memoized homepage `site_profile` and navigation reads, and reads the primary public office from the contact endpoint. Quick Links use only top-level API navigation items with usable hrefs. Office Location shows the real name, address, city, and country. Get in Touch uses public channels only: `tel:` for phone/fax, `mailto:` for email, and `http`/`https` only for websites. Copyright uses `site_profile.copyright_text` when present; otherwise a real company-name fallback. Does not render a map. |

The only client boundaries in the chrome are `MobileMenu` and, on the homepage, `HeroSlider`. `TopBar`, `SiteHeader`, `Navbar`, and `Footer` remain server-rendered.

#### Navigation behavior

- The Django navigation API is the source of labels, ordering, nesting, and destinations. Desired labels in the brief are content-authoring targets, not hardcoded fallbacks.
- Preserve backend-provided `href` values exactly. Do not invent, rewrite, or silently replace destinations.
- `PAGE` and `INTERNAL` items use internal links and preserve the API `href`, including destinations that are not implemented until a later stage. Those links may temporarily lead to not-found pages until the corresponding routes exist.
- `EXTERNAL` items use `<a>` and add `target="_blank"` plus `rel="noopener noreferrer"` only when `open_new_tab` is true.
- `NONE` items are non-clickable labels or disclosure controls; no href is invented.
- Nested items preserve the API order and support the backend's maximum depth of three.
- **Desktop:** use native HTML `<details>` and `<summary>` elements inside semantic `<nav>` and list markup. Native keyboard interaction and visible focus are required. Provide appropriate accessible labeling (for example, `aria-label` on the nav region and clear summary text). Avoid unnecessary `role="menu"` or `role="menuitem"`.
- **Mobile:** `MobileMenu.tsx` is the only client-side navigation island. It preserves Escape handling, focus management, and focus restoration. Prefer native browser dialog behavior for a modal drawer where appropriate rather than unnecessarily implementing a custom focus trap. Avoid unnecessary menu roles.

### `components/home/`

| File | Boundary | Responsibility |
|---|---|---|
| `HeroSlider.tsx` | Client | Receives actual `hero_slides` and the nullable `site_profile`. Renders one active slide at a time, with manual previous/next controls and indicators. No autoplay. Uses the API CTA only when both `button_label` and `button_url` exist. Handles reduced motion and the one-slide case. |
| `AboutTeaser.tsx` | Server | Receives a nullable `HomeAboutTeaser`. Renders the API title, introduction, optional banner, and API `href`. Returns `null` when the teaser is absent. |
| `CoreValuesSection.tsx` | Server | Receives `core_values` and renders all API-returned values in `display_order`, using `ValueCard`. Returns `null` when empty. |
| `ProjectsShowcase.tsx` | Server | Receives `featured_projects` and renders all API-returned featured projects using `ProjectCard`. Returns `null` when empty. |
| `LatestNewsSection.tsx` | Server | Receives `latest_news` and renders all API-returned articles with `NewsCard`. Text-only; no article image. Returns `null` when empty. |

`src/app/page.tsx` is a Server Component that awaits the single memoized homepage read and composes the five sections in the required order. It does not introduce a separate `HomeContent` or `HomeSkeleton` file.

### `components/shared/`

| File | Responsibility |
|---|---|
| `ProjectCard.tsx` | Semantic, non-interactive content for project title, category, status, location, summary, and optional cover image. No detail link, "Read More", or other CTA until the destination route exists. Handles a null cover without inventing a photo. |
| `NewsCard.tsx` | Semantic, non-interactive content for news/event title, content type, formatted publication date, and summary. No detail link or "Read More" until the destination route exists. Renders no image because the list contract has none. |
| `ValueCard.tsx` | Core-value title, description, and a consistent decorative green/gold accent. Does not interpret `icon` as a known icon. |
| `SectionHeading.tsx` | Shared eyebrow, heading level, optional description, and spacing. Section descriptions are rendered only when real text is supplied. |

### `components/ui/`

| File | Responsibility |
|---|---|
| `Container.tsx` | One responsive max-width and horizontal padding contract used by the header, footer, and homepage sections. |
| `Button.tsx` | Reusable presentation only for real internal links, external links, and real actions. Preserves semantics: `next/link` for implemented internal destinations, `<a>` for external URLs, `<button type="button">` for real actions. No decorative fake CTAs, "Read More", or "View All" links. No client directive. |
| `Card.tsx` | Shared white surface, border, restrained radius, and minimal shadow. No business logic. |

These primitives stay small. They are added because the homepage, navigation, and footer repeat the same width, surface, and action styling.

## 5. API architecture and serializer mapping

### Endpoints used

| Frontend responsibility | Request | Contract | Consumer | Request count |
|---|---|---|---|---|
| Homepage content and company identity | `GET /v1/home/` | `HomeResponse` | `SiteHeader` (`site_profile`), `Footer` (`site_profile`), `page.tsx` (all sections) | One per server render |
| Main navigation | `GET /v1/navigation/main/` | `NavigationMenu` | `SiteHeader`, `Footer` | One per server render |
| Footer office location | `GET /v1/contact/locations/` | `PaginatedResponse<OfficeLocation>` | `Footer` | One per server render, first page only |

**Not requested:** `GET /v1/site-profile/`. The homepage aggregate already supplies `site_profile`, and Stage 5.3 must not make a redundant company-identity request.

### Server-only readers

| File | Export | Behavior |
|---|---|---|
| `lib/api/home.ts` | `getHomePage()` | One module-level React `cache()` wrapper around `apiGet<HomeResponse>("/v1/home/")`; the exported reader is imported by all consuming Server Components. |
| `lib/api/navigation.ts` | `getMainNavigation()` | One module-level React `cache()` wrapper around `apiGet<NavigationMenu>("/v1/navigation/main/")`; the exported reader is imported by all consuming Server Components. |
| `lib/api/contact.ts` | `getOfficeLocations()`, `getPrimaryOfficeLocation()` | One module-level React `cache()` wrapper around `apiGet<PaginatedResponse<OfficeLocation>>("/v1/contact/locations/")`. `getOfficeLocations()` preserves the pagination envelope; `getPrimaryOfficeLocation()` returns `results.find((office) => office.is_primary) ?? results[0] ?? null` without renaming fields. |

Create exactly one module-level `cache()` wrapper per API reader module. Do not instantiate a new memoized function inside a component. All readers call the existing `apiGet`, so they inherit server-only enforcement, `cache: "no-store"`, `/api`-preserving URL joining, the default 5-second timeout, and safe `ApiError` categories. No new types or response fields are created. Response objects keep the serializer's exact `snake_case` keys, nullability, optional fields, nested structures, and pagination envelope; no silent camel-case or view-model rewrite is introduced.

### Field mapping

| Section | Source | Fields consumed | UI rule |
|---|---|---|---|
| Company identity | `site_profile` | `company_name`, `tagline`, `short_description`, `logo`, `copyright_text` | Use a real logo when present; otherwise a text wordmark. `null` profile uses the neutral project name `Midroc` and omits missing text. |
| Hero | `hero_slides[]` | `id`, `heading`, `subheading`, `image`, `image_alt`, `button_label`, `button_url` | CTA only when both CTA fields are non-empty. No synthesized headline or destination. |
| About | `about_teaser` | `title`, `introduction`, `banner_image`, `href` | Use the API `href`. Null teaser means no section. |
| Core values | `core_values[]` | `title`, `slug`, `description`, `icon`, `display_order` | Render all returned values. `icon` is not interpreted. |
| Featured projects | `featured_projects[]` | `title`, `slug`, `summary`, `category.name`, `status`, `location`, `cover_image` | Render all returned projects. `cover_image` may be null. |
| Latest news | `latest_news[]` | `title`, `slug`, `content_type`, `summary`, `published_at` | Render all returned articles as text-only cards. No list-level image exists. |
| Navigation | `NavigationMenu` | `title`, `link_type`, `page_slug`, `href`, `open_new_tab`, `display_order`, `children` | Preserve order and nesting. Depth is limited by the API. |
| Footer office | `OfficeLocation` | `name`, `address`, `city`, `country`, `is_primary`, `channels` | First page only. Channels use `channel_type`, `label`, `value`, `display_order`. Ignore `map_embed_url`, coordinates, and map embedding. |

### Mandatory data-fetching strategy

| Data | API reader | Endpoint |
|---|---|---|
| Homepage content and site profile | `home.ts` → `getHomePage()` | `/api/v1/home/` |
| Main navigation | `navigation.ts` → `getMainNavigation()` | `/api/v1/navigation/main/` |
| Footer office locations | `contact.ts` → `getOfficeLocations()` / `getPrimaryOfficeLocation()` | `/api/v1/contact/locations/` |

1. **Homepage:** fetch the homepage aggregation once per server request. `SiteHeader`, `Footer`, and `page.tsx` import the same module-level cached reader. Reuse `site_profile` from that response; never fetch `/api/v1/site-profile/`.
2. **Navigation:** fetch `/api/v1/navigation/main/` separately because `/v1/home/` has no navigation key. Header and footer import the same cached reader.
3. **Footer locations:** fetch `/api/v1/contact/locations/` separately through `contact.ts`. Only the first page is used. The backend orders primary-first; the reader still prefers an explicit `is_primary` result, then the first result, while preserving the serializer field names.
4. **One module-level wrapper per reader:** each API reader module defines a single React `cache()` wrapper outside components. All consuming Server Components import that exported reader. Do not call `cache()` or create a new memoized function inside a component.
5. **Pass data down:** `page.tsx` passes the relevant `HomeResponse` slices to the five homepage section components. Sections never fetch independently. Chrome components use the shared readers rather than duplicating requests.
6. **Layout/page sharing:** the App Router cannot pass page data upward into a layout. The shared module-level cached readers are the deduplication boundary: `SiteHeader`, `Footer`, and `page.tsx` call the same imports, and React deduplicates matching reads for that server request.
7. **No client-side API access:** Client Components receive props only and never import `src/lib/api/`.
8. **Request-scoped only:** React `cache()` is request-scoped deduplication, not persistent caching across requests and not `"use cache"`. `apiGet` continues to use `cache: "no-store"` and the existing timeout/error behavior. No cache tags, revalidation, webhooks, or cache-policy changes are added.

### Data-flow diagram

```mermaid
sequenceDiagram
  autonumber
  participant Visitor
  participant Next as Next.js server render
  participant Home as GET /api/v1/home/
  participant Nav as GET /api/v1/navigation/main/
  participant Office as GET /api/v1/contact/locations/

  Visitor->>Next: GET /
  par One memoized homepage read
    Next->>Home: /v1/home/ (once)
    Home-->>Next: site_profile + all homepage sections
  and One memoized navigation read
    Next->>Nav: /v1/navigation/main/ (once)
    Nav-->>Next: nested API navigation
  and One first-page office read
    Next->>Office: /v1/contact/locations/ (once)
    Office-->>Next: primary-first paginated offices
  end
  Next-->>Visitor: SiteHeader(site_profile, navigation) + Page(home) + Footer(site_profile, navigation, office)
```

## 6. Global layout and page sequence

```text
RootLayout (Server)
├── Skip link
├── Suspense → SiteHeader (Server)
│   ├── TopBar (Server)
│   └── Sticky main header
│       ├── Brand / wordmark
│       ├── Navbar (Server, desktop)
│       └── MobileMenu (Client, mobile)
├── main#main-content
│   └── page.tsx (Server)
│       ├── HeroSlider
│       ├── AboutTeaser
│       ├── CoreValuesSection
│       ├── ProjectsShowcase
│       └── LatestNewsSection
└── Suspense → Footer (Server)
```

`SiteHeader` composes both the utility bar and main navigation. Visually the `TopBar` remains above the sticky navigation; the top bar scrolls away and the main navigation stays sticky on desktop.

## 7. Homepage section specifications

### 1. Hero Slider

Source: `hero_slides[]`; fallback identity from `site_profile`.

- Full-width, image-led hero with a dark green background and a legibility overlay.
- Render one active slide at a time. The active slide heading is the page's only `h1`.
- The first slide image is the LCP candidate: `next/image` with `fill`, `sizes="100vw"`, and `preload`.
- Show `subheading` when non-empty.
- Show the CTA only when both `button_label` and `button_url` are non-empty. Use the API URL as-is; do not invent a destination or force a new tab.
- Manual previous/next controls and slide indicators. No autoplay.
- Controls have accessible names; the active indicator uses `aria-current`. With one slide, hide redundant controls.
- Transitions are disabled or reduced under `prefers-reduced-motion`.
- If `hero_slides` is empty, render a brand-led fallback using only `site_profile.company_name`, `tagline`, and `short_description`. If the profile is null, render a compact text-only `Midroc` brand panel. No headline, statistics, or CTA is invented.

### 2. About Teaser

Source: `about_teaser` or `null`.

- Use the API `title` as the section heading.
- Render `introduction` as text, not HTML.
- Two-column layout on large screens; centered single-column when there is no banner.
- Use `about_teaser.href` as the internal destination. The API currently returns `/pages/{slug}`, which is a future route; do not rewrite it to an invented `/about` path.
- Render the banner only when `banner_image` exists. The contract has no banner alt field, so use an empty alt and treat it as decorative beside the title.
- A null teaser omits the section entirely.

### 3. Core Values

Source: `core_values[]`.

- Section heading: the approved brief label **Core Values**.
- Render all API-returned values in API order, in a 1/2/4-column responsive grid. The API already caps the list at eight.
- `ValueCard` shows the real title and description. Empty descriptions are omitted.
- `CoreValue.icon` is not rendered as a URL, class, HTML, or assumed icon name. Use a consistent non-semantic gold/green accent instead.
- If the array is empty, omit the section.

### 4. Featured Projects

Source: `featured_projects[]`.

- Section heading: the approved brief label **Featured Projects**.
- Render all API-returned featured projects in a 1/2/3-column grid. The API already caps the list at six.
- Show `title`, `category.name`, `status`, `location`, `summary`, and `cover_image` when present.
- Map the API status enum to visible labels: `PLANNED`, `ONGOING`, `COMPLETED`, `SUSPENDED`.
- Use `cover_image.image` and `cover_image.alt_text`. If the cover is null, use a branded non-photographic placeholder surface; never invent a project photo.
- Render each card as non-interactive semantic content. Do not link to a project detail route, add "Read More", or add "View All". A later approved phase may link cards to `/projects/{slug}` after that route is implemented.
- If the array is empty, omit the section.

### 5. Latest News and Events

Source: `latest_news[]`.

- Section heading: the approved brief label **Latest News and Events**.
- Render all API-returned articles in a 1/2/3-column grid. The API already caps the list at five.
- Show `title`, a readable `content_type` label (`News` or `Event`), the real `published_at` date, and `summary` when non-empty.
- Format dates deterministically with `Intl.DateTimeFormat` using a fixed locale and `timeZone: "UTC"`. Render `<time dateTime={published_at}>`. If the value is missing or invalid, omit the date rather than inventing one.
- **No article image is rendered.** `NewsArticleList` has no image field and `latest_news` exposes no media. Do not infer one.
- Render each card as non-interactive semantic content. Do not link to a news detail route, add "Read More", or add "View All". A later approved phase may link cards to `/news/{slug}` after that route is implemented.
- If the array is empty, omit the section.

### Optional `open_jobs`

`open_jobs` remains optional in `HomeResponse` and is not rendered as a sixth homepage section. A future Careers stage may use it.

## 8. Design tokens and visual conventions

### Palette

Define the palette once in `src/app/globals.css` and expose it through Tailwind CSS 4 `@theme inline`.

| Purpose | Value | Proposed token |
|---|---|---|
| Primary green | `#1B4D3E` | `--color-brand-primary` |
| Dark green | `#15392F` | `--color-brand-dark` |
| Gold accent | `#C9A227` | `--color-brand-gold` |
| Main background | `#F8F9F7` | `--color-surface` |
| White/raised surface | `#FFFFFF` | `--color-surface-raised` |
| Primary text | `#1A1A1A` | `--color-ink` |
| Muted text | `#6B7280` | `--color-ink-muted` |
| Border | `#E5E7EB` | `--color-line` |

Add only the supporting shades needed for hover states, overlays, and focus rings. Remove the existing `prefers-color-scheme` dark inversion so the corporate identity stays consistent. Keep `--color-background` and `--color-foreground` as aliases to the new surface/ink tokens so the existing `error.tsx`, `global-error.tsx`, and `not-found.tsx` classes keep working without reworking those boundaries. Update the body font to use the existing Geist sans token instead of the current Arial fallback.

### Typography and spacing

- Keep the existing Geist sans and Geist Mono setup. No new font dependency.
- Use a clear display/body hierarchy with responsive `clamp()` headings.
- Keep body text at a comfortable measure and line height.
- Use one shared container with generous horizontal padding and a maximum width near `1280px`.
- Use a consistent vertical section rhythm that increases at desktop widths.
- Use restrained radii, thin borders, and low-opacity shadows.

### Surfaces, accents, and states

- Primary actions: dark or primary green with white text.
- Gold actions: gold background with dark green text only where contrast is sufficient.
- Gold is an accent for rules, eyebrows, focus details, hover lines, and section markers. Do not use gold for small body text on the light surface.
- Cards use a white surface, subtle border, and minimal shadow.
- Hover, focus, and active states must be visually distinct and not rely on color alone.
- Focus rings use a dark green ring with a gold offset so they remain visible on green, gold, and white surfaces.

### Icons and imagery

- No icon package is introduced.
- Use small hand-authored inline SVGs only for controls, or decorative gold rules and numbering.
- `CoreValue.icon` has no documented safe icon vocabulary; do not interpret it.
- Use `next/image` for API-provided media.
- Hero images use `image_alt`.
- Project covers use `cover_image.alt_text`; use an empty alt when it is blank rather than inventing descriptive text.
- The About banner has no alt field; treat it as decorative with an empty alt.
- News cards render no image.
- If `site_profile.logo` is present, it replaces the wordmark and uses `company_name` as its alternative text. If `logo` is null, render a text wordmark from `company_name`; if that is unavailable, use the neutral project name `Midroc`. Do not reuse Next.js or Vercel starter SVGs as branding.

## 9. Responsive behavior

Mobile first, then tablet and desktop.

- **Header:** top utility bar above a sticky main header. Desktop navigation appears at `lg`; the mobile toggle and drawer appear below it.
- **Hero:** approximately `70svh` on mobile and a controlled maximum height on desktop, with `object-fit: cover`.
- **About:** one column, then two columns when a banner exists.
- **Core values:** 1 column on mobile, 2 on tablet, 4 at desktop.
- **Projects and news:** 1 column on mobile, 2 on tablet, 3 at desktop.
- **Footer:** stacked, then 2 columns, then 3 columns at desktop.
- No horizontal overflow at 360px.
- Every responsive image uses an appropriate `sizes` value so mobile does not download desktop assets.

## 10. Accessibility requirements

- Skip link is the first focusable element.
- Semantic landmarks: `header`, `nav`, `main`, `footer`; navigation regions have distinct accessible labels.
- One page `h1`; homepage sections use `h2`; cards use `h3`.
- Visible focus styles on links, buttons, `<summary>` disclosures, dialog controls, and slide controls.
- Desktop dropdowns use native `<details>`/`<summary>` with semantic `<nav>` and list elements, native keyboard interaction, and appropriate accessible labeling. They do not use unnecessary `role="menu"` or `role="menuitem"` and are never hover-only.
- Mobile menu uses appropriate native dialog behavior where a modal drawer is warranted, closes on Escape, manages focus, and restores focus to its trigger. A custom focus trap is added only if native behavior is insufficient.
- Project and news cards are non-interactive and not presented as focusable controls or fake links.
- Touch targets are at least 44×44 CSS pixels where practical.
- Slide controls have accessible names; active state uses `aria-current` plus a non-color visual cue.
- `prefers-reduced-motion` disables slider and menu transitions.
- Image alternatives follow the API rules above; no alt text is invented.
- Gold is not used for small text on the light background.
- Text and controls meet WCAG AA contrast.
- Sticky-header offset is accounted for with `scroll-padding-top`.

## 11. Image-host configuration decision

Remote API media requires a deliberate Next.js image policy before Stage 5.3 uses it.

**Decision:** configure `next.config.ts` with narrowly scoped `images.remotePatterns` derived from the existing `DJANGO_API_BASE_URL` origin, allowing only the `/media/**` path:

- protocol from `DJANGO_API_BASE_URL`
- hostname from `DJANGO_API_BASE_URL`
- port from `DJANGO_API_BASE_URL` when present
- pathname `/media/**`
- no wildcard hostname
- no `images.domains`
- when the configured hostname is a loopback host, enable `images.dangerouslyAllowLocalIP` for that local origin only; non-local hosts never receive the exception

Verified local serialized media has the shape `http://127.0.0.1:8000/media/...`, so the origin-plus-`/media/**` rule matches the current backend behavior.

If production media is served from a different host or path, that host must be added as a separate explicit approved pattern before launch. A wildcard host is not acceptable. If `DJANGO_API_BASE_URL` is missing or invalid at build time, the API cannot work either; the config must not silently fall back to an open image policy.

## 12. Loading, empty-state, and error behavior

| Condition | Behavior |
|---|---|
| Homepage payload is loading | `src/app/loading.tsx` renders dimension-stable homepage skeleton blocks. Header and footer have their own Suspense fallbacks in the root layout. |
| Header navigation is loading | Slim header skeleton with stable height. |
| Footer is loading | Footer skeleton with stable column heights. |
| `site_profile` is null | Text wordmark `Midroc`; omit tagline, logo, and company-specific copy. |
| `hero_slides` is empty | Brand-led fallback from `site_profile`; if unavailable, compact text brand panel. |
| `about_teaser` is null | Omit the About section. |
| `core_values`, `featured_projects`, or `latest_news` is empty | Omit that section. No placeholder company content. |
| Navigation read fails or the menu is missing | Header renders brand plus a non-blocking unavailable-navigation state; footer omits Quick Links. The page still renders. |
| API navigation points to an unimplemented route | Preserve the backend `href` exactly; the existing `not-found.tsx` boundary handles the temporary missing destination. Do not rewrite the link. |
| Project or news cards have no detail route | Render non-interactive card content with no link, "Read More", "View All", or nonfunctional button. |
| Office locations read fails or returns no results | Footer shows an honest location-unavailable state and omits channels; no address is fabricated. |
| Homepage read fails | Page throws the safe `ApiError`; the existing `error.tsx` retry UI renders. Raw Django bodies are never shown. |
| Ancillary chrome read fails | Catch at the smallest chrome boundary and degrade without failing the page. |
| Image fails to load | Keep the fixed layout surface; do not substitute a fake company photo. |

`error.tsx` remains the route error boundary. `global-error.tsx` remains the last-resort boundary. `not-found.tsx` remains the 404 boundary. No new error-boundary files are added.

## 13. Testing strategy

Keep Vitest in the existing Node environment. Do not add jsdom, Testing Library, Playwright, or another DOM test dependency.

### Automated tests

Add focused tests for:

- `getHomePage` uses `/v1/home/` and `HomeResponse`;
- `getMainNavigation` uses `/v1/navigation/main/` and `NavigationMenu`;
- `getPrimaryOfficeLocation` uses `/v1/contact/locations/`, selects the primary office or first result, and preserves pagination/field names in the reader;
- each reader module creates one module-level `cache()` wrapper and no component creates a memoized reader;
- no module requests `/v1/site-profile/`;
- navigation href handling for `PAGE`, `INTERNAL`, `EXTERNAL`, and `NONE`, with unchanged backend `href` values;
- external link `rel`/`target` behavior and safe `http`/`https` website links;
- nested navigation rendering and native `<details>`/`<summary>` markup without unnecessary menu roles;
- project and news cards contain no detail link, "Read More", "View All", or nonfunctional button;
- deterministic publication-date formatting, including missing/invalid values;
- project status and news content-type labels;
- footer channel link safety;
- empty/null section behavior and absence of invented content;
- latest news renders no image;
- API failures retain only safe `ApiError` categories/status;
- server-rendered markup for section order, footer columns, and card text using `react-dom/server` and a mocked `next/image`, if practical.

If `.test.tsx` files are added for server-render checks, extend the existing Vitest include to `src/**/*.test.{ts,tsx}`. This is a config-only change using existing React dependencies, not a new package.

### Manual browser checks

- Desktop, tablet, and 360px mobile widths.
- Sticky navigation and anchor offset.
- Native desktop disclosure keyboard operation.
- Mobile menu Escape handling, focus management, and focus restoration, including native dialog behavior where used.
- Hero controls, one-slide case, and reduced-motion behavior.
- Project and news cards are not keyboard-focusable and expose no links or fake CTAs.
- API navigation links to a temporary unimplemented route reach the not-found boundary without being rewritten.
- Empty API states: no hero, no About, no values, no projects, no news, no office, no channels.
- Broken remote image behavior.
- Visible focus and contrast.
- No horizontal scrolling.
- Browser network panel confirms one request each for `/v1/home/`, `/v1/navigation/main/`, and `/v1/contact/locations/`, and no `/v1/site-profile/` request.

### Required commands

From `frontend/`:

```bash
npm run test
npm run lint
npx tsc --noEmit
```

Then a clean production build:

```powershell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
npm run build
```

Also verify:

- `cacheComponents: true` and `partialPrefetching: true` remain enabled.
- Next.js remains `16.4.6` and React remains `19.3.0`.
- No `NEXT_PUBLIC_API_URL` references are introduced.
- No Django files or API contracts changed.
- No unnecessary dependency added.
- `git status --short` is inspected before and after edits, with the no-baseline-commit limitation stated.

## 14. Implementation sequence

1. **Naming and structure** — rename `navbar.tsx` to `Navbar.tsx` and `footer.tsx` to `Footer.tsx`, update imports, and verify casing on the filesystem. No behavior change yet.
2. **Design foundation** — update `src/app/globals.css` tokens, remove the dark-mode inversion, add container/typography/spacing conventions, and keep the existing font setup.
3. **Server data layer** — add `home.ts`, `navigation.ts`, and `contact.ts`, each with one module-level React `cache()` wrapper and focused tests.
4. **Primitives** — add `Container`, `Button`, `Card`, `SectionHeading`, and the pure presentation helpers needed by the components. Do not add fake action styling.
5. **Global chrome** — implement `TopBar`, `SiteHeader`, `Navbar`, `MobileMenu`, and `Footer`; use native desktop disclosures, keep `MobileMenu` as the mobile client island, and verify keyboard, responsive, and empty/error behavior.
6. **Homepage sections** — implement the five server-rendered sections and the small `HeroSlider` client island in the required order, with non-interactive project and news cards.
7. **States and media** — update `loading.tsx`, add Suspense skeletons, configure scoped remote image patterns, and verify image fallbacks.
8. **Tests and documentation** — complete focused tests, update frontend docs, run all validation commands, and report the outcome.

No step starts before approval of this plan. All steps above were implemented and validated on 2026-12-02.

## 15. Risks and final architecture decisions

| Risk or decision | Impact | Plan |
|---|---|---|
| No baseline commit | Git cannot prove backend files are unchanged. | State the limitation; rely on source inspection and the explicit no-backend-edit scope. |
| Global chrome reads `/v1/home/` for `site_profile` | The shell depends on the homepage aggregate, which is acceptable for the only Stage 5.3 route but must be revisited when other routes exist. | Use request memoization now; future stages need an approved site-identity source for non-home routes. |
| `contact.ts` domain module | Contact data has a distinct paginated contract and must not be conflated with homepage data. | **Approved:** keep `contact.ts`; do not move the reader into `home.ts`. |
| No local brand media | The project cannot supply a logo or photography without inventing it. | Use API media and a text wordmark fallback. |
| Latest news has no image field | The homepage cannot show news images from the list contract. | Render text-only news cards; do not infer an image. |
| `CoreValue.icon` has no documented vocabulary | Rendering it as a class, URL, or icon name is unsafe. | Use decorative accents, not semantic icons. |
| Desktop dropdown mechanism | A client menu would add unnecessary interactivity and state. | **Approved:** use native `<details>`/`<summary>` with semantic navigation/list markup; no separate desktop Client Component. |
| Project/news detail routes are future work | Cards would link to destinations that do not exist. | **Approved:** render cards as non-interactive content with no detail links, "Read More", or "View All". |
| About and navigation hrefs may target future routes | API destinations such as `/pages/{slug}`, `/careers`, or `/contact` can 404 until later stages. | Preserve the API destination exactly; never rewrite it to an invented path. Document the temporary staging dependency. |
| Production media origin is unknown | `next/image` cannot safely allow a wildcard host. | Derive a scoped pattern from `DJANGO_API_BASE_URL`; require an explicit pattern for any CDN. |
| Navigation content may not match desired labels | The UI cannot force labels without inventing menu data. | Content editors must supply the final menu through Django. The UI follows the API. |
| No Staff Login URL or map embed approval | Adding either would invent a destination or introduce an unreviewed embed. | Omit both until approved. |
| No jsdom after Stage 5.2 | Interactive DOM unit tests are unavailable without a new dependency. | Test pure logic and server-rendered markup; verify interaction in a real browser. |
| `cacheComponents` requires Suspense around request-time work | Awaiting data too high would block the shell. | Keep chrome data in focused Suspense boundaries; use the route `loading.tsx` for the homepage payload. |

### Resolved decisions carried into the plan

1. **API module:** `contact.ts` is approved and stays a domain reader; no strict four-module workaround.
2. **Project/news cards:** no links or fake actions to future routes; cards remain semantic, non-interactive content.
3. **Desktop navigation:** native `<details>`/`<summary>` in the server-rendered `Navbar`; no desktop client island.
4. **Mobile navigation:** `MobileMenu` remains the client island, preferring native dialog behavior with Escape and focus restoration.
5. **Request strategy:** one module-level React `cache()` wrapper per reader; reuse `site_profile` from `/v1/home/`; no `/v1/site-profile/` request.

No outstanding architecture decision remains in this plan. Implementation was completed on 2026-12-02.

## 16. Acceptance criteria

Stage 5.3 is accepted only when all of the following are true:

- `/` renders the five homepage sections in this exact order: Hero Slider, About Teaser, Core Values, Featured Projects, Latest News and Events.
- Every rendered content item comes from the API or actual API-supplied media. No company statistic, value, project, article, office, contact channel, menu destination, or CTA is invented.
- `site_profile` and `about_teaser` may be null; empty arrays, missing images, absent `open_jobs`, and missing office data do not crash the page or fabricate content.
- The hero is keyboard-accessible, manual, reduced-motion aware, and uses real slide content.
- About uses `about_teaser.href`.
- Core values render all API-returned values with no assumed icon vocabulary.
- Featured projects show real category/status/location/summary/cover fields, handle a null cover, and contain no detail link, "Read More", "View All", or nonfunctional button.
- Latest news shows real title/type/date/summary, renders no article image, invents no date, and contains no detail link, "Read More", "View All", or nonfunctional button.
- Main navigation comes from `/api/v1/navigation/main/`, preserves backend `href` values exactly, preserves nested structure, supports the backend's three-level depth, and is keyboard/ARIA accessible on desktop and mobile. Temporary not-found destinations are accepted until later routes exist.
- Desktop nested navigation uses native `<details>`/`<summary>` inside semantic navigation/list markup, with no unnecessary `role="menu"`/`role="menuitem"` and no separate desktop Client Component.
- `TopBar` renders only approved actual items; Staff Login is absent unless an approved URL is later added.
- `Footer` has Quick Links, Office Location, and Get in Touch columns plus the copyright section; no map embed is added.
- The layout uses the requested component structure, PascalCase filenames, and the existing `src/app/globals.css` location.
- `SiteHeader`, `Navbar`, and `Footer` remain Server Components; only `MobileMenu` and `HeroSlider` are client islands.
- `/v1/home/` is fetched once per server render, `/v1/navigation/main/` once, and `/v1/contact/locations/` once for the first page. No `/v1/site-profile/` request is made.
- Each API reader module defines one module-level React `cache()` wrapper, imported by all consuming Server Components; no component creates a memoized reader.
- `contact.ts` preserves the paginated `results` envelope and serializer field names; the primary-office helper only selects an item.
- Homepage sections receive data as props and do not fetch independently.
- No future corporate route, project/news detail link, "Read More", or "View All" destination is implemented in Stage 5.3.
- Header and footer degrade safely when their expected ancillary data fails; the homepage failure reaches the existing safe error boundary.
- `ApiError` still exposes only categories/status and does not retain raw Django bodies.
- `cacheComponents: true`, `partialPrefetching: true`, Next.js `16.4.6`, React `19.3.0`, and server-only API access are preserved.
- No Django backend file or API contract is changed.
- No new unnecessary dependency is added.
- `npm run test`, `npm run lint`, `npx tsc --noEmit`, and a clean `npm run build` all pass.
- Documentation accurately states that only `/` is implemented and that the remaining IA routes are future work.

## 17. Future-stage exclusions and information architecture

The following routes are documented for later stages and are **not implemented in Stage 5.3**.

| Area | Future route | Data source | Notes |
|---|---|---|---|
| Home | `/` | `/api/v1/home/`, `/api/v1/navigation/main/`, `/api/v1/contact/locations/` | Stage 5.3. |
| Who We Are / About | `/pages/[slug]` | `/api/v1/pages/{slug}/` | API `PAGE` links and `about_teaser.href` already use `/pages/{slug}`. An `/about` alias may be added later only if approved. |
| Our Projects | `/projects` | `/api/v1/projects/` (paginated) | Future listing stage. |
| Project detail | `/projects/[slug]` | `/api/v1/projects/{slug}/` | Future detail stage. Stage 5.3 homepage cards are intentionally non-linked until this route exists. |
| Sister Companies | `/companies` | `/api/v1/sister-companies/` (paginated) | Future listing stage. |
| Sister company detail | `/companies/[slug]` | `/api/v1/sister-companies/{slug}/` | Future detail stage. |
| News & Media | `/news` | `/api/v1/news/`, `/api/v1/videos/` (both paginated) | Future listing/media stage. |
| News detail | `/news/[slug]` | `/api/v1/news/{slug}/` | Future detail stage. Stage 5.3 homepage cards are intentionally non-linked until this route exists. |
| Careers | `/careers` | `/api/v1/careers/` (paginated) | Future listing stage; optional homepage `open_jobs` may be used there. |
| Career detail | `/careers/[slug]` | `/api/v1/careers/{slug}/` | Future detail stage. |
| Contact | `/contact` | `/api/v1/contact/locations/` (paginated) | Future contact page. Inquiry submission remains deferred until the conditional endpoint is approved and enabled. |
| Staff Login | External URL only | None in the current API | Render only after an approved URL exists. |

Future route names are frontend ownership proposals; the API contract remains authoritative. Preserve every backend navigation `href` exactly, even when the destination route is not implemented yet; the existing not-found boundary handles temporary missing pages. `EXTERNAL` links remain external and `NONE` is non-clickable. Project and news cards must not link to the future detail routes until those routes are implemented in an approved later phase. "View All" links are likewise excluded until their listing destinations exist.

**Stage 5.3 implemented.** Only `/` is implemented; the remaining information-architecture routes are future work.
