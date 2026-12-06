# Constraints and indexes

## Database constraints (enforced in DB)
- `projects.ProjectImage`: `unique_project_cover_image` (unique on `project` where `is_cover=True`).
- `contact.OfficeLocation`: `unique_primary_office_location` (unique on `is_primary=True` where `is_primary=True`).
- `projects.Project` (added via migration `0002_*`): `proj_progress_gte_0`, `proj_progress_lte_100`, `proj_contract_amt_gte_0`, `proj_end_gte_start` (`end_date >= start_date` when both non-null).
- `company.SisterCompanySection` (added via migration `0002_*`, finalized in `0003_*`): `sister_company_section_not_empty` requires at least one of `heading`, `body`, or `image`.

## Model validation (not all DB-enforced)
- HeroSlide button label/url pairing; NavigationItem link rules, same-menu parent, no self-parent, ancestor-cycle prevention, max depth 3; Project requires currency if contract amount set; NewsArticle requires `published_at` if published/archived; NewsMedia image/video field rules; ContentPage requires `published_at` if published (and `save()` auto-sets/clears by status).

## Indexes (selected)
- `core_nav_menu_parent_ord_idx` (NavigationItem menu,parent,display_order)
- `pages_sect_page_order_idx` (ContentSection page,display_order)
- `company_sister_sec_order_idx` (SisterCompanySection sister_company,display_order)
- `proj_cat_status_pub_idx`, `proj_pub_published_idx` (Project)
- `proj_img_project_order_idx` (ProjectImage)
- `news_art_status_pub_idx` (NewsArticle status,published_at), `news_media_art_order_idx` (NewsMedia article,display_order)
- `careers_job_status_close_idx` (JobOpening)
- `contact_chan_office_ord_idx` (ContactChannel), `contact_inq_status_created_idx` (ContactInquiry)

## Notes
- `save()` overrides call `full_clean()` on several models, but direct `QuerySet.update()`/raw SQL bypass validation and constraints still apply where defined.