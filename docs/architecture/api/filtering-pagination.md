# Filtering, ordering, and pagination

`django-filter` is not installed. Use manual allowlisted query parameter parsing with DRF validation.

Invalid known parameters return `400` with field-style error bodies. Unknown parameters may be ignored so analytics or tracking parameters do not break public pages.

## Pagination

Use shared `PageNumberPagination` from `apps.api.pagination`.

| Setting | Value |
|---|---|
| `page_size` | 12 |
| `page_size_query_param` | `page_size` |
| `max_page_size` | 50 |
| Response keys | `count`, `next`, `previous`, `results` |

Paginated endpoints:

- `/api/v1/core-values/`
- `/api/v1/awards/`
- `/api/v1/sister-companies/`
- `/api/v1/project-categories/`
- `/api/v1/projects/`
- `/api/v1/videos/`
- `/api/v1/news/`
- `/api/v1/careers/`
- `/api/v1/contact/locations/`

Not paginated:

- `/api/v1/home/`
- `/api/v1/site-profile/`
- `/api/v1/navigation/{code}/`
- detail endpoints
- nested arrays such as sections, images, media, and channels

## Homepage caps

Homepage nested arrays are capped instead of paginated:

| Section | Maximum |
|---|---:|
| `featured_projects` | 6 |
| `latest_news` | 5 |
| `core_values` | 8 |
| `open_jobs` | 5 |

## Common formats

- Dates: `YYYY-MM-DD`.
- Datetimes: UTC ISO 8601.
- `published_from`: inclusive start of UTC day.
- `published_to`: exclusive start of next UTC day.
- Booleans: `true`, `false`, `1`, `0`.

## Projects

Base queryset:

- `is_published=True`;
- `category.is_active=True`.

`Project.published_at` is nullable. Do not change the model for ordering.

Default ordering, homepage featured ordering, and `ordering=-published_at` use:

```python
from django.db.models import F

project_ordering = (
    F("published_at").desc(nulls_last=True),
    "-created_at",
    "-pk",
)
```

For `ordering=published_at`:

```python
(
    F("published_at").asc(nulls_last=True),
    "created_at",
    "pk",
)
```

NULL publication dates sort last.

| Parameter | Behavior |
|---|---|
| `category` | active category slug; blank returns `400` |
| `status` | `PLANNED`, `ONGOING`, `COMPLETED`, `SUSPENDED` |
| `featured` | filter `is_featured`; the field is also exposed in project responses |
| `published_from` | inclusive lower bound |
| `published_to` | exclusive upper bound |
| `ordering` | `-published_at`, `published_at`, `title`, `category` |

## Videos

Base queryset:

- `NewsMedia.media_type=VIDEO`;
- `NewsArticle.status=PUBLISHED`.

| Parameter | Behavior |
|---|---|
| `article` | related article slug |
| `published_from` | inclusive article `published_at` lower bound |
| `published_to` | exclusive article `published_at` upper bound |
| `ordering` | `-published_at`, `published_at`, `display_order`, `-display_order`, `article_title` |

Default ordering: `-published_at`, `display_order`, `pk`.

## News

Base queryset: `status=PUBLISHED`.

| Parameter | Behavior |
|---|---|
| `content_type` | `NEWS` or `EVENT` |
| `published_from` | inclusive lower bound |
| `published_to` | exclusive upper bound |
| `year` | calendar year |
| `ordering` | `-published_at`, `published_at`, `title` |

Default ordering: `-published_at`, `-created_at`.

`ARCHIVED` and `DRAFT` are hidden and cannot be requested with `status`.

## Careers

Base queryset: `status=OPEN`.

| Parameter | Behavior |
|---|---|
| `department` | case-insensitive exact match |
| `employment_type` | employment type choice |
| `location` | case-insensitive contains |
| `closing_before` | `closing_date < value` |
| `closing_after` | `closing_date > value` |
| `ordering` | `-published_at`, `published_at`, `closing_date`, `-closing_date`, `title` |

Default ordering: `-published_at`, `-created_at`, `-pk`; null published dates sort last. `published_at` ascending uses nulls-last ordering, then `created_at`, `pk`. `closing_date` and `-closing_date` use nulls-last ordering.

`DRAFT` and `CLOSED` jobs are hidden and cannot be requested with `status`; the public API accepts no status filter, so unknown `status` parameters are ignored. Invalid known careers filters return field-style `400`.

Jobs do not auto-expire by `closing_date`; editors must set `CLOSED`.

## Awards

Base queryset: `is_published=True`.

| Parameter | Behavior |
|---|---|
| `year` | calendar year of `award_date` |

Default ordering: `display_order`, `pk`.

## Other lists

| Endpoint | Filters | Default ordering |
|---|---|---|
| `/core-values/` | None | `display_order`, `pk` |
| `/sister-companies/` | None | `display_order`, `pk` |
| `/project-categories/` | None | `display_order`, `name` |
| `/contact/locations/` | None | primary office first, then `name` |

## Validation example

Invalid:

```text
GET /api/v1/projects/?status=UNKNOWN
```

Response:

```json
{
  "status": ["Must be one of PLANNED, ONGOING, COMPLETED, SUSPENDED."]
}
```

Do not pass arbitrary `ordering` values to the ORM.

Blank project category values are validated as known-parameter errors:

```text
GET /api/v1/projects/?category=
```

Response:

```json
{
  "category": ["This field may not be blank."]
}
```
