from datetime import datetime, timezone

from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import resolve, reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework.throttling import SimpleRateThrottle

from apps.careers.models import JobOpening
from apps.company.models import CoreValue
from apps.core.models import HeroSlide, SiteProfile
from apps.news.models import NewsArticle
from apps.pages.models import ContentPage
from apps.projects.models import Project, ProjectCategory, ProjectImage

REQUIRED_KEYS = {
    "site_profile",
    "hero_slides",
    "about_teaser",
    "featured_projects",
    "core_values",
    "latest_news",
}

SITE_PROFILE_FIELDS = {
    "company_name",
    "tagline",
    "short_description",
    "logo",
    "favicon",
    "copyright_text",
    "updated_at",
}

HERO_SLIDE_FIELDS = {
    "id",
    "heading",
    "subheading",
    "image",
    "image_alt",
    "button_label",
    "button_url",
}

ABOUT_TEASER_FIELDS = {
    "title",
    "slug",
    "introduction",
    "banner_image",
    "href",
}

FEATURED_PROJECT_FIELDS = {
    "title",
    "slug",
    "summary",
    "category",
    "status",
    "location",
    "client",
    "start_date",
    "end_date",
    "progress_percent",
    "is_featured",
    "published_at",
    "cover_image",
}

CORE_VALUE_FIELDS = {
    "title",
    "slug",
    "description",
    "icon",
    "display_order",
}

NEWS_FIELDS = {
    "title",
    "slug",
    "content_type",
    "summary",
    "published_at",
}

JOB_FIELDS = {
    "title",
    "slug",
    "department",
    "employment_type",
    "location",
    "summary",
    "closing_date",
    "published_at",
}


def aware_datetime(year, month, day, hour=12, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)


def create_site_profile():
    return SiteProfile.objects.create(
        company_name="Midroc",
        tagline="Building tomorrow",
        short_description="Corporate profile",
        copyright_text="2026 Midroc",
    )


def create_hero_slide(heading, *, display_order=0, is_active=True):
    return HeroSlide.objects.create(
        heading=heading,
        subheading=f"{heading} subheading",
        image=f"core/hero/{heading.lower().replace(' ', '-')}.jpg",
        image_alt=f"{heading} alt",
        display_order=display_order,
        is_active=is_active,
    )


def create_page(
    title,
    slug,
    *,
    status_value=ContentPage.Status.PUBLISHED,
    introduction="Company introduction",
):
    return ContentPage.objects.create(
        title=title,
        slug=slug,
        introduction=introduction,
        status=status_value,
    )


def create_category(name, slug, *, display_order=0, is_active=True):
    return ProjectCategory.objects.create(
        name=name,
        slug=slug,
        description=f"{name} description",
        display_order=display_order,
        is_active=is_active,
    )


def create_project(
    category,
    title,
    slug,
    *,
    featured=False,
    published=True,
    published_at=None,
):
    if published_at is None and published:
        published_at = aware_datetime(2026, 11, 30)

    return Project.objects.create(
        category=category,
        title=title,
        slug=slug,
        summary=f"{title} summary",
        description=f"{title} description",
        location="Addis Ababa",
        client="Midroc",
        status=Project.Status.ONGOING,
        is_featured=featured,
        is_published=published,
        published_at=published_at,
    )


def create_image(project, path, *, display_order=0, is_cover=False):
    return ProjectImage.objects.create(
        project=project,
        image=path,
        alt_text=f"Image {display_order}",
        caption=f"Caption {display_order}",
        display_order=display_order,
        is_cover=is_cover,
    )


def create_news(
    title,
    slug,
    *,
    status_value=NewsArticle.Status.PUBLISHED,
    published_at=None,
):
    if published_at is None and status_value in {
        NewsArticle.Status.PUBLISHED,
        NewsArticle.Status.ARCHIVED,
    }:
        published_at = aware_datetime(2026, 11, 30)

    return NewsArticle.objects.create(
        title=title,
        slug=slug,
        content_type=NewsArticle.ContentType.NEWS,
        summary=f"{title} summary",
        body=f"{title} body",
        status=status_value,
        published_at=published_at,
    )


