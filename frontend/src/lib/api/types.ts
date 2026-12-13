/**
 * TypeScript contracts derived from the Django REST Framework public API.
 *
 * Field names are intentionally kept in `snake_case` because they match the
 * JSON response. Nullability and omitted fields follow the serializers and
 * public querysets in `backend/apps/<domain>/api/`.
 */

/** Payload from `GET /api/health/`. */
export interface HealthResponse {
  status: string;
  message: string;
}

/** DRF page-number pagination envelope. */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type NavigationLinkType = "PAGE" | "INTERNAL" | "EXTERNAL" | "NONE";

/** `NavigationItemTreeSerializer`. `page_slug` is omitted for INTERNAL/EXTERNAL. */
export interface NavigationItem {
  title: string;
  link_type: NavigationLinkType;
  page_slug?: string | null;
  href: string | null;
  open_new_tab: boolean;
  display_order: number;
  children: NavigationItem[];
}

/** `NavigationMenuTreeSerializer`. */
export interface NavigationMenu {
  code: string;
  name: string;
  items: NavigationItem[];
}

/** `SiteProfileSerializer`. */
export interface SiteProfile {
  company_name: string;
  tagline: string;
  short_description: string;
  logo: string | null;
  favicon: string | null;
  copyright_text: string;
  updated_at: string;
}

/** `HeroSlideSerializer`. */
export interface HeroSlide {
  id: number;
  heading: string;
  subheading: string;
  image: string;
  image_alt: string;
  button_label: string;
  button_url: string;
  /** Optional video URL for hero background (MP4/WebM). */
  video?: string;
}

export type ContentLayoutType =
  | "FULL_WIDTH"
  | "TWO_COLUMNS"
  | "IMAGE_LEFT"
  | "IMAGE_RIGHT"
  | "TEXT_ONLY";

export interface ContentSectionImage {
  image: string;
  image_alt: string;
  caption: string;
  display_order: number;
}

/** `ContentSectionSerializer`. */
export interface ContentSection {
  heading: string;
  body: string;
  /** First image URL for backward compatibility. */
  image: string | null;
  /** First image alt text for backward compatibility. */
  image_alt: string;
  /** Ordered images for the section (new). */
  images?: ContentSectionImage[];
  layout_type: ContentLayoutType;
  display_order: number;
}

/** `ContentPageDetailSerializer`; only published pages are returned. */
export interface ContentPageDetail {
  title: string;
  slug: string;
  introduction: string;
  banner_image: string | null;
  seo_title: string;
  seo_description: string;
  published_at: string;
  sections: ContentSection[];
}

/** `HomeAboutTeaserSerializer`. */
export interface HomeAboutTeaser {
  title: string;
  slug: string;
  introduction: string;
  banner_image: string | null;
  href: string;
}

/** `CoreValueSerializer`. */
export interface CoreValue {
  title: string;
  slug: string;
  description: string;
  icon: string;
  display_order: number;
}

/** `AwardSerializer`. */
export interface Award {
  title: string;
  issuing_organization: string;
  description: string;
  award_date: string | null;
  image: string | null;
  display_order: number;
}

/** `SisterCompanyListSerializer`. */
export interface SisterCompanyList {
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  website_url: string;
  display_order: number;
}

/** `SisterCompanySectionSerializer`. */
export interface SisterCompanySection {
  heading: string;
  body: string;
  image: string | null;
  image_alt: string;
  layout_type: ContentLayoutType;
  display_order: number;
}

/** `SisterCompanyDetailSerializer`. */
export interface SisterCompanyDetail {
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  banner_image: string | null;
  website_url: string;
  seo_title: string;
  seo_description: string;
  display_order: number;
  sections: SisterCompanySection[];
}

/** `ProjectCategorySerializer`. */
export interface ProjectCategory {
  name: string;
  slug: string;
  description: string;
  display_order: number;
}

/** `ProjectCategorySummarySerializer`. */
export interface ProjectCategorySummary {
  name: string;
  slug: string;
}

