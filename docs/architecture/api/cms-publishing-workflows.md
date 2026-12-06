# CMS publishing workflows

Django Admin remains the source of truth. The public API never creates or edits CMS content.

## Visibility summary

| Model or record | Public condition | Hidden behavior |
|---|---|---|
| `SiteProfile` | lowest-pk row exists | `/site-profile/` 404; homepage `site_profile: null` |
| `HeroSlide` | `is_active=True` | omitted |
| `ContentPage` | `status=PUBLISHED` | page endpoint 404; omitted from teaser |
| `ContentSection` | `is_active=True` | omitted |
| `NavigationMenu` | `is_active=True` | navigation endpoint 404 |
| `NavigationItem` | active item, active parent chain, safe href | omitted |
| `CoreValue` | `is_active=True` | omitted |
| `Award` | `is_published=True` | omitted |
| `SisterCompany` | `is_active=True` | 404 or omitted |
| `SisterCompanySection` | `is_active=True` | omitted |
| `ProjectCategory` | `is_active=True` | omitted; projects hidden |
| `Project` | `is_published=True` and active category | 404 or omitted |
| `NewsMedia` video | `media_type=VIDEO`, article `PUBLISHED` | omitted |
| `NewsArticle` | `status=PUBLISHED` | 404 or omitted |
| `JobOpening` | `status=OPEN` | 404 or omitted |
| `OfficeLocation` | `is_active=True` | omitted |
| `ContactChannel` | `is_public=True` | omitted |
| `ContactInquiry` | admin-only | no public GET endpoint |

## Homepage content

Served by `GET /api/v1/home/` (`apps.api.views.home`, implemented in Stage 4.2).

- `about_teaser` uses the published `ContentPage` whose slug equals `HOME_ABOUT_PAGE_SLUG`.
- No published matching page means `about_teaser: null`; do not substitute another page.
- Required homepage keys are always emitted:
  - `site_profile`
  - `hero_slides`
  - `about_teaser`
  - `featured_projects`
  - `core_values`
  - `latest_news`
- Empty required arrays are emitted as `[]`.
- `open_jobs` is emitted only when `HOME_INCLUDE_OPEN_JOBS=True`.
- `open_jobs` never replaces or reduces required homepage content.

## Content pages

Workflow:

1. Editor creates a `ContentPage` as `DRAFT`.
2. Sections are added as inline records.
3. Editor sets `status=PUBLISHED`.
4. `ContentPage.save()` sets `published_at` when missing.
5. Public page detail returns `200`.
6. Returning to `DRAFT` clears `published_at` and hides the page.

`ContentPageAdmin` marks audit fields and publication timestamps read-only and sets audit users in `save_model`.

## Navigation

- `NavigationMenu.code` is unique.
- Navigation depth is limited to three levels.
- Cycles and self-parenting are rejected by model validation.
- `PAGE` items require a page and omit non-published linked pages.
- `INTERNAL` items use normalized internal routes.
- `EXTERNAL` items expose only configured http/https URLs.
- `NONE` items return `href: null` and `page_slug: null`.
- PAGE hrefs use `/pages/{page_slug}`. The matching Next.js `/pages/[slug]` route is proposed but absent in the verified starter; see [frontend route ownership](../../frontend/architecture.md#route-ownership).

Admin workflow:

1. In **Core → Navigation menus**, open the menu to use for the header or create one with code `main`.
2. Add top-level entries in the Navigation items inline. Choose `PAGE` for a published CMS page, `INTERNAL` for an existing frontend route, `EXTERNAL` for an http(s) URL, or `NONE` for a non-clickable group.
3. Set the display order and active state, then save. To add a nested entry, save its parent first, reopen the menu, and choose that item as the child's parent.
4. Confirm the saved items at `GET /api/v1/navigation/main/`. An active menu with no active items correctly returns an empty `items` array; it does not generate default links.

## Sister companies

Verified schema prerequisites exist:

- `banner_image`, `seo_title`, and `seo_description` exist on `SisterCompany`.
- `SisterCompanySection` exists with an explicit FK and `related_name="sections"`.
- `company.0002` added the fields and created the section model.
- `company.0003` finalized the section constraint.
- both migrations are applied.

Public detail exposes only active sections.

## Videos

No dedicated Video model exists in v1.

Video listings are derived from:

- `NewsMedia.media_type=VIDEO`;
- related `NewsArticle.status=PUBLISHED`.

Editors manage videos through `NewsArticleAdmin` and `NewsMediaInline`. Independent video management would require a separate model/migration design.

## Projects

- `Project.status` is independent from `ProjectCategory`.
- Public projects require `is_published=True` and an active category.
- `is_featured` selects homepage projects and is included in project responses.
- `contract_amount` and `currency` are internal and never serialized.
- `published_at` may be NULL.
- Featured projects and project lists order with `F("published_at").desc(nulls_last=True), "-created_at", "-pk"`.
- NULL publication dates sort last; no model change is needed for this query behavior.

Admin workflow:

1. In **Projects → Projects**, assign an active category and add the project details and images in the inline.
2. Set **Published** to expose the project in the public project list/detail API. Its category must also be active.
3. Separately set **Featured on homepage** to include the published project in `featured_projects` from `GET /api/v1/home/`.
4. Save, then verify both `/api/v1/projects/{slug}/` and `/api/v1/home/`. A published but non-featured project belongs on the projects page, not the homepage section.

## News and careers

- News public visibility is `PUBLISHED`; `ARCHIVED` is hidden.
- `NewsArticle.clean()` requires `published_at` for `PUBLISHED` or `ARCHIVED`, but does not auto-populate it.
- Careers public visibility is `OPEN`.
- `closing_date` does not auto-close jobs; editors must set `CLOSED`.

## Contact

- Offices must be active; channels must be public.
- Inquiries are created only through the optional POST endpoint.
- No public read endpoint exists for inquiries.
- There is no standard Django `EMAIL_BACKEND`; do not promise email delivery.
