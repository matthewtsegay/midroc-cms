# Implementation notes (updated)

## Runtime
- Repo declares Pipfile Python `3.13.2` (see `backend/Pipfile`). Original prompt mentioned 3.12 — **not changed automatically**. Recommend standardizing runtime to the approved deployment Python (document the choice) and keeping Pipfile/lock aligned.

## Recent changes (post-audit high-priority)
- Added `Project` DB `CheckConstraint`s via migration `projects.0002_*` (progress 0–100 when set, non-negative amount, end>=start). `Project.save()` calls `full_clean()`.
- `ContentPage`: `clean()` requires `published_at` when PUBLISHED; `save()` sets `published_at` on publish if missing and clears it when set to DRAFT. Admin sets `created_by/updated_by` in `save_model` and marks audit/publish timestamps read-only.
- `NavigationItem`: ancestor cycle detection added in `clean()`; `save()` calls `full_clean()`. Expanded navigation tests (cycle, depth).
- `NavigationItem.url`: changed from `URLField` to `CharField(max_length=500, blank=True, default="")`; model/admin/API now share conditional validation and safe normalization for INTERNAL and EXTERNAL links.
- `NewsArticle`/`NewsMedia`/`HeroSlide` call `full_clean()` in `save()` (belt-and-suspenders with admin/forms).
- `NewsArticleAdmin`/`ProjectAdmin`/`ContentPageAdmin` set audit users; `JobOpeningAdmin` exposes `published_at`, sets `created_by` on create.
- Added/expanded tests (news, contact, company SisterCompanySection). Latest full Django test suite after Stage 3.7: **188 tests, OK**.

## Migrations
- `apps/projects/migrations/0002_project_proj_progress_gte_0_and_more.py` previously added `Project` check constraints (applied).
- `apps/core/migrations/0002_alter_navigationitem_url.py` changed `NavigationItem.url` to `CharField` and is applied.
- Sister company detail sections: `apps/company/migrations/0002_sistercompany_banner_image_and_more.py` adds `banner_image`, `seo_title`, `seo_description`, creates `SisterCompanySection`, index and initial validation constraint; `apps/company/migrations/0003_remove_sistercompanysection_sister_company_section_not_empty_and_more.py` finalizes the DB check expression. Both applied locally.
- `makemigrations --check --dry-run` reports no changes.

## Remaining notes
- Bulk ORM updates bypass model validation; DB constraints catch many cases but not all business rules. API/serializers should enforce rules explicitly.
- Canonical database docs now live in `docs/architecture/database/` and reflect current behavior (validation strategy, ContentPage lifecycle, constraints).

## Stage 3.1 API foundation (Core)
- Added shared `apps/api` infrastructure: pagination, generic filters, permission constants, throttling, and central URL aggregation.
- Added explicit `REST_FRAMEWORK` settings and feature flags (`CONTACT_INQUIRY_API_ENABLED`, `HOME_INCLUDE_OPEN_JOBS`, `HOME_ABOUT_PAGE_SLUG`).
- Added `apps.core.api` with `GET /api/v1/site-profile/` and `GET /api/v1/navigation/{code}/`.
- Preserved `GET /api/health/` through `apps.core.urls`; no duplicate health route was added.
- Added Core API tests for serialization, visibility, nested navigation ordering, href normalization, and URL resolution.
- No models or migrations were changed.
- Full test suite at the end of Stage 3.1: 41 tests, OK.
- The original `NavigationItem.url` `URLField` caveat was corrected after Stage 3.1; model/admin/API validation is now consistent and relative INTERNAL paths are accepted when safe.

## Stage 3.2 Pages API
- Added `apps.pages.api` with `ContentSectionSerializer`, `ContentPageDetailSerializer`, `HomeAboutTeaserSerializer`, `ContentPageDetailView`, and domain URLs.
- Added `GET /api/v1/pages/{slug}/` with published-only queryset, anonymous read-only access, prefetched active sections, and ordering by `display_order`, then `pk`.
- Added `apps.pages.tests_api` covering retrieval, draft/missing 404 responses, section filtering/ordering, field exclusions, read-only methods, query-count stability, URL reversal, and teaser serialization.
- No model fields, migrations, or PostgreSQL data changed for the Pages API.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, full test suite 59 tests OK.