/** `ProjectImageSerializer`. */
export interface ProjectImage {
  image: string;
  alt_text: string;
  caption: string;
  is_cover: boolean;
  display_order: number;
}

export type ProjectStatus = "PLANNED" | "ONGOING" | "COMPLETED" | "SUSPENDED";

/** `ProjectListSerializer`. */
export interface ProjectList {
  title: string;
  slug: string;
  summary: string;
  category: ProjectCategorySummary;
  status: ProjectStatus;
  location: string;
  client: string;
  start_date: string | null;
  end_date: string | null;
  /** Decimal values are serialized as strings by DRF. */
  progress_percent: string | null;
  is_featured: boolean;
  published_at: string | null;
  cover_image: ProjectImage | null;
}

/** `ProjectDetailSerializer`. */
export interface ProjectDetail extends ProjectList {
  description: string;
  images: ProjectImage[];
}

export type NewsContentType = "NEWS" | "EVENT";
export type NewsMediaType = "IMAGE" | "VIDEO";

/** `NewsMediaSerializer`. */
export interface NewsMedia {
  media_type: NewsMediaType;
  file: string | null;
  external_url: string;
  caption: string;
  display_order: number;
}

/** `NewsArticleListSerializer`; only published articles are returned. */
export interface NewsArticleList {
  title: string;
  slug: string;
  content_type: NewsContentType;
  summary: string;
  published_at: string;
}

/** `NewsArticleDetailSerializer`. */
export interface NewsArticleDetail extends NewsArticleList {
  body: string;
  media: NewsMedia[];
}

/** `VideoSerializer`; derives fields from a published `NewsArticle`. */
export interface Video {
  external_url: string;
  caption: string;
  display_order: number;
  article_title: string;
  article_slug: string;
  published_at: string;
}

export type EmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACT"
  | "INTERNSHIP"
  | "TEMPORARY"
  | "";

/** `JobOpeningListSerializer`; only open jobs are returned. */
export interface JobOpeningList {
  title: string;
  slug: string;
  department: string;
  employment_type: EmploymentType;
  location: string;
  /** Description excerpt sourced from the job's full description. */
  summary: string;
  closing_date: string | null;
  published_at: string | null;
}

/** `JobOpeningDetailSerializer`. */
export interface JobOpeningDetail extends JobOpeningList {
  description: string;
  requirements: string;
}

export type ContactChannelType = "PHONE" | "FAX" | "EMAIL" | "WEBSITE";

/** `ContactChannelSerializer`. */
export interface ContactChannel {
  channel_type: ContactChannelType;
  label: string;
  value: string;
  display_order: number;
}

/** `OfficeLocationSerializer`. */
export interface OfficeLocation {
  name: string;
  address: string;
  city: string;
  country: string;
  map_embed_url: string;
  /** Decimal values are serialized as strings by DRF. */
  latitude: string | null;
  /** Decimal values are serialized as strings by DRF. */
  longitude: string | null;
  is_primary: boolean;
  channels: ContactChannel[];
}

/** `ContactInquiryCreateSerializer` request body. */
export interface ContactInquiryCreate {
  full_name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

export type ContactInquiryStatus = "NEW" | "READ" | "RESPONDED" | "CLOSED";

/** `ContactInquiryCreatedSerializer` response. */
export interface ContactInquiryCreated {
  id: number;
  status: ContactInquiryStatus;
  created_at: string;
}

/**
 * `GET /api/v1/home/` payload.
 *
 * The required keys are always present. `open_jobs` is omitted unless
 * `HOME_INCLUDE_OPEN_JOBS` is enabled on the backend.
 */
export interface HomeResponse {
  site_profile: SiteProfile | null;
  hero_slides: HeroSlide[];
  about_teaser: HomeAboutTeaser | null;
  featured_projects: ProjectList[];
  core_values: CoreValue[];
  latest_news: NewsArticleList[];
  open_jobs?: JobOpeningList[];
}
