# Relationships and deletion policy

| Relationship | On delete | Notes |
|---|---|---|
| NavigationMenu → NavigationItem | CASCADE |  |
| NavigationItem.parent → NavigationItem | CASCADE | Cycles/depth/menu consistency enforced in validation |
| ContentPage → ContentSection | CASCADE |  |
| SisterCompany → SisterCompanySection | CASCADE | Related through `sections`; ordered by display_order/pk |
| NavigationItem.page → ContentPage | PROTECT |  |
| ProjectCategory → Project | PROTECT |  |
| Project → ProjectImage | CASCADE | One cover enforced by conditional unique constraint |
| NewsArticle → NewsMedia | CASCADE | Media rules validated in model |
| OfficeLocation → ContactChannel | CASCADE |  |
| User → created_by/updated_by/assigned_to (as modeled) | SET_NULL | Audit/assignment preserved as null if user deleted |

Reverse names: `items`, `children`, `sections` (ContentPage and SisterCompany), `projects`, `images`, `media`, `channels` (see models).