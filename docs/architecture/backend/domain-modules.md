# Domain modules

| App | Models | API package | Public surface | Visibility rule |
|---|---|---|---|---|
| `core` | `SiteProfile`, `HeroSlide`, `NavigationMenu`, `NavigationItem` | `apps.core.api` | Site profile, navigation, hero serializer, core serializers | Lowest-pk profile; active slides/menus/items; published linked pages |
| `pages` | `ContentPage`, `ContentSection` | `apps.pages.api` | Page detail, About Us teaser serializer | `status=PUBLISHED`, active sections |
| `company` | `CoreValue`, `Award`, `SisterCompany`, `SisterCompanySection` | `apps.company.api` | Core values, awards, sister companies, sister detail | Active/published records and active sections |
| `services` | none | none | none | Not an API domain |
| `projects` | `ProjectCategory`, `Project`, `ProjectImage` | `apps.projects.api` | Categories, projects, project detail | Active categories, published projects |
| `news` | `NewsArticle`, `NewsMedia` | `apps.news.api` | News list/detail, derived videos | Published articles, VIDEO media |
| `careers` | `JobOpening` | `apps.careers.api` | Job list/detail | `status=OPEN` |
| `contact` | `OfficeLocation`, `ContactChannel`, `ContactInquiry` | `apps.contact.api` | Locations, optional inquiry POST | Active offices, public channels, flag-gated POST |
| `api` | none | shared + home | `/api/v1/home/` and shared infra | Cross-domain public aggregation |

## Domain query helpers

- `apps.projects.api.views.public_project_queryset()` — reusable published/active queryset with prefetched images.
- `apps.careers.api.views.public_job_queryset()` — reusable open-jobs queryset.
- `apps.news.api.views.DEFAULT_NEWS_ORDERING` — reusable news ordering.
- `apps.api.views.home` imports these helpers rather than reimplementing visibility.

## Serializer ownership

Serializers are defined by the model owner. The homepage reuses `SiteProfileSerializer`, `HeroSlideSerializer`, `HomeAboutTeaserSerializer`, `ProjectListSerializer`, `CoreValueSerializer`, `NewsArticleListSerializer`, and `JobOpeningListSerializer`.

## Read-only public methods

All public content views restrict `http_method_names` to `get`, `head`, and `options`. The health view uses `@require_http_methods(["GET", "HEAD"])`. The optional inquiry endpoint accepts `POST` and `OPTIONS` only when enabled.
