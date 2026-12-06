# Software Architecture and Design Document — Midroc Corporate Website

## Document control

| Item | Value |
|---|---|
| System | Midroc corporate website backend and public API |
| Status | Backend ready for Next.js integration |
| Scope | Django/DRF backend, CMS authoring model, public API, database, validation, deployment guidance |
| Last verified | 2026-12-01 |
| Command evidence | `manage.py check` OK; `makemigrations --check --dry-run` no changes; full suite 206 tests OK |
| Diagram format | Mermaid source (`.mmd`); no renderer is installed in this repository |

## 1. Purpose and scope

This document is the authoritative architecture and design reference for the backend delivered before Next.js integration. It describes the current implementation, not planned features.

In scope:

- Django app boundaries and ownership.
- Shared API infrastructure in `apps/api`.
- Public JSON API under `/api/v1/` and health probe under `/api/health/`.
- CMS publishing rules exposed through the public API.
- PostgreSQL data model, constraints, indexes, and validation strategy.
- Security, throttling, performance, testing, operations, and residual risks.

Out of scope:

- Next.js page/component implementation.
- New models, migrations, packages, or endpoint contracts.
- Staff/admin APIs beyond Django Admin.
- Rendered diagram binaries (no `mmdc` or Mermaid package is available).

## 2. System context

The system is a headless CMS backend. Editors create and publish content in Django Admin. The public website is a separate Next.js frontend that consumes anonymous, read-only JSON APIs. PostgreSQL is the system of record. Media files are stored through Django file/image fields and exposed as absolute URLs when request context is available.

See `diagrams/system-context.mmd` and `diagrams/container.mmd`.

External actors:

| Actor | Interaction |
|---|---|
| Public visitor | Indirect consumer through the Next.js frontend |
| CMS editor | Creates and publishes content in Django Admin |
| Next.js frontend | Calls `/api/v1/*` and `/api/health/` |
| Monitoring probe | Calls `GET /api/health/` |
| External video host | Referenced by `NewsMedia.external_url`; not called by the backend |

## 3. Architecture constraints

- Preserve the hybrid, domain-owned architecture. Do not move models or migrations into `apps/api`.
- `apps/api` owns shared infrastructure and the cross-domain homepage only.
- Public API responses are read-only except the optional, disabled-by-default contact inquiry POST.
- No `django-filter`; manual allowlisted query parsing is used.
- No new dependency is required for throttling or pagination.
- No model or migration changes are part of this stabilization work.
- Hidden records return `404`, not `403`.
- Public field exclusions are contract rules, not optional hygiene.
- Frontend routes use no trailing slash by default; Django API detail routes retain trailing slashes.

## 4. Quality attributes

| Attribute | Requirement | Implemented tactic |
|---|---|---|
| Correctness | Public responses match model state and publishing rules | Explicit serializers, visibility-filtered querysets, regression tests |
| Security | Anonymous users cannot write CMS data or read private fields | `AllowAny` + `[]` auth on public read views; `http_method_names`; field allowlists; hidden 404s |
| Performance | Stable query counts for lists and homepage | `select_related`, filtered `Prefetch(... to_attr=...)`, `.only()`, capped homepage arrays |
| Determinism | Repeated requests return stable order | Explicit `order_by` with tie-breakers; lowest-pk `SiteProfile` selection |
| Maintainability | Domain behavior lives with domain code | Domain `api/` packages; shared helpers only in `apps/api` |
| Testability | API contracts are executable | 206 Django tests across models, serializers, views, URLs, flags, and query counts |
| Deployability | No schema drift | `makemigrations --check --dry-run` reports no changes |
| Extensibility | New domains can join without central rewrites | Namespaced domain URLconfs included once by `apps/api/urls.py` |

## 5. Architecture overview

### 5.1 Layering

```text
config/urls.py
  ├── /api/        -> apps.core.urls (health)
  └── /api/v1/     -> apps.api.urls
                       ├── home (cross-domain APIView)
                       └── domain URLconfs
                            -> domain views
                                 -> domain serializers
                                      -> domain models/querysets
                                           -> PostgreSQL / media storage

Shared: apps/api/{pagination,filters,permissions,throttling}
```

Import direction is one-way. Domain API modules may import shared helpers but must not import `apps.api.urls` or `apps.api.views.home`.

See `diagrams/component.mmd`.

### 5.2 Responsibility matrix

