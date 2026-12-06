# API implementation prerequisites

This document records the verified prerequisites and implementation status for the approved API design.

## Existing models

| App | Models |
|---|---|
| `core` | `SiteProfile`, `HeroSlide`, `NavigationMenu`, `NavigationItem` |
| `pages` | `ContentPage`, `ContentSection` |
| `company` | `CoreValue`, `Award`, `SisterCompany`, `SisterCompanySection` |
| `services` | none |
| `projects` | `ProjectCategory`, `Project`, `ProjectImage` |
| `news` | `NewsArticle`, `NewsMedia` |
| `careers` | `JobOpening` |
| `contact` | `OfficeLocation`, `ContactChannel`, `ContactInquiry` |

## Existing migrations

| App | Migrations | Applied |
|---|---|---|
| `careers` | `0001_initial` | Yes |
| `company` | `0001_initial`, `0002_sistercompany_banner_image_and_more`, `0003_remove_sistercompanysection_sister_company_section_not_empty_and_more` | Yes |
| `contact` | `0001_initial` | Yes |
| `core` | `0001_initial`, `0002_alter_navigationitem_url` | Yes |
| `news` | `0001_initial` | Yes |
| `pages` | `0001_initial` | Yes |
| `projects` | `0001_initial`, `0002_project_proj_progress_gte_0_and_more` | Yes |
| `services` | none | N/A |

All observed migrations are applied. There are no unapplied migrations.

`makemigrations --check --dry-run` currently reports no changes.

## Sister company verification

Verified fields on `SisterCompany`:

- `banner_image`;
- `seo_title`;
- `seo_description`.

Verified section model:

- `SisterCompanySection` exists.
- It has an explicit `sister_company` FK.
- It uses `related_name="sections"`.
- `company.0002` added the fields and created the model.
- `company.0003` finalized the `sister_company_section_not_empty` constraint.
- both migrations are applied.

No missing database prerequisite was identified for sister company detail pages.

## Missing models

No new model is required for the approved v1 API contract.

| Requirement | Status |
|---|---|
| Dedicated homepage model | not required; use settings and domain models |
| Dedicated About Us teaser model | not required; use published `ContentPage` |
| Dedicated Video model | not required in v1; derive from `NewsMedia` |
| API models in `apps.api` | forbidden by architecture |
| Contact consent field | absent; required only if consent storage becomes a product/legal requirement |

If independent video management is later confirmed, a new model and migration would be a separate design task.

## Database changes required

No additional database change is required for the Pages API.

The only implementation-related schema change was a non-destructive Core navigation fix:

- `core.0002_alter_navigationitem_url` changed `NavigationItem.url` from `URLField` to `CharField(max_length=500, blank=True, default="")`;
- the migration was generated and applied without resetting PostgreSQL or altering historical migrations;
- model and API validation now share the same safe internal/external URL helpers.

The nullable `Project.published_at` ordering issue is solved in query ordering with `F("published_at").desc(nulls_last=True)`, not by changing the model.

## Missing non-database implementation prerequisites