## Stage 3.3 Company API
- Verified schema prerequisites: `CoreValue`, `Award`, `SisterCompany`, and `SisterCompanySection` exist with all required public fields; `company.0001`–`0003` are applied.
- Added `apps.company.api` with `CoreValueSerializer`, `AwardSerializer`, `SisterCompanyListSerializer`, `SisterCompanySectionSerializer`, and `SisterCompanyDetailSerializer`.
- Added anonymous read-only views for `GET /api/v1/core-values/`, `GET /api/v1/awards/`, `GET /api/v1/sister-companies/`, and `GET /api/v1/sister-companies/{slug}/`.
- Awards support optional `year` filtering with a field-style `400` for invalid values; null `award_date` rows do not match a year filter.
- Visibility rules: `is_active=True` core values and sister companies, `is_published=True` awards, and `is_active=True` sister company sections.
- List views use field-limited querysets and do not retrieve nested sections; sister company detail uses filtered `Prefetch` with `to_attr`, ordered by `display_order`, then `pk`.
- Added `apps.company.tests_api` covering visibility, ordering, pagination, filtering, public fields, read-only methods, 404 behavior, and query-count stability.
- No Company model fields, migrations, or PostgreSQL data changed in Stage 3.3.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, full test suite 87 tests OK.
- No unresolved Company API prerequisite.

## Stage 3.4 Projects API
- Verified `projects.0001_initial` and `projects.0002_project_proj_progress_gte_0_and_more` are applied; no schema changes were needed.
- Added `apps/projects/api/` with serializers, views, and domain URLs registered through `apps/api/urls.py` under the `projects_api` namespace.
- Implemented `ProjectCategorySerializer`, `ProjectCategorySummarySerializer`, `ProjectImageSerializer`, `ProjectListSerializer`, and `ProjectDetailSerializer`.
- Implemented anonymous read-only `GET /api/v1/project-categories/`, `GET /api/v1/projects/`, and `GET /api/v1/projects/{slug}/`.
- Project lists expose only approved public fields, including `is_featured` and `cover_image`; contract, audit, and publish-control fields remain excluded.
- Visibility rules: `is_published=True` projects only and `is_active=True` categories only.
- Project filtering supports `category`, `status`, `featured`, `published_from`, `published_to`, and `ordering`; invalid known parameters return field-style `400` responses, and unknown parameters are ignored.
- Default and `-published_at` ordering use `F("published_at").desc(nulls_last=True)`, then `-created_at`, then `-pk`; `published_at` uses nulls-last ascending ordering.
- Cover image selection prefers a prefetched `is_cover=True` image, then the first image ordered by `display_order`, then `pk`.
- List and detail querysets are field-limited and prefetch images with `to_attr="public_images"` to keep query counts stable.
- Added `apps/projects/tests_api.py` covering visibility, ordering, date boundaries, filtering, invalid parameters, unknown parameters, pagination, public fields, gallery ordering, 404 behavior, read-only methods, query counts, and URL reversal.
- Shared filter helpers were hardened to handle tuple-style choices and malformed dates as field-style `400` responses.
- No Project model fields, migrations, or PostgreSQL data were changed; smoke data was created inside a rolled-back transaction.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, full test suite 117 tests OK; frontend `npm run lint` passed.

## Stage 3.5 News and Media API
- Verified `NewsArticle` and `NewsMedia` fields, choices, nullability, relationships, and ordering from `apps/news/models.py`; `news.0001_initial` is applied and no schema changes were needed.
- Added `apps/news/api/` with serializers, views, and domain URLs registered through `apps/api/urls.py` under the `news_api` namespace.
- Implemented anonymous read-only `GET /api/v1/news/`, `GET /api/v1/news/{slug}/`, and `GET /api/v1/videos/`.
- News list and detail visibility is `status=PUBLISHED`; draft and archived articles are omitted and return `404` on detail.
- Videos derive from `NewsMedia.media_type=VIDEO` joined to a published `NewsArticle`; no separate Video model was introduced.
- News filters: `content_type`, `published_from`, `published_to`, `year`, and allowlisted `ordering`. Video filters: `article`, `published_from`, `published_to`, and allowlisted `ordering`.
- Default news ordering uses `F("published_at").desc(nulls_last=True), "-created_at", "-pk"`; default video ordering uses article `published_at` descending with nulls last, then `display_order`, `pk`.
- News detail prefetches media ordered by `display_order`, then `pk`; video listing uses `select_related("article")` and field-limited querysets.
- Media file URLs use configured storage through `NewsMedia.file.url`; absolute URLs are emitted only with DRF request context, and video rows return `file: null`.
- Added `apps/news/tests_api.py` covering visibility, fields, filters, pagination, media ordering, video derivation, 404 behavior, read-only methods, query-count stability, URL reversal, and the reusable homepage news serializer contract.
- No News model fields, migrations, or PostgreSQL data were changed.
- Stage 3.5 only preserved the reusable `NewsArticleListSerializer` contract; `/api/v1/home/` was implemented later in Stage 4.2.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, full test suite 143 tests OK.