| Package | Responsibility |
|---|---|
| `apps.api.urls` | Aggregates all versioned routes under `/api/v1/` |
| `apps.api.pagination` | `CmsPageNumberPagination`, page size 12, max 50 |
| `apps.api.filters` | Boolean/date/choice parsing and field-style validation errors |
| `apps.api.permissions` | `PUBLIC_AUTHENTICATION_CLASSES`, `PUBLIC_PERMISSION_CLASSES` |
| `apps.api.throttling` | Reusable throttle definitions |
| `apps.api.views.home` | Cross-domain `/api/v1/home/` aggregation |
| `apps.core.api` | Site profile, navigation, hero/core serializers |
| `apps.pages.api` | Published content pages and About Us teaser serializer |
| `apps.company.api` | Core values, awards, sister companies, sections |
| `apps.projects.api` | Categories, projects, images, cover selection |
| `apps.news.api` | News/articles, media, derived videos |
| `apps.careers.api` | Open job openings |
| `apps.contact.api` | Offices/channels, optional inquiry creation |

## 6. Runtime behavior

### 6.1 Request pipeline

1. `config/urls.py` routes `/api/` to `apps.core.urls` and `/api/v1/` to `apps.api.urls`.
2. `apps/api/urls.py` includes domain URLconfs once; domain URLconfs do not repeat `/api/v1/`.
3. Public views explicitly set `authentication_classes = []` and `permission_classes = [AllowAny]`.
4. Views apply domain visibility rules before serialization.
5. Domain serializers allowlist fields and resolve media URLs from request context.
6. DRF renders JSON; paginated lists emit `count`, `next`, `previous`, `results`.

See `diagrams/sequence-request.mmd` and `diagrams/request-flows.mmd`.

### 6.2 Health probe

`GET /api/health/` and `HEAD /api/health/` return a static JSON status payload. `POST` and other methods return `405` through `@require_http_methods(["GET", "HEAD"])`. The route is defined only in `apps.core.urls`; `/api/health/health/` does not resolve.

### 6.3 Homepage aggregation

`GET /api/v1/home/` is implemented in `apps/api/views/home.py`. It always emits:

- `site_profile`
- `hero_slides`
- `about_teaser`
- `featured_projects`
- `core_values`
- `latest_news`

`open_jobs` is emitted only when `HOME_INCLUDE_OPEN_JOBS=True`. There is intentionally no `primary_nav` key. `site_profile` is the lowest-pk `SiteProfile` row or `null`. `about_teaser` is the published `ContentPage` matching `HOME_ABOUT_PAGE_SLUG` or `null`, with `href = /pages/{slug}`.

Caps: 6 featured projects, 8 core values, 5 news articles, 5 open jobs.

### 6.4 CMS publishing flow

Django Admin remains the authoring tool. Editors set status fields; model `clean()`/`save()` enforce cross-field rules; public APIs only read published/active records. See `diagrams/sequence-cms-publishing.mmd`.

## 7. Data architecture

PostgreSQL is the system of record. All models use Django surrogate `BigAutoField` primary keys. Media is stored as file/image references, not blobs.

Key rules:

- `SiteProfile` is a singleton enforced in model validation and admin; the API selects the lowest-pk row deterministically.
- `ContentPage.status=PUBLISHED` controls public visibility and `published_at`.
- `Project.published_at` is nullable; ordering uses `F("published_at").desc(nulls_last=True), "-created_at", "-pk"` rather than a schema change.
- `ProjectImage` enforces one cover per project with a conditional unique constraint.
- `OfficeLocation` enforces one primary office with a conditional unique constraint.
- Navigation depth is limited to three levels; cycles and cross-menu parents are rejected.
- Bulk `QuerySet.update()` and raw SQL bypass model validation; DB constraints still apply where defined.

See `database/database-design.md`, `database/relationships.md`, `database/constraints-and-indexes.md`, `database/implementation-notes.md`, and `diagrams/erd.mmd`.

## 8. API design

- Base URL: `/api/v1/`.
- Public content endpoints allow anonymous `GET`, `HEAD`, and `OPTIONS`.
- Write methods return `405` on public content endpoints.
- `POST /api/v1/contact/inquiries/` is the only public write endpoint and is disabled by default.
- Paginated lists use `page_size=12`, `page_size_query_param=page_size`, and `max_page_size=50`.
- Invalid known parameters return field-style `400`; unknown parameters are ignored.
- Blank `category` on `/api/v1/projects/` returns `400`.
- Explicit serializer field lists are mandatory; `fields = "__all__"` is forbidden.
- `contract_amount`, `currency`, audit users, publish-control flags, and private inquiry data are never exposed. `Project.is_featured` is the approved boolean exception.

See `api/endpoint-catalog.md`, `api/serializer-design.md`, `api/filtering-pagination.md`, and `api/permissions-and-security.md`.

## 9. Security architecture

- Secure DRF defaults: `SessionAuthentication`, `IsAuthenticated`, JSON-only renderer.
- Public views override with no authentication and `AllowAny`.
- Anonymous throttle: `120/hour`; contact scope: `5/hour`.
- CORS currently allows `http://localhost:3000`; production origins must be explicit.
- Hidden records return `404`; public field allowlists prevent private data exposure.
- Navigation href normalization rejects protocol-relative URLs, schemes, backslashes, control characters, `javascript:`, and `data:`.
- Contact inquiry PII is not logged, returned on any GET route, or emailed.
- Future session-authenticated staff APIs require a separate CSRF/origin contract.

