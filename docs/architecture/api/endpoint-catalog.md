# Endpoint catalogue

Base URL: `/api/v1/`

All public endpoints return JSON. Public content endpoints allow anonymous `GET`; `HEAD` and `OPTIONS` follow DRF defaults. The health probe allows `GET` and `HEAD` only. The only public write endpoint is optional `POST /api/v1/contact/inquiries/`.

## Endpoint ownership

| Method | Path | Owner | Purpose | Pagination |
|---|---|---|---|---|
| GET, HEAD | `/api/health/` | `apps.core.urls` | Existing health probe | No |
| GET | `/api/v1/home/` | `apps.api.views.home` | Grouped homepage payload | No |
| GET | `/api/v1/site-profile/` | `apps.core.api` | Singleton site profile | No |
| GET | `/api/v1/navigation/{code}/` | `apps.core.api` | Nested navigation tree | No |
| GET | `/api/v1/pages/{slug}/` | `apps.pages.api` | Published content page | No |
| GET | `/api/v1/core-values/` | `apps.company.api` | Active core values | Yes |
| GET | `/api/v1/awards/` | `apps.company.api` | Published awards | Yes |
| GET | `/api/v1/sister-companies/` | `apps.company.api` | Active sister companies | Yes |
| GET | `/api/v1/sister-companies/{slug}/` | `apps.company.api` | Sister company detail | No |
| GET | `/api/v1/project-categories/` | `apps.projects.api` | Active project categories | Yes |
| GET | `/api/v1/projects/` | `apps.projects.api` | Published projects | Yes |
| GET | `/api/v1/projects/{slug}/` | `apps.projects.api` | Published project detail | No |
| GET | `/api/v1/videos/` | `apps.news.api` | Published news videos | Yes |
| GET | `/api/v1/news/` | `apps.news.api` | Published news/events | Yes |
| GET | `/api/v1/news/{slug}/` | `apps.news.api` | Published news/event detail | No |
| GET | `/api/v1/careers/` | `apps.careers.api` | Open jobs | Yes |
| GET | `/api/v1/careers/{slug}/` | `apps.careers.api` | Open job detail | No |
| GET | `/api/v1/contact/locations/` | `apps.contact.api` | Offices and public channels | Yes |
| POST | `/api/v1/contact/inquiries/` | `apps.contact.api` | Optional inquiry submission | No |

Health is reached through `/api/` include -> `apps.core.urls` -> `health/`. Do not create `/api/health/health/`.

## Public visibility

| Endpoint group | Visibility |
|---|---|
| `site-profile` | Lowest-pk `SiteProfile`; `404` if absent |
| `navigation` | Active menu, active items, active parent chain, published linked pages |
| `pages` | `status=PUBLISHED` |
| `core-values` | `is_active=True` |
| `awards` | `is_published=True` |
| `sister-companies` | `is_active=True`; active sections in detail |
| `project-categories` | `is_active=True` |
| `projects` | `is_published=True` and active category |
| `videos` | `NewsMedia.media_type=VIDEO` and article `status=PUBLISHED` |
| `news` | `status=PUBLISHED` |
| `careers` | `status=OPEN` |
| `contact/locations` | Active offices and public channels only |
| `contact/inquiries` POST | Disabled by default; no public reads |

Hidden records return `404` rather than `403`.

## Homepage

`/api/v1/home/` always emits required keys. Optional `open_jobs` is omitted unless `HOME_INCLUDE_OPEN_JOBS=True`.

| Key | Required | Source | Maximum |
|---|---:|---|---:|
| `site_profile` | Yes, may be `null` | Lowest-pk `SiteProfile` | 1 |
| `hero_slides` | Yes | Active `HeroSlide` | all active, ordered |
| `about_teaser` | Yes, may be `null` | Published `ContentPage` with `HOME_ABOUT_PAGE_SLUG` | 1 |
| `featured_projects` | Yes | Published, featured projects | 6 |
| `core_values` | Yes | Active `CoreValue` | 8 |
| `latest_news` | Yes | Published `NewsArticle` | 5 |
| `open_jobs` | No | `OPEN` `JobOpening` | 5 |

Featured projects are ordered with:

```python
F("published_at").desc(nulls_last=True), "-created_at", "-pk"
```