## Stage 3.6 Careers API
- Verified `JobOpening` fields, choices, nullability, and ordering from `apps/careers/models.py`; `careers.0001_initial` is applied and no schema changes were needed.
- Added `apps/careers/api/` with serializers, views, and domain URLs registered through `apps/api/urls.py` under the `careers_api` namespace.
- Implemented anonymous read-only `GET /api/v1/careers/` and `GET /api/v1/careers/{slug}/`.
- Visibility is `status=OPEN`; `DRAFT` and `CLOSED` jobs are omitted from the list and return `404` on detail. The public API does not accept a `status` filter.
- Careers list fields: `title`, `slug`, `department`, `employment_type`, `location`, `closing_date`, `published_at`; detail adds `description` and `requirements`.
- Careers filters: `department` (case-insensitive exact), `employment_type` (choice), `location` (case-insensitive contains), `closing_before`, and `closing_after`; invalid known parameters return field-style `400` and unknown parameters are ignored.
- Default and `-published_at` ordering use `F("published_at").desc(nulls_last=True), "-created_at", "-pk"`; `published_at` uses nulls-last ascending ordering. `closing_date` and `-closing_date` use nulls-last ordering; `title` falls back to `pk`.
- Jobs do not auto-expire by `closing_date`; `status=OPEN` alone controls public visibility.
- Added `apps/careers/tests_api.py` covering visibility, fields, filters, invalid parameters, unknown parameters, ordering, pagination, deadline behavior, 404 behavior, read-only methods, query-count stability, and URL reversal.
- No Careers model fields, migrations, or PostgreSQL data were changed.
- `JobOpeningListSerializer` preserves the reusable field contract for the optional homepage `open_jobs` section, implemented later in Stage 4.2 behind `HOME_INCLUDE_OPEN_JOBS`.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, `python manage.py test apps.careers` 21 tests OK, full test suite 164 tests OK.

## Stage 3.7 Contact API
- Verified `OfficeLocation`, `ContactChannel`, and `ContactInquiry` fields, nullability, choices, ordering, and constraints from `apps/contact/models.py`; `contact.0001_initial` is applied and no schema changes were needed.
- Added `apps/contact/api/` with serializers, views, and domain URLs registered through `apps/api/urls.py` under the `contact_api` namespace.
- Implemented anonymous read-only `GET /api/v1/contact/locations/` with active-office and public-channel visibility, shared pagination, primary-first ordering, and prefetched nested channels.
- Location fields: `name`, `address`, `city`, `country`, `map_embed_url`, `latitude`, `longitude`, `is_primary`, `channels`. Channel fields: `channel_type`, `label`, `value`, `display_order`.
- The actual `ContactChannel` model has no `is_active` field; `is_public` is the visibility control. No field was invented.
- Implemented conditional `POST /api/v1/contact/inquiries/` gated by `CONTACT_INQUIRY_API_ENABLED`, which remains `False` by default. When disabled the route is absent and not reversible.
- Inquiry creation is anonymous, POST-only, and uses the existing `contact` throttle at `5/hour`.
- Inquiry input is limited to `full_name`, `email`, `phone`, `subject`, and `message`; values are trimmed, required fields reject blanks, and model maximum lengths are validated.
- Client-supplied status, timestamps, and assignment fields are ignored. The server sets `status=NEW`, and the response exposes only `id`, `status`, and `created_at`.
- No public inquiry read/list/detail/update/delete route exists. No email delivery is implemented.
- Added `apps/contact/tests_api.py` covering location and channel visibility, channel ordering, pagination, field exclusions, read-only methods, feature flag behavior, validation, throttling, server-controlled fields, safe acknowledgements, and query-count stability.
- No Contact model fields, migrations, or PostgreSQL data were changed.
- Verification: `check` OK, `makemigrations --check --dry-run` no changes, `python manage.py test apps.contact` 26 tests OK, full test suite 188 tests OK.

## Stage 4.2 homepage aggregation

- Implemented `GET /api/v1/home/` in `apps/api/views/home.py`; no new models, fields, or migrations were introduced.
- The endpoint reuses domain serializers and queryset helpers and caps nested arrays at 6 featured projects, 8 core values, 5 news articles, and 5 open jobs.
- `site_profile` is selected deterministically by lowest `pk`; this is an API query decision, not a schema change.
- `about_teaser.href` is `/pages/{slug}` and source content is the published `ContentPage` matching `HOME_ABOUT_PAGE_SLUG`.
- Verification: full test suite 203 tests OK at Stage 4.2.

## Final stabilization

- Health accepts GET and HEAD only; POST returns `405`.
- Blank project category values return field-style `400`.
- Unused `validate_ordering` helper removed; no behavioral contract depended on it.
- Fresh verification: `check` OK, `makemigrations --check --dry-run` no changes, full suite 206 tests OK.
- Duplicate `backend/docs/database/` consolidated into `docs/architecture/database/`.
