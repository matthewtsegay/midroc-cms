# API architecture (Midroc corporate website)

## Purpose

This document defines the approved API architecture for the Midroc corporate website. It covers module ownership, URL aggregation, shared infrastructure, homepage orchestration, and the rules that keep public API responses consistent with the Django models and publishing workflow.

This is a design reference only. It does not implement serializers, views, endpoints, migrations, frontend code, or package changes.

## Architectural decision

The API uses a hybrid, domain-oriented architecture:

- Each Django application owns its models, admin configuration, serializers, views, and URL routes inside that application.
- The central `apps/api` package owns shared API infrastructure and cross-domain orchestration only.

This architecture was selected because it:

- keeps domain behavior next to the domain model it exposes;
- prevents `apps/api` from becoming a monolithic replacement for domain apps;
- avoids circular imports by defining one-way dependencies;
- preserves the existing Django app boundaries and migrations;
- allows shared API concerns to remain reusable and consistent.

## Target structure

```text
apps/
├── api/
│   ├── __init__.py
│   ├── urls.py
│   ├── pagination.py
│   ├── filters.py
│   ├── permissions.py
│   ├── throttling.py
│   └── views/
│       ├── __init__.py
│       └── home.py
│
├── core/
│   ├── models.py
│   ├── admin.py
│   └── api/
│       ├── __init__.py
│       ├── serializers.py
│       ├── views.py
│       └── urls.py
│
├── pages/
│   ├── models.py
│   ├── admin.py
│   └── api/
│       ├── __init__.py
│       ├── serializers.py
│       ├── views.py
│       └── urls.py
│
├── projects/
│   ├── models.py
│   ├── admin.py
│   └── api/
│       ├── __init__.py
│       ├── serializers.py
│       ├── views.py
│       └── urls.py
│
├── company/
│   ├── models.py
│   ├── admin.py
│   └── api/
│       ├── __init__.py
│       ├── serializers.py
│       ├── views.py
│       └── urls.py
│
├── news/
│   └── api/
│       ├── __init__.py
│       ├── serializers.py
│       ├── views.py
│       └── urls.py
│
├── careers/
│   └── api/
│       ├── __init__.py
│       ├── serializers.py
│       ├── views.py
│       └── urls.py
│
└── contact/
    └── api/
        ├── __init__.py
        ├── serializers.py
        ├── views.py
        └── urls.py
```

Rules:

- Do not place database models or migrations in `apps/api`.
- Do not move existing Django models, admin files, or migrations.
- `services` has no models and no API package.
- `apps.api` does not need to be added to `INSTALLED_APPS` unless templates, static files, or app-registry features are introduced later.

## Responsibility matrix

| Package | Responsibility |
|---|---|
| `apps.api.urls` | Aggregates all versioned API routes under `/api/v1/` |
| `apps.api.pagination` | Shared pagination class |
| `apps.api.filters` | Generic, model-agnostic query-parameter helpers |
| `apps.api.permissions` | Shared permission policy helpers |
| `apps.api.throttling` | Shared throttle definitions |
| `apps.api.views.home` | Cross-domain `/api/v1/home/` orchestration |
| `apps.core.api` | Site profile and navigation endpoints; reusable hero/core serializers |
| `apps.pages.api` | Content page detail and About Us teaser serializer |
| `apps.company.api` | Core values, awards, sister companies, sister company detail |
| `apps.projects.api` | Project categories, projects, project images/cover representation |
| `apps.news.api` | News/events and video listing derived from published media |
| `apps.careers.api` | Job openings |
| `apps.contact.api` | Offices, public channels, optional inquiry submission |

## URL aggregation

The root URL configuration must preserve the existing health endpoint by routing `/api/` through `apps.core.urls`, where `health/` already exists.

Target `config/urls.py`:

```python
urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("apps.core.urls")),
    path("api/v1/", include("apps.api.urls")),
]
```

Health resolution:

- `apps.core.urls` defines `path("health/", health_check, name="health")`.
- `/api/` + `health/` resolves to `/api/health/`.
- Do not add a separate `path("api/health/", ...)` entry.
- Do not register health in `apps.api.urls`.
- The incorrect route `/api/health/health/` must be avoided.

Central API routing:

- `/api/v1/home/` -> `apps.api.views.home`
- `/api/v1/` -> `apps.core.api.urls`
- `/api/v1/` -> `apps.pages.api.urls`
- `/api/v1/` -> `apps.projects.api.urls`
- `/api/v1/` -> `apps.company.api.urls`
- `/api/v1/` -> `apps.news.api.urls`
- `/api/v1/` -> `apps.careers.api.urls`
- `/api/v1/` -> `apps.contact.api.urls`

Domain URLconfs must not repeat `/api/v1/`; the prefix is applied once by `config/urls.py`.

Use per-domain URL namespaces (`core_api`, `pages_api`, `projects_api`, and so on) to prevent reverse-name collisions.

## Import direction

Allowed:

