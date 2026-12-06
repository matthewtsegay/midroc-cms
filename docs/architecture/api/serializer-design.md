# Serializer design

Use explicit DRF `ModelSerializer` field lists or explicit `Serializer` classes. Never use `fields = "__all__"`.

Serializers are owned by the domain application whose model they expose. Homepage serializers are reused from domain API modules; do not duplicate domain serializers solely for `/api/v1/home/`.

## Shared rules

- Public querysets apply visibility filters before serialization.
- Nested children are read-only.
- Decimal fields serialize as strings.
- Image/file fields serialize as absolute URLs when request context is available, otherwise `null`.
- Choice fields expose uppercase values.
- Public timestamps use UTC ISO 8601.

Exclude from all public responses:

- `contract_amount`;
- `currency`;
- `created_by`;
- `updated_by`;
- `is_published`;
- `is_active`;
- `is_public`;
- private `ContactInquiry` data on GET endpoints.

`Project.status` is public portfolio state and may be exposed. `published_at` is public where listed below. `Project.is_featured` is the approved exception to the boolean exclusion rule and is exposed in project responses.

## Core serializers

Owner: `apps.core.api.serializers`.

`SiteProfileSerializer`:

- `company_name`
- `tagline`
- `short_description`
- `logo`
- `favicon`
- `copyright_text`
- `updated_at`

`HeroSlideSerializer`:

- `id`
- `heading`
- `subheading`
- `image`
- `image_alt`
- `button_label`
- `button_url`

Visibility: `is_active=True`.

`NavigationMenuTreeSerializer`:

- `code`
- `name`
- `items`

`NavigationItemTreeSerializer`:

- `title`
- `link_type`
- `page_slug?`
- `href`
- `open_new_tab`
- `display_order`
- `children`

Do not emit raw page IDs or raw internal URLs.

### Navigation href resolution

| Link type | Rule |
|---|---|
| `PAGE` | Resolve linked published `ContentPage.slug` to `/pages/{page_slug}`; emit `page_slug`; omit non-published linked pages |
| `INTERNAL` | Return the normalized configured internal route |
| `EXTERNAL` | Return the configured external URL |
| `NONE` | Return `null` |

INTERNAL normalization algorithm:

1. Trim the configured value.
2. Reject protocol-relative URLs beginning with `//`.
3. Reject schemes.
4. Reject backslashes.
5. Reject control characters.
6. Reject `javascript:` and `data:`.
7. Split the value into path, query parameters, and fragment.
8. Normalize only the path:
   - prepend `/` if missing;
   - strip trailing `/` except for root `/`;
   - keep the normalized path internal.
9. Preserve query parameters and fragment exactly, then reassemble as `path + query + fragment`.
10. Omit invalid navigation items rather than emitting an invalid href.

EXTERNAL values are trimmed and returned unchanged after http/https validation. NONE emits `href: null` and `page_slug: null`.

## Pages serializers

Owner: `apps.pages.api.serializers`.

`ContentPageDetailSerializer`:

- `title`
- `slug`
- `introduction`
- `banner_image`
- `seo_title`
- `seo_description`
- `published_at`
- `sections`

`ContentSectionSerializer`:

- `heading`
- `body`
- `image`
- `image_alt`
- `layout_type`
- `display_order`

`HomeAboutTeaserSerializer`:

- `title`
- `slug`
- `introduction`
- `banner_image`
- `href`

`href` is `/pages/{slug}`. If no published page matches `HOME_ABOUT_PAGE_SLUG`, homepage emits `about_teaser: null`.

## Company serializers

Owner: `apps.company.api.serializers`.

`CoreValueSerializer`:

- `title`
- `slug`
- `description`
- `icon`
- `display_order`

`AwardSerializer`:

- `title`
- `issuing_organization`
- `description`
- `award_date`
- `image`
- `display_order`

`SisterCompanyListSerializer`:

- `name`
- `slug`
- `description`
- `logo`
- `website_url`
- `display_order`

`SisterCompanyDetailSerializer` adds:

- `banner_image`
- `seo_title`
- `seo_description`
- `sections`

`SisterCompanySectionSerializer`:

- `heading`
- `body`
- `image`
- `image_alt`
- `layout_type`
- `display_order`

Verified prerequisites:

- `banner_image`, `seo_title`, and `seo_description` exist on `SisterCompany`.
- `SisterCompanySection` exists with an explicit FK and `related_name="sections"`.
- `company.0002` and `company.0003` are applied.

## Project serializers

Owner: `apps.projects.api.serializers`.

`ProjectCategorySerializer`:

- `name`
- `slug`
- `description`
- `display_order`

`ProjectCategorySummarySerializer`:

- `name`
- `slug`

`ProjectListSerializer`:

- `title`
- `slug`
- `summary`
- `category`
- `status`
- `location`
- `client`
- `start_date`
- `end_date`
- `progress_percent`
- `is_featured`
- `published_at`
- `cover_image`

`ProjectDetailSerializer` adds:

- `description`
- `images`

`ProjectImageSerializer`:

- `image`
- `alt_text`
- `caption`
- `is_cover`
- `display_order`

Excluded:

- `contract_amount`
- `currency`
- `is_published`
- `created_by`
- `updated_by`
- `created_at`
- `updated_at`

Default and homepage featured ordering uses:

```python
F("published_at").desc(nulls_last=True), "-created_at", "-pk"
```

## News serializers

Owner: `apps.news.api.serializers`.

`NewsArticleListSerializer`:

- `title`
- `slug`
- `content_type`
- `summary`
- `published_at`

`NewsArticleDetailSerializer` adds:

- `body`
- `media`

`NewsMediaSerializer`:

- `media_type`
- `file`
- `external_url`
- `caption`
- `display_order`

`VideoSerializer`:

| Field | Source |
|---|---|
| `external_url` | `NewsMedia.external_url` |
| `caption` | `NewsMedia.caption` |
| `display_order` | `NewsMedia.display_order` |
| `article_title` | `NewsArticle.title` |
| `article_slug` | `NewsArticle.slug` |
| `published_at` | `NewsArticle.published_at` |

Video filter: `NewsMedia.media_type=VIDEO` and `NewsArticle.status=PUBLISHED`. Do not expose `file` for video rows.

Implemented in Stage 3.5:

- `NewsArticleListSerializer` exposes exactly `title`, `slug`, `content_type`, `summary`, and `published_at`.
- `NewsArticleDetailSerializer` adds `body` and a read-only `media` array.
- `NewsMediaSerializer` exposes exactly `media_type`, `file`, `external_url`, `caption`, and `display_order`.
- `NewsMediaSerializer.file` uses the configured media storage URL and returns an absolute URL only when DRF request context is available; video media and missing files return `null`.
- `VideoSerializer` derives `article_title`, `article_slug`, and `published_at` from the related published `NewsArticle`; it never exposes `file` or `media_type`.
- `NewsArticleDetailSerializer.media` uses a prefetched `public_media` collection ordered by `display_order`, then `pk`.
- `NewsArticleListSerializer` is the reusable serializer contract for the implemented homepage `latest_news` section.

## Career serializers

Owner: `apps.careers.api.serializers`.

`JobOpeningListSerializer`:

- `title`
- `slug`
- `department`
- `employment_type`
- `location`
- `closing_date`
- `published_at`

`JobOpeningDetailSerializer` adds:

- `description`
- `requirements`

Visibility: `status=OPEN`.

Implemented in Stage 3.6:

- `JobOpeningListSerializer` exposes exactly `title`, `slug`, `department`, `employment_type`, `location`, `closing_date`, and `published_at`.
- `JobOpeningDetailSerializer` adds `description` and `requirements`.
- `status`, `created_by`, `created_at`, and other audit or publish-control fields are never exposed.
- `JobOpeningListSerializer` is the reusable serializer contract for the optional homepage `open_jobs` section, emitted when `HOME_INCLUDE_OPEN_JOBS=True`.

## Contact serializers

Owner: `apps.contact.api.serializers`.

`ContactChannelSerializer`:

- `channel_type`
- `label`
- `value`
- `display_order`

`OfficeLocationSerializer`:

- `name`
- `address`
- `city`
- `country`
- `map_embed_url`
- `latitude`
- `longitude`
- `is_primary`
- `channels`

`is_primary` is a public ordering hint.

`ContactInquiryCreateSerializer`:

- `full_name`
- `email`
- `phone`
- `subject`
- `message`

`ContactInquiryCreatedSerializer`:

- `id`
- `status`
- `created_at`

No contact inquiry GET/list/detail serializer exists.

Implemented in Stage 3.7:

- `ContactChannelSerializer` exposes exactly `channel_type`, `label`, `value`, and `display_order`; `id`, `office`, and `is_public` are excluded.
- `OfficeLocationSerializer` exposes exactly `name`, `address`, `city`, `country`, `map_embed_url`, `latitude`, `longitude`, `is_primary`, and nested `channels`.
- The actual field is `map_embed_url`; there is no `map_url` field.
- Active office locations are serialized only; contact channels are filtered by `is_public=True`. The `ContactChannel` model has no `is_active` field.
- `ContactInquiryCreateSerializer` accepts exactly `full_name`, `email`, `phone`, `subject`, and `message`, trims whitespace, rejects blank required fields, and ignores client-supplied status, timestamps, and assignment fields.
- `ContactInquiryCreateSerializer.create()` sets `status=NEW` on the server.
- `ContactInquiryCreatedSerializer` returns only `id`, `status`, and `created_at`.