Example:

```json
{
  "site_profile": null,
  "hero_slides": [],
  "about_teaser": {
    "title": "About Us",
    "slug": "about-us",
    "introduction": "...",
    "banner_image": null,
    "href": "/pages/about-us"
  },
  "featured_projects": [],
  "core_values": [],
  "latest_news": []
}
```

## Videos

`GET /api/v1/videos/` derives rows from `NewsMedia` where `media_type=VIDEO`, joined to a published `NewsArticle`.

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [
    {
      "external_url": "https://example.com/video",
      "caption": "Project overview",
      "display_order": 0,
      "article_title": "Latest project update",
      "article_slug": "latest-project-update",
      "published_at": "2026-11-30T08:20:00Z"
    }
  ]
}
```

No `Video` model is introduced in v1.

## News and video implementation status

Implemented in Stage 3.5:

| Method | Path | Pagination | Owner |
|---|---|---|---|
| GET | `/api/v1/news/` | Yes | `apps.news.api` |
| GET | `/api/v1/news/{slug}/` | No | `apps.news.api` |
| GET | `/api/v1/videos/` | Yes | `apps.news.api` |

All three endpoints are anonymous and read-only; `POST`, `PUT`, `PATCH`, and `DELETE` return `405`. Unpublished or archived articles return `404` on detail and are omitted from all lists.

News list fields: `title`, `slug`, `content_type`, `summary`, `published_at`. News detail adds `body` and `media`. Media fields: `media_type`, `file`, `external_url`, `caption`, `display_order`; `file` is an absolute URL when request context is available and `null` otherwise or for video rows. Video fields: `external_url`, `caption`, `display_order`, `article_title`, `article_slug`, `published_at`.

Implemented news filters: `content_type`, `published_from`, `published_to`, `year`, `ordering=-published_at|published_at|title`. Implemented video filters: `article`, `published_from`, `published_to`, `ordering=-published_at|published_at|display_order|-display_order|article_title`. Invalid known parameters return field-style `400`; unknown parameters are ignored.

Default news ordering is `published_at` descending with nulls last, then `-created_at`, `-pk`. Default video ordering is article `published_at` descending with nulls last, then `display_order`, `pk`.

The homepage `latest_news` section reuses `NewsArticleListSerializer` with a maximum of five published articles. The `/api/v1/home/` endpoint was implemented in Stage 4.2.

## Careers implementation status

Implemented in Stage 3.6:

| Method | Path | Pagination | Owner |
|---|---|---|---|
| GET | `/api/v1/careers/` | Yes | `apps.careers.api` |
| GET | `/api/v1/careers/{slug}/` | No | `apps.careers.api` |

Both endpoints are anonymous and read-only; `POST`, `PUT`, `PATCH`, and `DELETE` return `405`. Only `status=OPEN` jobs are public. `DRAFT` and `CLOSED` jobs are omitted from the list and return `404` on detail; the public API does not accept a `status` filter, so unknown `status` parameters are ignored.

Careers list fields: `title`, `slug`, `department`, `employment_type`, `location`, `closing_date`, `published_at`. Careers detail adds `description` and `requirements`. Audit, status, and publish-control fields are excluded.

Implemented careers filters: `department` (case-insensitive exact), `employment_type` (choice), `location` (case-insensitive contains), `closing_before` (`closing_date < value`), `closing_after` (`closing_date > value`), and `ordering=-published_at|published_at|closing_date|-closing_date|title`. Invalid known parameters return field-style `400`; unknown parameters are ignored.

Default and `-published_at` ordering use `published_at` descending with nulls last, then `-created_at`, `-pk`. `published_at` uses nulls-last ascending ordering. Jobs do not auto-expire by `closing_date`; editors must set `status=CLOSED`.

The optional homepage `open_jobs` section reuses `JobOpeningListSerializer` with a maximum of five open jobs when `HOME_INCLUDE_OPEN_JOBS=True`. The `/api/v1/home/` endpoint was implemented in Stage 4.2.

## Contact implementation status

Implemented in Stage 3.7:

| Method | Path | Pagination | Owner |
|---|---|---|---|
| GET | `/api/v1/contact/locations/` | Yes | `apps.contact.api` |
| POST | `/api/v1/contact/inquiries/` | No | `apps.contact.api` |

### Contact locations

`GET /api/v1/contact/locations/` is anonymous and read-only; `POST`, `PUT`, `PATCH`, and `DELETE` return `405`.

Visibility: active office locations only, with `is_public=True` contact channels only. Inactive locations are omitted. The actual `ContactChannel` model has no `is_active` field; `is_public` is the public visibility control.

Location fields: `name`, `address`, `city`, `country`, `map_embed_url`, `latitude`, `longitude`, `is_primary`, `channels`. Channel fields: `channel_type`, `label`, `value`, `display_order`. Administrative fields such as `id`, `is_active`, `is_public`, and `office` are excluded.

Locations are ordered primary first, then by `name`, then `pk`. Nested channels are ordered by `display_order`, then `pk`. Public channels are prefetched so query counts do not grow with the number of locations or channels.

### Contact inquiry creation

See the detailed [contact inquiry submission](#contact-inquiry-submission) contract below. The endpoint is disabled by default, uses the shared contact throttle, and has no public read, list, detail, update, or delete endpoint.

## Navigation response

```json
{
  "code": "main",
  "name": "Main navigation",
  "items": [
    {
      "title": "About Us",
      "link_type": "PAGE",
      "page_slug": "about-us",
      "href": "/pages/about-us",
      "open_new_tab": false,
      "display_order": 0,
      "children": []
    },
    {
      "title": "News",
      "link_type": "INTERNAL",
      "href": "/news",
      "open_new_tab": false,
      "display_order": 1,
      "children": []
    }
  ]
}
```

Rules:

- `PAGE`: `/pages/{page_slug}`; linked page must be `PUBLISHED`.
- `INTERNAL`: normalized configured internal route.
- `EXTERNAL`: configured external URL.
- `NONE`: `null`.

**Verified API behavior:** `PAGE` hrefs and homepage `about_teaser.href` use `/pages/{slug}`; Django detail routes retain `/api/v1/pages/{slug}/`. **Proposed frontend ownership:** `/pages/[slug]` resolves those links and `/companies/[slug]` consumes the sister company detail endpoint. Neither frontend route is implemented in the starter. See [frontend architecture](../../frontend/architecture.md#route-ownership).

## Contact inquiry submission

Disabled by default. `CONTACT_INQUIRY_API_ENABLED` defaults to `False`. When disabled, the route is not registered and all requests receive `404`.

When enabled, the endpoint allows anonymous `POST` only. `GET`, `PUT`, `PATCH`, and `DELETE` return `405`, and no inquiry list or detail route exists. The contact-specific throttle applies at `5/hour`; throttled requests return `429`.

Request:

```json
{
  "full_name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+123456789",
  "subject": "Project enquiry",
  "message": "Please contact me about a project."
}
```

Validation:

- `full_name` is required, trimmed, and limited to 150 characters;
- `email` is required, trimmed, and must be a valid email address up to 254 characters;
- `phone` is optional, trimmed, and limited to 30 characters;
- `subject` is required, trimmed, non-blank, and limited to 200 characters;
- `message` is required, trimmed, and non-blank.

Client-supplied `status`, `created_at`, `updated_at`, `assigned_to`, and other internal fields are ignored. The server sets `status=NEW` and manages timestamps. No email delivery is performed; valid submissions are stored in the database only.

Response `201`:

```json
{
  "id": 42,
  "status": "NEW",
  "created_at": "2026-11-30T08:20:00Z"
}
```

The acknowledgement intentionally excludes the submitted name, email, phone, subject, message, assignment, and full inquiry record. No public GET/list/detail endpoint exists for inquiries.

## Excluded data

Public responses never include:

- `contract_amount`;
- `currency`;
- `created_by`;
- `updated_by`;
- `is_published`, `is_active`, `is_public`;
- private inquiry data;
- draft, archived, closed, or inactive records.

## Final stabilization status

- `GET /api/health/` accepts GET and HEAD only; POST returns `405`.
- `GET /api/v1/projects/?category=` and whitespace-only category values return a field-style `400`.
- Homepage `site_profile` is selected by lowest `pk` for deterministic output.
- No endpoint paths were added, removed, or renamed during stabilization.
