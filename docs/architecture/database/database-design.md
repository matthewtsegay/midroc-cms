# Database design (Midroc website CMS)

## Objectives
- Normalized PostgreSQL schema for corporate site + CMS (Django Admin), exposed later via APIs.
- Domains: core identity/navigation/hero, pages+sections, company (values/awards/sister companies), projects+categories+images, news/events+media, careers, contact.

## Entities (by app)
- core: `SiteProfile`, `HeroSlide`, `NavigationMenu`, `NavigationItem`
- pages: `ContentPage`, `ContentSection`
- company: `CoreValue`, `Award`, `SisterCompany`, `SisterCompanySection`
- projects: `ProjectCategory`, `Project`, `ProjectImage`
- news: `NewsArticle`, `NewsMedia`
- careers: `JobOpening`
- contact: `OfficeLocation`, `ContactChannel`, `ContactInquiry`

## Keys, timestamps, media
- Surrogate PKs: Django `BigAutoField`.
- Unique slugs/codes: `ContentPage.slug`, `ProjectCategory.slug/name`, `Project.slug`, `NewsArticle.slug`, `CoreValue.slug`, `SisterCompany.slug`, `JobOpening.slug`, `NavigationMenu.code`.
- Timestamps: `auto_now_add/auto_now` where used; `published_at` where relevant. Media via `ImageField`/`FileField` (references), not DB blobs.

## Validation strategy (current)
- **DB constraints**: uniques, conditional uniques (ProjectImage one cover per project, OfficeLocation single primary where `is_primary=True`), `Project` `CheckConstraint`s for progress bounds, non-negative contract amount, and `end_date >= start_date` when both set, and `SisterCompanySection` check requiring at least one of heading/body/image.
- **Model validation (`clean`)**: cross-field rules (HeroSlide button pair, NavigationItem link/menu/depth/cycle rules, Project currency-if-amount, NewsArticle/NewsMedia media consistency, ContentPage publish rule). Critical models call `full_clean()` in `save()` (SiteProfile, HeroSlide, NavigationItem, Project, NewsArticle, NewsMedia, ContentPage) to reduce accidental bypasses; **bulk `QuerySet.update()` / raw SQL still bypass model validation**.
- **Admin/service layer**: should continue to rely on model validation; admin sets audit fields where configured.

## ContentPage publication lifecycle (implemented)
- `status` DRAFT or PUBLISHED.
- `save()`: if PUBLISHED and `published_at` empty, set to `timezone.now()`. If DRAFT, `published_at` is cleared (avoids implying published). `clean()` requires `published_at` when PUBLISHED.
- Admin marks `published_at`, `created_by`, `updated_by` read-only and sets audit fields in `save_model`.

## Notes
- Singleton `SiteProfile`: enforced in model `clean/save` + admin add restriction (no DB unique constraint); public reads select the lowest-pk row deterministically.
- Navigation depth limited to 3 levels; cycles prevented in validation by walking ancestors.
- `SisterCompany` now supports a detailed page by owning multiple explicit `SisterCompanySection` records; no `GenericForeignKey` or shared nullable FK is used.