def create_job(
    title,
    slug,
    *,
    status_value=JobOpening.Status.OPEN,
    published_at=None,
):
    if published_at is None and status_value == JobOpening.Status.OPEN:
        published_at = aware_datetime(2026, 11, 30)

    return JobOpening.objects.create(
        title=title,
        slug=slug,
        department="Engineering",
        employment_type=JobOpening.EmploymentType.FULL_TIME,
        location="Addis Ababa",
        description=f"{title} description",
        requirements=f"{title} requirements",
        status=status_value,
        published_at=published_at,
    )


class HomeApiTestCase(APITestCase):
    def setUp(self):
        super().setUp()
        SimpleRateThrottle.cache.clear()

    def get_home(self):
        response = self.client.get("/api/v1/home/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response


class HomePayloadTests(HomeApiTestCase):
    def test_anonymous_get_returns_required_keys_with_empty_state(self):
        response = self.get_home()

        self.assertEqual(set(response.data.keys()), REQUIRED_KEYS)
        self.assertIsNone(response.data["site_profile"])
        self.assertIsNone(response.data["about_teaser"])
        for key in ("hero_slides", "featured_projects", "core_values", "latest_news"):
            self.assertEqual(response.data[key], [])
        self.assertNotIn("open_jobs", response.data)

    def test_site_profile_is_serialized_with_updated_at(self):
        create_site_profile()

        profile = self.get_home().data["site_profile"]

        self.assertEqual(set(profile.keys()), SITE_PROFILE_FIELDS)
        self.assertEqual(profile["company_name"], "Midroc")
        self.assertIsNotNone(profile["updated_at"])
        self.assertNotIn("id", profile)

    def test_site_profile_selection_is_deterministic(self):
        SiteProfile.objects.bulk_create(
            [SiteProfile(company_name="First"), SiteProfile(company_name="Second")]
        )

        profile = self.get_home().data["site_profile"]

        self.assertEqual(profile["company_name"], "First")

    def test_hero_slides_exclude_inactive_and_are_ordered(self):
        create_hero_slide("Second", display_order=2)
        create_hero_slide("First", display_order=1)
        create_hero_slide("Inactive", display_order=0, is_active=False)

        slides = self.get_home().data["hero_slides"]

        self.assertEqual([slide["heading"] for slide in slides], ["First", "Second"])
        self.assertEqual(set(slides[0].keys()), HERO_SLIDE_FIELDS)
        self.assertTrue(slides[0]["image"].startswith("http://testserver"))


class HomeAboutTeaserTests(HomeApiTestCase):
    def test_about_teaser_uses_configured_slug_and_adds_href(self):
        create_page("About Us", "about-us")

        teaser = self.get_home().data["about_teaser"]

        self.assertEqual(set(teaser.keys()), ABOUT_TEASER_FIELDS)
        self.assertEqual(teaser["title"], "About Us")
        self.assertEqual(teaser["slug"], "about-us")
        self.assertEqual(teaser["href"], "/pages/about-us")
        self.assertIsNone(teaser["banner_image"])

    @override_settings(HOME_ABOUT_PAGE_SLUG="company")
    def test_about_teaser_respects_configured_slug(self):
        create_page("About Us", "about-us")
        create_page("Company", "company")

        teaser = self.get_home().data["about_teaser"]

        self.assertEqual(teaser["slug"], "company")
        self.assertEqual(teaser["href"], "/pages/company")

    def test_about_teaser_null_when_missing_or_unpublished(self):
        self.assertIsNone(self.get_home().data["about_teaser"])

        create_page("About Us", "about-us", status_value=ContentPage.Status.DRAFT)

        self.assertIsNone(self.get_home().data["about_teaser"])


class HomeFeaturedProjectsTests(HomeApiTestCase):
    def setUp(self):
        super().setUp()
        self.category = create_category("Road Projects", "road-projects")

    def test_only_published_featured_projects_in_active_categories(self):
        for index in range(7):
            create_project(
                self.category,
                f"Featured {index}",
                f"featured-{index}",
                featured=True,
                published_at=aware_datetime(2026, 1, index + 1),
            )
        create_project(self.category, "Not Featured", "not-featured")
        create_project(
            self.category,
            "Unpublished",
            "unpublished",
            featured=True,
            published=False,
        )
        hidden_category = create_category(
            "Hidden", "hidden", display_order=9, is_active=False
        )
        create_project(hidden_category, "Hidden", "hidden", featured=True)

        projects = self.get_home().data["featured_projects"]

        self.assertEqual(len(projects), 6)
        self.assertEqual(
            [project["slug"] for project in projects],
            [f"featured-{index}" for index in range(6, 0, -1)],
        )
        self.assertEqual(set(projects[0].keys()), FEATURED_PROJECT_FIELDS)
        self.assertTrue(projects[0]["is_featured"])

    def test_featured_project_includes_cover_image(self):
        project = create_project(
            self.category, "Project", "project", featured=True
        )
        create_image(project, "projects/images/cover.jpg", is_cover=True)

        cover = self.get_home().data["featured_projects"][0]["cover_image"]

        self.assertEqual(
            set(cover.keys()),
            {"image", "alt_text", "caption", "is_cover", "display_order"},
        )
        self.assertTrue(cover["is_cover"])
        self.assertTrue(cover["image"].startswith("http://testserver"))


class HomeCoreValuesTests(HomeApiTestCase):
    def test_active_core_values_are_ordered_and_capped(self):
        for index in range(9):
            CoreValue.objects.create(
                title=f"Value {index}",
                slug=f"value-{index}",
                description=f"Value {index} description",
                display_order=index,
            )
        CoreValue.objects.create(
            title="Inactive",
            slug="inactive",
            description="Inactive description",
            display_order=100,
            is_active=False,
        )

        values = self.get_home().data["core_values"]

        self.assertEqual(len(values), 8)
        self.assertEqual(
            [value["slug"] for value in values],
            [f"value-{index}" for index in range(8)],
        )
        self.assertEqual(set(values[0].keys()), CORE_VALUE_FIELDS)


class HomeLatestNewsTests(HomeApiTestCase):
    def test_published_articles_are_ordered_and_capped(self):
        for index in range(6):
            create_news(
                f"Article {index}",
                f"article-{index}",
                published_at=aware_datetime(2026, 1, index + 1),
            )
        create_news(
            "Draft",
            "draft",
            status_value=NewsArticle.Status.DRAFT,
        )
        create_news(
            "Archived",
            "archived",
            status_value=NewsArticle.Status.ARCHIVED,
            published_at=aware_datetime(2026, 2, 1),
        )

        articles = self.get_home().data["latest_news"]

        self.assertEqual(len(articles), 5)
        self.assertEqual(
            [article["slug"] for article in articles],
            [f"article-{index}" for index in range(5, 0, -1)],
        )
        self.assertEqual(set(articles[0].keys()), NEWS_FIELDS)


class HomeOpenJobsTests(HomeApiTestCase):
    def test_open_jobs_omitted_by_default(self):
        create_job("Open", "open")

        self.assertNotIn("open_jobs", self.get_home().data)

    @override_settings(HOME_INCLUDE_OPEN_JOBS=True)
    def test_open_jobs_included_and_capped_when_enabled(self):
        for index in range(6):
            create_job(
                f"Job {index}",
                f"job-{index}",
                published_at=aware_datetime(2026, 1, index + 1),
            )
        create_job("Closed", "closed", status_value=JobOpening.Status.CLOSED)
        create_job("Draft", "draft", status_value=JobOpening.Status.DRAFT)

        data = self.get_home().data

        self.assertIn("open_jobs", data)
        self.assertEqual(len(data["open_jobs"]), 5)
        self.assertEqual(
            [job["slug"] for job in data["open_jobs"]],
            [f"job-{index}" for index in range(5, 0, -1)],
        )
        self.assertEqual(set(data["open_jobs"][0].keys()), JOB_FIELDS)


class HomeRouteAndMethodTests(HomeApiTestCase):
    def test_home_route_reverses_and_resolves(self):
        self.assertEqual(reverse("home"), "/api/v1/home/")
        self.assertEqual(resolve("/api/v1/home/").url_name, "home")

    def test_public_write_methods_return_405(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/home/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

    def test_query_count_does_not_grow_with_featured_projects(self):
        category = create_category("Road Projects", "road-projects")
        project = create_project(category, "P0", "p0", featured=True)
        create_image(project, "projects/images/p0.jpg", is_cover=True)

        with CaptureQueriesContext(connection) as first:
            self.get_home()

        for index in range(1, 6):
            project = create_project(
                category, f"P{index}", f"p{index}", featured=True
            )
            create_image(project, f"projects/images/p{index}.jpg")

        with CaptureQueriesContext(connection) as second:
            response = self.get_home()

        self.assertEqual(len(response.data["featured_projects"]), 6)
        self.assertLessEqual(len(second) - len(first), 1)