Production prerequisites are documented in `operations/validation-and-release-checklist.md`.

## 10. Performance and reliability

- Field-limited querysets reduce payload construction overhead.
- `select_related` and filtered `Prefetch(... to_attr=...)` prevent N+1 queries.
- Homepage caps bound worst-case response size and query work.
- Query-count regression tests exist for homepage, projects, news, company, and contact endpoints.
- Nullable publication dates are ordered last using expressions with deterministic tie-breakers.
- Throttling protects anonymous and contact endpoints.
- Health endpoint is a static response with no database access.

## 11. Configuration

| Setting | Default | Effect |
|---|---|---|
| `CONTACT_INQUIRY_API_ENABLED` | `False` | Registers contact POST only when true |
| `HOME_INCLUDE_OPEN_JOBS` | `False` | Adds `open_jobs` to homepage only when true |
| `HOME_ABOUT_PAGE_SLUG` | `about-us` | Source slug for homepage About Us teaser |
| `MEDIA_URL` | `media/` | Media reference prefix |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Local frontend origin |

See `backend/configuration.md` and `operations/local-development.md`.

## 12. Testing and validation

Final stabilization results:

```text
python manage.py check                         -> System check identified no issues (0 silenced).
python manage.py makemigrations --check --dry-run -> No changes detected
python manage.py test --noinput -v 1            -> Ran 206 tests ... OK
```

Coverage areas: model validation, constraints, admin behavior, serializers, visibility, filters, ordering, pagination, feature flags, URL reversal/resolution, read-only methods, query counts, and the homepage contract.

See `backend/testing-strategy.md` and `operations/validation-and-release-checklist.md`.

## 13. Deployment view

The backend runs as a Django/DRF application behind an ASGI server, backed by PostgreSQL and a media volume. Local CORS and host settings are development-oriented; production must set explicit origins, hosts, TLS, trusted proxies, and secret management.

See `diagrams/deployment.mmd` and `operations/local-development.md`.

## 14. Architecture decisions

| ID | Decision | Rationale | Consequences |
|---|---|---|---|
| ADR-01 | Hybrid domain-owned API | Domain knowledge stays with models; `apps/api` stays shared-only | Requires discipline on import direction |
| ADR-02 | Explicit serializers | Prevents accidental field exposure | More code, safer contract |
| ADR-03 | Nulls-last ordering expressions | Handles nullable `published_at` without migration | Query logic must be reused consistently |
| ADR-04 | Capped homepage arrays | No pagination on grouped homepage payload | Caps are contract constants |
| ADR-05 | Optional contact POST behind flag | Avoids public write surface by default | Route absent when disabled |
| ADR-06 | No `primary_nav` on homepage | Navigation remains a separate endpoint | Frontend must call navigation endpoint |
| ADR-07 | Lowest-pk SiteProfile selection | Deterministic behavior without a new migration | Singleton is still validation-enforced, not DB-enforced |
| ADR-08 | Blank project category is `400` | Matches other known-parameter validation | Contract behavior clarified in docs |

## 15. Risks and non-goals

| Risk / non-goal | Status | Mitigation / decision |
|---|---|---|
| Next.js frontend not implemented | Open | Backend contract is frozen and documented; frontend work is a separate phase |
| Production CORS/hosts not configured | Open | Release checklist requires explicit values |
| No email delivery for inquiries | Accepted by design | Store only; do not promise notifications |
| No consent field on `ContactInquiry` | Deferred | Add only if product/legal requirement appears |
| Mermaid renderer absent | Accepted | Source `.mmd` files are canonical; render only if a renderer is added |
| Singleton `SiteProfile` not DB-enforced | Accepted | Model/admin validation plus deterministic lowest-pk API selection |
| Bulk/raw data writes bypass validation | Known | DB constraints catch defined cases; admin path is authoritative |

## 16. Readiness conclusion

The backend is ready for Next.js integration against the documented `/api/v1/` contract. Production deployment remains conditional on host/origin/TLS/proxy/secret hardening. No further backend changes are required for the current integration scope.

## 17. Document map

- `docs/README.md` — documentation index and rendering note.
- `docs/architecture/api/` — endpoint, serializer, filtering, permission, workflow, and prerequisite contracts.
- `docs/architecture/database/` — schema, relationships, constraints, and implementation notes.
- `docs/architecture/backend/` — app structure, domains, shared layer, configuration, testing.
- `docs/architecture/operations/` — local development and release checklist.
- `docs/architecture/diagrams/` — Mermaid sources for context, containers, components, sequences, ERD, and deployment.