```text
config/urls.py
  -> apps/api/urls.py
      -> apps/<domain>/api/urls.py
          -> apps/<domain>/api/views.py
              -> apps/<domain>/api/serializers.py
              -> apps/api/{pagination,filters,permissions,throttling}

apps/api/views/home.py
  -> domain serializers
  -> domain models
```

Forbidden:

```text
apps/<domain>/api/* -> apps/api/urls.py
apps/<domain>/api/* -> apps/api/views/home.py
apps/api/models.py
```

This keeps URL aggregation one-way and prevents homepage orchestration from creating circular imports.

## Shared API infrastructure

### Pagination

`apps/api/pagination.py` owns shared DRF `PageNumberPagination`:

- default page size: `12`
- query parameter: `page_size`
- maximum page size: `50`
- response keys: `count`, `next`, `previous`, `results`

### Filtering utilities

`apps/api/filters.py` owns generic helpers only:

- boolean parsing;
- date parsing;
- choice validation;
- field-style validation errors.

Domain views own allowlisted ordering values and domain-specific ordering errors.

Domain visibility and domain-specific filtering stay in the owning domain's API module or queryset helper.

### Permissions

`apps/api/permissions.py` owns reusable permission policy helpers.

Public endpoints are anonymous read-only. Public views explicitly use no authentication and `AllowAny`. Future staff APIs are a separate contract.

### Throttling

`apps/api/throttling.py` owns reusable throttling definitions:

- anonymous rate: `120/hour`
- contact inquiry scope: `5/hour`

Use DRF built-in throttling; no new dependency is required.

## Homepage orchestration

`/api/v1/home/` is implemented in `apps/api/views/home.py` because it aggregates several domains. It reuses domain serializers, including `apps.news.api.serializers.NewsArticleListSerializer` for `latest_news`.

Required homepage keys:

- `site_profile`
- `hero_slides`
- `about_teaser`
- `featured_projects`
- `core_values`
- `latest_news`

Optional key:

- `open_jobs`, emitted only when `HOME_INCLUDE_OPEN_JOBS=True`

Maximum counts:

| Section | Maximum |
|---|---:|
| `featured_projects` | 6 |
| `latest_news` | 5 |
| `core_values` | 8 |
| `open_jobs` | 5 |

The homepage must reuse domain serializers from `core`, `pages`, `projects`, `company`, `news`, and `careers`. Do not duplicate domain serializers solely for homepage use.

`about_teaser` is sourced from the published `ContentPage` whose slug equals `HOME_ABOUT_PAGE_SLUG`. If no published page matches, `about_teaser` is `null`.

## Project publication ordering

`Project.published_at` is nullable. Do not change the model to solve query ordering.

For featured projects, project-list default ordering, and `ordering=-published_at`, use:

```python
from django.db.models import F

project_ordering = (
    F("published_at").desc(nulls_last=True),
    "-created_at",
    "-pk",
)
```

For `ordering=published_at`, use:

```python
(
    F("published_at").asc(nulls_last=True),
    "created_at",
    "pk",
)
```

NULL publication dates sort last.

## Navigation URL contract

All navigation items expose a computed `href` field.

| Link type | `href` value | Frontend route |
|---|---|---|
| `PAGE` | `/pages/{page_slug}` | Proposed frontend owner: `/pages/[slug]`; route is not implemented in the verified starter. |
| `INTERNAL` | normalized configured internal route | existing App Router route |
| `EXTERNAL` | configured external URL | external navigation |
| `NONE` | `null` | non-clickable item |

Rules:

- `PAGE`: use the linked published `ContentPage.slug`; emit `page_slug`; omit non-published linked pages; do not derive the route from title or menu label.
- `INTERNAL`: trim the configured URL, reject protocol-relative URLs beginning with `//`, reject schemes, backslashes, control characters, `javascript:`, and `data:`. Normalize the path separately from query parameters and fragment so those components are preserved correctly.
- `EXTERNAL`: return the configured external URL after trimming; allow http/https only.
- `NONE`: return `href: null` and `page_slug: null`.

**Verified:** Next.js App Router is used and `frontend/next.config.ts` has no `trailingSlash` override. Django PAGE links and the homepage About teaser use `/pages/{slug}`. **Proposed:** implement `/pages/[slug]` to own those links and `/companies/[slug]` for sister company detail. Neither route exists in the current starter. The proposed `/about` route is an alias to the configured About CMS page, not a second content owner. See [frontend route ownership](../../frontend/architecture.md#route-ownership).

## Query optimization

Use relationship loading in the owning domain view or reusable domain query helper:

- navigation: prefetch active children and select published linked pages;
- page detail: prefetch active sections;
- sister company detail: prefetch active sections;
- project list/detail: `select_related("category")`, prefetch ordered images;
- video listing: `select_related("article")`;
- news detail: prefetch ordered media;
- contact locations: prefetch public channels;
- homepage: reuse optimized domain query paths.

## Preserved decisions

This architecture does not change:

- endpoint paths;
- response structures;
- permissions and security rules;
- pagination and filtering behavior;
- publishing workflows;
- public field exclusions;
- optional contact submission behavior.

Only module ownership and URL aggregation are architectural concerns.