| Item | Status | Required before implementation |
|---|---|---|
| `apps/api` shared package | created in Stage 3.1 | shared pagination, filters, permissions, throttling, and URL aggregation exist |
| domain `api/` packages | `apps.core.api`, `apps.pages.api`, `apps.company.api`, `apps.projects.api`, `apps.news.api`, `apps.careers.api`, and `apps.contact.api` created | all approved v1 domain API packages exist |
| `apps.api.urls` | created in Stage 3.1; Pages included in Stage 3.2; Company included in Stage 3.3; Projects included in Stage 3.4; News included in Stage 3.5; Careers included in Stage 3.6; Contact included in Stage 3.7 | aggregates Core, Pages, Company, Projects, News, Careers, and Contact API routes |
| `REST_FRAMEWORK` settings | configured in Stage 3.1 | secure defaults, JSONRenderer, pagination, and throttling |
| homepage settings | configured in Stage 3.1; homepage view deferred | `HOME_ABOUT_PAGE_SLUG` and `HOME_INCLUDE_OPEN_JOBS` are available |
| contact flag | configured in Stage 3.1 | `CONTACT_INQUIRY_API_ENABLED=False` by default |
| About Us content page | not found | seed and publish `ContentPage` with configured slug |
| navigation records | not found | seed menus and items if sitemap navigation is required |
| frontend dynamic page route | absent | proposed `/pages/[slug]` owner for `/pages/{slug}`; see [frontend route ownership](../../frontend/architecture.md#route-ownership) |
| production CORS | local only | configure explicit production origins |
| production `ALLOWED_HOSTS` | local only | configure deployment hosts |
| email delivery | no standard `EMAIL_BACKEND` | add only if notifications are required |
| privacy consent storage | absent | decide only if required |

## Architecture prerequisites

Implement the approved hybrid structure:

- domain serializers, views, and URLs live in each domain app's `api/` package;
- `apps/api` owns only shared URL aggregation, pagination, filters, permissions, throttling, and homepage orchestration;
- no domain API module imports `apps.api.urls`;
- no domain API module imports `apps.api.views.home`;
- no models or migrations are added to `apps.api`.

## Health routing prerequisite

Preserve the existing health endpoint by using:

```python
urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("apps.core.urls")),
    path("api/v1/", include("apps.api.urls")),
]
```

`apps.core.urls` already defines `health/`, so the resulting route is `/api/health/`. Do not add a separate health route under `apps.api.urls`.

## Project ordering prerequisite

Use query ordering only:

```python
from django.db.models import F

project_ordering = (
    F("published_at").desc(nulls_last=True),
    "-created_at",
    "-pk",
)
```

Use it for homepage featured projects, `/api/v1/projects/` default ordering, and `ordering=-published_at`.

## Navigation prerequisite

Use one computed `href` field:

- `PAGE`: `/pages/{page_slug}`;
- `INTERNAL`: normalized configured internal route;
- `EXTERNAL`: configured external URL;
- `NONE`: `null`.

For INTERNAL URLs:

- reject protocol-relative URLs beginning with `//`;
- reject schemes;
- reject backslashes;
- reject control characters;
- reject `javascript:` and `data:`;
- normalize the path separately from query parameters and fragments;
- preserve query parameters and fragments correctly.

## Documentation status

The canonical API documentation now lives in `docs/architecture/api/`. The former `docs/api/` and duplicate `backend/docs/database/` trees were consolidated into `docs/architecture/`.

## Stage 3.1 implementation status

- Implemented the shared `apps/api` package, DRF settings, feature flags, and central `/api/v1/` URL aggregation.
- Implemented `GET /api/v1/site-profile/` and `GET /api/v1/navigation/{code}/` in `apps.core.api`.
- Preserved `GET /api/health/` through `apps.core.urls`; no duplicate health route was added.
- Added Core API tests for anonymous access, serialization fields, missing records, nested navigation ordering, visibility, href normalization, and URL resolution.
- No models or migrations were changed.
- Full test suite at the end of Stage 3.1: 41 tests, OK.
- The original `NavigationItem.url` `URLField` caveat was corrected after Stage 3.1: the field is now a `CharField`, conditional validation is shared by model/admin/API, and relative INTERNAL paths can be saved safely.

## Stage 3.2 Pages API implementation status

- Added `apps.pages.api` with serializers, detail view, and domain URLs.
- Added `GET /api/v1/pages/{slug}/` for published `ContentPage` records only.
- Active `ContentSection` records are prefetched and ordered by `display_order`, then `pk`.
- `ContentPageDetailSerializer` exposes only approved page fields; `ContentSectionSerializer` exposes only approved section fields.
- `HomeAboutTeaserSerializer` was added for homepage reuse; it is now used by the Stage 4.2 homepage endpoint.
- No Pages model fields, migrations, or PostgreSQL data were changed.
- Added Pages API tests for anonymous retrieval, draft/missing 404 responses, active-section filtering, section ordering, field exclusions, read-only methods, query-count stability, URL reversal, and teaser serialization.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, full test suite 59 tests OK.

## Stage 3.3 Company API implementation status

- Added `apps.company.api` with serializers, views, and domain URLs.
- Implemented `CoreValueSerializer`, `AwardSerializer`, `SisterCompanyListSerializer`, `SisterCompanySectionSerializer`, and `SisterCompanyDetailSerializer`.
- Implemented anonymous read-only list views for core values, awards, and sister companies, plus a sister company detail view.
- Added `GET /api/v1/core-values/`, `GET /api/v1/awards/`, `GET /api/v1/sister-companies/`, and `GET /api/v1/sister-companies/{slug}/`.
- Awards support `year`; invalid values return a field-style `400`.
- Visibility rules: active core values, published awards, active sister companies, and active sister company sections only.
- Query optimizations: list responses use field-limited querysets without nested sections; sister company detail uses `Prefetch` with `to_attr` and deterministic section ordering.
- No Company model fields, migrations, or PostgreSQL data were changed.
- Added `apps.company.tests_api` covering visibility, filtering, ordering, pagination, public fields, read-only methods, 404 behavior, and query counts.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, full test suite 87 tests OK.
- No unresolved Company API prerequisite. The local database had no `SiteProfile`, `main` navigation menu, or published `about-us` page during smoke testing; those existing endpoints returned `404` for missing content, not because of routing.

## Stage 3.4 Projects API implementation status

- Added `apps.projects.api` with serializers, views, and domain URLs.
- Implemented `ProjectCategorySerializer`, `ProjectCategorySummarySerializer`, `ProjectImageSerializer`, `ProjectListSerializer`, and `ProjectDetailSerializer`.
- Added `GET /api/v1/project-categories/`, `GET /api/v1/projects/`, and `GET /api/v1/projects/{slug}/`.
- Category and project access is anonymous and read-only; write methods return `405`.
- Visibility rules: active categories and published projects only.
- Project filters: `category`, `status`, `featured`, `published_from`, `published_to`, and `ordering`.
- Invalid known parameters return field-style `400`; unknown parameters are ignored.
- Default and `-published_at` ordering use `F("published_at").desc(nulls_last=True)`, then `-created_at`, then `-pk`; `published_at` uses nulls-last ascending ordering.
- Public project fields include `is_featured` and `cover_image`; contract, audit, and publish-control fields remain excluded.
- Cover image prefers an `is_cover=True` prefetched image, then the first image by `display_order`, then `pk`.
- Query counts remain stable as project/image counts grow because list and detail querysets are field-limited and prefetch images with `to_attr="public_images"`.
- Shared filter helpers were hardened to handle tuple-style choices and malformed dates as field-style `400` responses.
- No Project model fields, migrations, or PostgreSQL data were changed; smoke data was created inside a rolled-back transaction.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, full test suite 117 tests OK; frontend `npm run lint` passed.

## Stage 3.5 News and Media API implementation status

- Added `apps.news.api` with serializers, views, and domain URLs registered under the `news_api` namespace.
- Implemented `NewsMediaSerializer`, `NewsArticleListSerializer`, `NewsArticleDetailSerializer`, and `VideoSerializer`.
- Implemented anonymous read-only `GET /api/v1/news/`, `GET /api/v1/news/{slug}/`, and `GET /api/v1/videos/`; write methods return `405`.
- Visibility rules: `NewsArticle.status=PUBLISHED` for list/detail, and `NewsMedia.media_type=VIDEO` with a published related article for videos.
- News list fields: `title`, `slug`, `content_type`, `summary`, `published_at`; detail adds `body` and ordered `media`.
- Media fields: `media_type`, `file`, `external_url`, `caption`, `display_order`; `file` is absolute only with request context and is `null` for video rows.
- Video fields: `external_url`, `caption`, `display_order`, `article_title`, `article_slug`, `published_at`.
- News filters: `content_type`, `published_from`, `published_to`, `year`, and allowlisted `ordering` values `-published_at`, `published_at`, `title`.
- Video filters: `article`, `published_from`, `published_to`, and allowlisted `ordering` values `-published_at`, `published_at`, `display_order`, `-display_order`, `article_title`.
- Default news ordering uses `F("published_at").desc(nulls_last=True), "-created_at", "-pk"`; default video ordering uses article `published_at` descending with nulls last, then `display_order`, `pk`.
- News detail prefetches ordered media with `to_attr="public_media"`; video listing uses `select_related("article")` and field-limited querysets.
- No News model fields, migrations, or PostgreSQL data were changed.
- `NewsArticleListSerializer` preserves the reusable field contract for the homepage `latest_news` section, implemented in Stage 4.2.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, `python manage.py test apps.news` 28 tests OK, full test suite 143 tests OK.

## Stage 3.6 Careers API implementation status

- Added `apps.careers.api` with serializers, views, and domain URLs registered under the `careers_api` namespace.
- Implemented `JobOpeningListSerializer` and `JobOpeningDetailSerializer` using only approved public fields.
- Implemented anonymous read-only `GET /api/v1/careers/` and `GET /api/v1/careers/{slug}/`; write methods return `405`.
- Visibility rules: `JobOpening.status=OPEN` for list and detail; `DRAFT` and `CLOSED` jobs are omitted from the list and return `404` on detail.
- Careers list fields: `title`, `slug`, `department`, `employment_type`, `location`, `closing_date`, `published_at`; detail adds `description` and `requirements`.
- Careers filters: `department` (case-insensitive exact), `employment_type` (choice), `location` (case-insensitive contains), `closing_before`, and `closing_after`. Invalid known parameters return field-style `400`; unknown parameters are ignored.
- Allowlisted ordering values: `-published_at`, `published_at`, `closing_date`, `-closing_date`, `title`. Default and `-published_at` ordering use `F("published_at").desc(nulls_last=True), "-created_at", "-pk"`.
- Jobs do not auto-expire by `closing_date`; editors must set `status=CLOSED`.
- List and detail querysets are field-limited to keep query counts stable.
- Added `apps.careers.tests_api` covering visibility, fields, filters, invalid parameters, unknown parameters, ordering, pagination, deadline behavior, 404 behavior, read-only methods, query counts, and URL resolution.
- No Careers model fields, migrations, or PostgreSQL data were changed.
- `JobOpeningListSerializer` preserves the reusable field contract for the optional homepage `open_jobs` section, implemented in Stage 4.2 behind `HOME_INCLUDE_OPEN_JOBS`.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, `python manage.py test apps.careers` 21 tests OK, full test suite 164 tests OK.

## Stage 3.7 Contact API implementation status

- Added `apps.contact.api` with serializers, views, and domain URLs registered under the `contact_api` namespace.
- Implemented `ContactChannelSerializer`, `OfficeLocationSerializer`, `ContactInquiryCreateSerializer`, and `ContactInquiryCreatedSerializer`.
- Added anonymous read-only `GET /api/v1/contact/locations/` with shared pagination; write methods return `405`.
- Visibility: active `OfficeLocation` records only and `is_public=True` contact channels only. The actual `ContactChannel` model has no `is_active` field, so none was invented.
- Location fields: `name`, `address`, `city`, `country`, `map_embed_url`, `latitude`, `longitude`, `is_primary`, `channels`. Channel fields: `channel_type`, `label`, `value`, `display_order`.
- Public channels are prefetched with `to_attr="public_channels"` and ordered by `display_order`, then `pk`. Locations are ordered primary first, then `name`, then `pk`.
- Added conditional `POST /api/v1/contact/inquiries/` using `CONTACT_INQUIRY_API_ENABLED`. The setting still defaults to `False`; when disabled, the route is not registered and is not reversible.
- When enabled, inquiry creation is anonymous, POST-only, and uses the existing `contact` throttle at `5/hour`.
- Inquiry input is explicitly limited to `full_name`, `email`, `phone`, `subject`, and `message`; whitespace is trimmed and required fields reject blanks. Client status, timestamps, and assignment fields are ignored.
- The server sets `status=NEW`; the response is limited to `id`, `status`, and `created_at`.
- No public inquiry list/detail/read/update/delete endpoint exists. No email delivery is implemented.
- Added `apps.contact.tests_api` covering location visibility, channel visibility/ordering, pagination, field exclusions, read-only methods, query counts, feature flag behavior, inquiry validation, server-controlled fields, throttling, and safe acknowledgements.
- No Contact model fields, migrations, or PostgreSQL data were changed.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, `python manage.py test apps.contact` 26 tests OK, full test suite 188 tests OK.

## Stage 4.2 Homepage Aggregation API implementation status

- Added `apps.api.views.home.HomeView` and registered `GET /api/v1/home/` (`name="home"`) in `apps/api/urls.py`.
- The endpoint is anonymous and read-only; `POST`, `PUT`, `PATCH`, and `DELETE` return `405`.
- Required keys are always emitted: `site_profile`, `hero_slides`, `about_teaser`, `featured_projects`, `core_values`, `latest_news`.
- `open_jobs` is emitted only when `HOME_INCLUDE_OPEN_JOBS=True`.
- Homepage caps: 6 featured projects, 8 core values, 5 latest news articles, 5 open jobs.
- `site_profile` is the lowest-pk `SiteProfile` or `null`; `about_teaser` is the published `ContentPage` whose slug equals `HOME_ABOUT_PAGE_SLUG` or `null`.
- `HomeAboutTeaserSerializer` now includes `href` as `/pages/{slug}`.
- `featured_projects` reuses `ProjectListSerializer`, preserves `is_featured`, orders by `published_at` descending nulls last then `-created_at`, `-pk`, and includes only published projects in active categories.
- `latest_news` reuses `NewsArticleListSerializer`; `open_jobs` reuses `JobOpeningListSerializer`; `hero_slides` reuses `HeroSlideSerializer`; `core_values` reuses `CoreValueSerializer`; `site_profile` reuses `SiteProfileSerializer`.
- The view reuses domain query helpers and ordering constants; featured project images are prefetched so query counts stay stable as project counts grow.
- No models or migrations were changed.
- Added `apps.api.tests` (15 tests) covering required keys, empty state, caps, visibility, ordering, `href`, preserved `is_featured`/`updated_at`, optional jobs, read-only methods, route resolution, and query-count stability.
- Verification at Stage 4.2: `check` OK, `makemigrations --check --dry-run` no changes, `python manage.py test apps.api` 15 tests OK, full test suite 203 tests OK.
- The homepage contract intentionally excludes navigation; navigation remains at `GET /api/v1/navigation/{code}/`.

## Final stabilization and validation

- Restricted `GET /api/health/` to GET and HEAD; POST now returns `405`.
- Added field-style `400` validation for blank or whitespace-only project `category` values.
- Removed unused `validate_ordering` helper; no view imported it.
- Made homepage site profile selection deterministic by ordering on `pk`; no model or migration change.
- Added regression tests for health POST, blank category, and deterministic site profile selection.
- Fresh verification: `check` OK, `makemigrations --check --dry-run` no changes, full suite 206 tests OK.
