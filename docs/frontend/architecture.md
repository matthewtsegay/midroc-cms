# Proposed frontend architecture

## Scope and status

The Next.js App Router shell, Stage 5.3 corporate homepage, and approved Stage 5.4 public content routes are **implemented**. Sister-company, video-index, and other deferred routes remain proposals or out of scope. Choices in this document are **proposed** unless explicitly called verified. They do not alter Django response contracts. The installed versions verified in package metadata, lockfile, and `node_modules` are Next.js `16.4.6`, React `19.3.0`, and React DOM `19.3.0`.

## Route ownership

| Public route | Proposed owner | Backend source / compatibility |
|---|---|---|
| `/` | Homepage | **Implemented** in Stage 5.3. `GET /api/v1/home/`; navigation is loaded separately. |
| `/pages/[slug]` | Generic published CMS page | **Implemented** in Stage 5.4.2. `GET /api/v1/pages/{slug}/`. Django `PAGE` navigation hrefs and homepage `about_teaser.href` are preserved as `/pages/{slug}`. |
| `/projects`, `/projects/[slug]` | Project index and detail | **Implemented** in Stage 5.4.3. `GET /api/v1/projects/`, `/api/v1/project-categories/`, and `/api/v1/projects/{slug}/`. |
| `/news`, `/news/[slug]` | News index and detail | **Implemented** in Stage 5.4.4. `GET /api/v1/news/`, `/api/v1/news/{slug}/`. |
| `/careers`, `/careers/[slug]` | Career index and detail | **Implemented** in Stage 5.4.5. `GET /api/v1/careers/`, `/api/v1/careers/{slug}/`. |
| `/contact` | Read-only contact information page | **Implemented** in Stage 5.4.6. `GET /api/v1/contact/locations/` across all pages. Inquiry submission is deferred. |
| `/companies`, `/companies/[slug]` | Sister company index and detail | Deferred; requires a separately approved information-architecture scope. |
| `/videos` | Video index | Deferred; no existing navigation destination requires it. |

The backend contract directly verifies the `/pages/{slug}` href and sister company detail endpoint. Except for the implemented `/`, the public route names above are proposed frontend ownership, not existing Next.js routes. Django `INTERNAL` navigation links contain configured internal paths; route them only where a matching frontend route exists. `EXTERNAL` links remain external and `NONE` is non-clickable. Do not infer route destinations from titles.

## Rendering and component boundaries

**Implemented:** Use Server Components for page data and content rendering by default. The Stage 5.4 filters and pagination use native links/forms with server reads. Keep interactive islands small and client-side. The root layout composes the server-rendered `SiteHeader` and `Footer` inside focused Suspense boundaries; only `MobileMenu` and `HeroSlider` are client islands.

`useState` is for local UI state such as an open menu, selected tab, or dismissed notice. `useActionState` is for the result and pending state of a form/action. These hooks have different responsibilities and must not be described as interchangeable. Contact submission remains deferred, so no inquiry Action is part of this stage.

## Cache Components

**Verified configuration:** `cacheComponents: true` and `partialPrefetching: true` are present in `frontend/next.config.ts` for the installed Next.js `16.4.6` package. This establishes that the option is configured in this checkout, not that any content route is implemented or cached.

**Proposed architecture:** evaluate Cache Components and explicit cache boundaries for public CMS reads, with a short, documented freshness target. Until publish invalidation exists, choose freshness behavior deliberately and do not imply immediate CMS updates. Verify exact APIs against the installed version's Next.js documentation when implementation begins; do not copy cache APIs from older versions.

**Future integration:** Django-to-Next.js publish webhooks and tag/path revalidation do not exist. No backend publishing hook, delivery guarantee, signature, retry policy, or secret is confirmed. Design those as a separate backend/frontend integration. Scheduled revalidation or short cache lifetime can be considered as interim proposed behavior.

## API data and failure handling

Preserve response field names exactly as Django emits them, including `snake_case`. TypeScript interfaces should model the actual serializer fields and nullable values; do not silently camel-case or invent response properties. Normalize only in an explicit view-model layer if a later UI need justifies it.

The homepage uses the grouped `/api/v1/home/` payload and separately fetches `/api/v1/navigation/main/` (or the configured menu code). Handle `about_teaser: null`, optional `open_jobs`, empty arrays, HTTP errors, and media URLs as defined by the backend. List endpoints use DRF's `{count,next,previous,results}` envelope and page size 12 by default, maximum 50. The shared server-only client uses `cache: "no-store"`, a configurable default timeout, and safe `ApiError` categories; it does not expose Django response bodies or fetch error text.

## Diagrams

The nine diagrams linked in the [frontend documentation index](README.md#proposed-frontend-documentation-set) state verified, proposed, future, and deferred elements explicitly.
