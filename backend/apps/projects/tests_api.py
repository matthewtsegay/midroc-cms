from datetime import datetime, timedelta, timezone
from decimal import Decimal

from django.conf import settings
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import resolve, reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework.throttling import SimpleRateThrottle

from apps.projects.models import Project, ProjectCategory, ProjectImage

PROJECT_PUBLIC_FIELDS = {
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

DETAIL_PUBLIC_FIELDS = PROJECT_PUBLIC_FIELDS | {"description", "images"}

IMAGE_PUBLIC_FIELDS = {
    "image",
    "alt_text",
    "caption",
    "is_cover",
    "display_order",
}

CATEGORY_SUMMARY_FIELDS = {"name", "slug"}

EXCLUDED_FIELDS = {
    "id",
    "contract_amount",
    "currency",
    "is_published",
    "created_by",
    "updated_by",
    "created_at",
    "updated_at",
}

NO_THROTTLE_SETTINGS = {
    **settings.REST_FRAMEWORK,
    "DEFAULT_THROTTLE_CLASSES": [],
}

NULL_PUBLISHED_AT = object()


class ProjectApiTestCase(APITestCase):
    def setUp(self):
        super().setUp()
        SimpleRateThrottle.cache.clear()


def aware_datetime(year, month, day, hour=12, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)


def create_category(name, slug, display_order=0, is_active=True):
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
    project_status=Project.Status.ONGOING,
    published=True,
    published_at=None,
    featured=False,
    progress_percent=None,
    description="Project description",
    created_at=None,
):
    if published_at is NULL_PUBLISHED_AT:
        effective_published_at = None
    elif published_at is None and published:
        effective_published_at = aware_datetime(2026, 11, 30)
    else:
        effective_published_at = published_at

    project = Project.objects.create(
        category=category,
        title=title,
        slug=slug,
        summary=f"{title} summary",
        description=description,
        location="Addis Ababa",
        client="Midroc",
        status=project_status,
        start_date=None,
        end_date=None,
        progress_percent=progress_percent,
        is_featured=featured,
        is_published=published,
        published_at=effective_published_at,
    )
    if created_at is not None:
        Project.objects.filter(pk=project.pk).update(created_at=created_at)
    return project


def create_image(project, path, display_order=0, is_cover=False, alt_text=None):
    return ProjectImage.objects.create(
        project=project,
        image=path,
        alt_text=alt_text or f"Image {display_order}",
        caption=f"Caption {display_order}",
        display_order=display_order,
        is_cover=is_cover,
    )


@override_settings(REST_FRAMEWORK=NO_THROTTLE_SETTINGS)
class ProjectCategoryApiTests(ProjectApiTestCase):
    def test_anonymous_get_returns_active_categories_with_public_fields(self):
        create_category("Road Projects", "road-projects", display_order=1)
        create_category("Hidden", "hidden", is_active=False)

        response = self.client.get("/api/v1/project-categories/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        category = response.data["results"][0]
        self.assertEqual(
            set(category.keys()),
            {"name", "slug", "description", "display_order"},
        )
        self.assertEqual(category["slug"], "road-projects")
        self.assertNotIn("is_active", category)
        self.assertNotIn("id", category)

    def test_categories_are_ordered_by_display_order_then_pk(self):
        create_category("Third", "third", display_order=2)
        first = create_category("First", "first", display_order=0)
        second = create_category("Second", "second", display_order=0)

        response = self.client.get("/api/v1/project-categories/")

        self.assertEqual(
            [item["slug"] for item in response.data["results"]],
            [first.slug, second.slug, "third"],
        )

    def test_pagination_works(self):
        for index in range(13):
            create_category(f"Category {index}", f"category-{index}", display_order=index)

        first_page = self.client.get("/api/v1/project-categories/")
        second_page = self.client.get("/api/v1/project-categories/?page=2")
        sized_page = self.client.get("/api/v1/project-categories/?page_size=2")

        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertEqual(len(sized_page.data["results"]), 2)

    def test_public_write_methods_return_405(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/project-categories/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )


@override_settings(REST_FRAMEWORK=NO_THROTTLE_SETTINGS)
class ProjectListApiTests(ProjectApiTestCase):
    def setUp(self):
        self.active_category = create_category("Road Projects", "road-projects", 1)
        self.building_category = create_category("Building Projects", "building-projects", 2)
        self.inactive_category = create_category("Archived", "archived", 3, is_active=False)

    def test_only_published_projects_in_active_categories_are_returned(self):
        visible = create_project(self.active_category, "Visible", "visible")
        create_project(self.active_category, "Draft", "draft", published=False)
        create_project(self.inactive_category, "Hidden Category", "hidden-category")
        Project.objects.filter(pk=visible.pk).update(
            contract_amount=Decimal("1000000.00"),
            currency="USD",
        )

        response = self.client.get("/api/v1/projects/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        project = response.data["results"][0]
        self.assertEqual(set(project.keys()), PROJECT_PUBLIC_FIELDS)
        self.assertEqual(set(project["category"].keys()), CATEGORY_SUMMARY_FIELDS)
        self.assertEqual(project["category"]["slug"], "road-projects")
        self.assertTrue(project["is_featured"] is False)
        for field in EXCLUDED_FIELDS:
            self.assertNotIn(field, project)

    def test_progress_percent_serializes_as_string(self):
        create_project(
            self.active_category,
            "Progress Project",
            "progress-project",
            progress_percent=Decimal("45.50"),
        )

        response = self.client.get("/api/v1/projects/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["results"][0]["progress_percent"], "45.50")

    def test_status_filters(self):
        create_project(
            self.active_category,
            "Ongoing Project",
            "ongoing-project",
            project_status=Project.Status.ONGOING,
        )
        create_project(
            self.active_category,
            "Completed Project",
            "completed-project",
            project_status=Project.Status.COMPLETED,
        )

        ongoing = self.client.get("/api/v1/projects/?status=ONGOING")
        completed = self.client.get("/api/v1/projects/?status=COMPLETED")

        self.assertEqual(ongoing.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["slug"] for item in ongoing.data["results"]], ["ongoing-project"]
        )
        self.assertEqual(
            [item["slug"] for item in completed.data["results"]],
            ["completed-project"],
        )

    def test_category_filters(self):
        create_project(self.active_category, "Road One", "road-one")
        create_project(self.building_category, "Building One", "building-one")

        road = self.client.get("/api/v1/projects/?category=road-projects")
        building = self.client.get("/api/v1/projects/?category=building-projects")

        self.assertEqual([item["slug"] for item in road.data["results"]], ["road-one"])
        self.assertEqual(
            [item["slug"] for item in building.data["results"]], ["building-one"]
        )

    def test_blank_category_filter_returns_400(self):
        for value in ("", "   "):
            with self.subTest(value=value):
                response = self.client.get(f"/api/v1/projects/?category={value}")

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("category", response.data)

    def test_featured_filters(self):
        create_project(self.active_category, "Featured", "featured", featured=True)
        create_project(self.active_category, "Regular", "regular", featured=False)

        featured = self.client.get("/api/v1/projects/?featured=true")
        not_featured = self.client.get("/api/v1/projects/?featured=FALSE")

        self.assertEqual([item["slug"] for item in featured.data["results"]], ["featured"])
        self.assertEqual([item["slug"] for item in not_featured.data["results"]], ["regular"])

    def test_invalid_known_parameters_return_400(self):
        cases = {
            "status": "UNKNOWN",
            "featured": "maybe",
            "published_from": "2026-13-40",
            "published_to": "not-a-date",
            "ordering": "random",
        }

        for field, value in cases.items():
            with self.subTest(field=field, value=value):
                response = self.client.get(f"/api/v1/projects/?{field}={value}")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)

    def test_unknown_parameters_are_ignored(self):
        create_project(self.active_category, "Visible", "visible")

        response = self.client.get("/api/v1/projects/?utm_source=newsletter")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_published_from_and_to_use_utc_day_boundaries(self):
        create_project(
            self.active_category,
            "Start Of Day",
            "start-of-day",
            published_at=aware_datetime(2026, 1, 1, 0, 0),
        )
        create_project(
            self.active_category,
            "End Of Day",
            "end-of-day",
            published_at=aware_datetime(2026, 1, 1, 23, 59),
        )
        create_project(
            self.active_category,
            "Next Day",
            "next-day",
            published_at=aware_datetime(2026, 1, 2, 0, 0),
        )
        create_project(
            self.active_category,
            "No Date",
            "no-date",
            published_at=NULL_PUBLISHED_AT,
        )

        from_response = self.client.get("/api/v1/projects/?published_from=2026-01-01")
        to_response = self.client.get("/api/v1/projects/?published_to=2026-01-01")

        self.assertEqual(
            {item["slug"] for item in from_response.data["results"]},
            {"start-of-day", "end-of-day", "next-day"},
        )
        self.assertEqual(
            {item["slug"] for item in to_response.data["results"]},
            {"start-of-day", "end-of-day"},
        )

    def test_default_ordering_uses_published_at_then_tie_breakers(self):
        same_time = aware_datetime(2026, 11, 30, 12, 0)
        older = create_project(
            self.active_category,
            "Same Older",
            "same-older",
            published_at=same_time,
            created_at=aware_datetime(2026, 1, 1),
        )
        newer = create_project(
            self.active_category,
            "Same Newer",
            "same-newer",
            published_at=same_time,
            created_at=aware_datetime(2026, 1, 2),
        )
        earlier_published = create_project(
            self.active_category,
            "Earlier Published",
            "earlier-published",
            published_at=aware_datetime(2026, 1, 1),
        )
        null_published = create_project(
            self.active_category,
            "Null Published",
            "null-published",
            published_at=NULL_PUBLISHED_AT,
        )

        response = self.client.get("/api/v1/projects/")

        self.assertEqual(
            [item["slug"] for item in response.data["results"]],
            [
                newer.slug,
                older.slug,
                earlier_published.slug,
                null_published.slug,
            ],
        )

    def test_ordering_variants(self):
        first = create_project(
            self.active_category,
            "Alpha",
            "alpha",
            published_at=aware_datetime(2026, 1, 1),
        )
        second = create_project(
            self.active_category,
            "Beta",
            "beta",
            published_at=aware_datetime(2026, 2, 1),
        )
        null_project = create_project(
            self.active_category,
            "Zeta",
            "zeta",
            published_at=NULL_PUBLISHED_AT,
        )

        ascending = self.client.get("/api/v1/projects/?ordering=published_at")
        descending = self.client.get("/api/v1/projects/?ordering=-published_at")
        title = self.client.get("/api/v1/projects/?ordering=title")
        category = self.client.get("/api/v1/projects/?ordering=category")

        self.assertEqual(
            [item["slug"] for item in ascending.data["results"]],
            [first.slug, second.slug, null_project.slug],
        )
        self.assertEqual(
            [item["slug"] for item in descending.data["results"]],
            [second.slug, first.slug, null_project.slug],
        )
        self.assertEqual(
            [item["slug"] for item in title.data["results"]],
            [first.slug, second.slug, null_project.slug],
        )
        self.assertEqual(category.status_code, status.HTTP_200_OK)
        self.assertEqual(category.data["count"], 3)

    def test_category_ordering_uses_category_name_and_project_pk(self):
        create_project(self.building_category, "Building", "building-order")
        create_project(self.active_category, "Road", "road-order")

        response = self.client.get("/api/v1/projects/?ordering=category")

        self.assertEqual(
            [item["slug"] for item in response.data["results"]],
            ["building-order", "road-order"],
        )

    def test_pagination_returns_expected_structure(self):
        for index in range(13):
            create_project(
                self.active_category,
                f"Project {index}",
                f"project-{index}",
                published_at=aware_datetime(2026, 1, 1) + timedelta(days=index),
            )

        first_page = self.client.get("/api/v1/projects/")
        second_page = self.client.get("/api/v1/projects/?page=2")
        sized_page = self.client.get("/api/v1/projects/?page_size=2")

        self.assertEqual(
            set(first_page.data.keys()),
            {"count", "next", "previous", "results"},
        )
        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertEqual(len(sized_page.data["results"]), 2)

    def test_public_write_methods_return_405(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/projects/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )


@override_settings(REST_FRAMEWORK=NO_THROTTLE_SETTINGS)
class ProjectCoverImageApiTests(ProjectApiTestCase):
    def setUp(self):
        self.category = create_category("Road Projects", "road-projects")

    def test_explicit_cover_image_takes_priority(self):
        project = create_project(self.category, "Project", "project")
        create_image(project, "projects/images/first.png", display_order=1)
        cover = create_image(
            project,
            "projects/images/cover.png",
            display_order=2,
            is_cover=True,
            alt_text="Cover alt",
        )

        response = self.client.get("/api/v1/projects/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        cover_image = response.data["results"][0]["cover_image"]
        self.assertEqual(set(cover_image.keys()), IMAGE_PUBLIC_FIELDS)
        self.assertTrue(cover_image["image"].endswith(cover.image.name))
        self.assertEqual(cover_image["alt_text"], "Cover alt")
        self.assertTrue(cover_image["is_cover"])

    def test_first_ordered_image_is_fallback_cover(self):
        project = create_project(self.category, "Project", "project")
        create_image(project, "projects/images/later.png", display_order=2)
        first = create_image(project, "projects/images/first.png", display_order=1)

        response = self.client.get("/api/v1/projects/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(
            response.data["results"][0]["cover_image"]["image"].endswith(first.image.name)
        )

    def test_project_without_images_has_null_cover(self):
        create_project(self.category, "Project", "project")

        response = self.client.get("/api/v1/projects/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data["results"][0]["cover_image"])


@override_settings(REST_FRAMEWORK=NO_THROTTLE_SETTINGS)
class ProjectDetailApiTests(ProjectApiTestCase):
    def setUp(self):
        self.category = create_category("Road Projects", "road-projects")
        self.inactive_category = create_category("Archived", "archived", is_active=False)

    def test_published_project_returns_full_public_detail(self):
        project = create_project(
            self.category,
            "Visible Project",
            "visible-project",
            progress_percent=Decimal("75.25"),
        )
        Project.objects.filter(pk=project.pk).update(
            contract_amount=Decimal("2500000.00"),
            currency="USD",
        )
        create_image(project, "projects/images/second.png", display_order=2)
        create_image(project, "projects/images/first.png", display_order=1, is_cover=True)

        response = self.client.get("/api/v1/projects/visible-project/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(set(response.data.keys()), DETAIL_PUBLIC_FIELDS)
        self.assertEqual(response.data["title"], "Visible Project")
        self.assertEqual(response.data["description"], "Project description")
        self.assertEqual(response.data["category"]["slug"], "road-projects")
        self.assertEqual(response.data["progress_percent"], "75.25")
        self.assertEqual(
            [image["display_order"] for image in response.data["images"]], [1, 2]
        )
        self.assertTrue(response.data["images"][0]["image"].startswith("http://testserver"))
        self.assertEqual(set(response.data["images"][0].keys()), IMAGE_PUBLIC_FIELDS)
        for field in EXCLUDED_FIELDS:
            self.assertNotIn(field, response.data)

    def test_unpublished_project_returns_404(self):
        create_project(self.category, "Draft", "draft", published=False)

        response = self.client.get("/api/v1/projects/draft/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_project_in_inactive_category_returns_404(self):
        create_project(self.inactive_category, "Hidden", "hidden-project")

        response = self.client.get("/api/v1/projects/hidden-project/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_missing_project_returns_404(self):
        response = self.client.get("/api/v1/projects/missing-project/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_project_without_images_returns_empty_gallery(self):
        create_project(self.category, "No Images", "no-images")

        response = self.client.get("/api/v1/projects/no-images/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["images"], [])
        self.assertIsNone(response.data["cover_image"])

    def test_public_write_methods_return_405(self):
        create_project(self.category, "Visible", "visible-project")

        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)(
                "/api/v1/projects/visible-project/", {}
            )
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )


@override_settings(REST_FRAMEWORK=NO_THROTTLE_SETTINGS)
class ProjectQueryOptimizationApiTests(ProjectApiTestCase):
    def setUp(self):
        self.category = create_category("Road Projects", "road-projects")

    def test_list_query_count_does_not_grow_with_projects_or_images(self):
        first_project = create_project(self.category, "First", "first")
        create_image(first_project, "projects/images/first.png", 1)

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/projects/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 7):
            project = create_project(self.category, f"Project {index}", f"project-{index}")
            create_image(project, f"projects/images/{index}-a.png", 1)
            create_image(project, f"projects/images/{index}-b.png", 2)

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/projects/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)

    def test_detail_query_count_does_not_grow_with_images(self):
        project = create_project(self.category, "Project", "project")
        create_image(project, "projects/images/first.png", 1)

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/projects/project/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 12):
            create_image(project, f"projects/images/{index}.png", index)

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/projects/project/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)
        self.assertEqual(len(second_response.data["images"]), 11)


@override_settings(REST_FRAMEWORK=NO_THROTTLE_SETTINGS)
class ProjectApiUrlTests(ProjectApiTestCase):
    def test_project_routes_reverse_to_expected_paths(self):
        self.assertEqual(
            reverse("projects_api:project-category-list"),
            "/api/v1/project-categories/",
        )
        self.assertEqual(reverse("projects_api:project-list"), "/api/v1/projects/")
        self.assertEqual(
            reverse("projects_api:project-detail", kwargs={"slug": "road-project"}),
            "/api/v1/projects/road-project/",
        )

    def test_existing_and_project_endpoints_resolve(self):
        paths = [
            "/api/health/",
            "/api/v1/site-profile/",
            "/api/v1/navigation/main/",
            "/api/v1/pages/about-us/",
            "/api/v1/core-values/",
            "/api/v1/awards/",
            "/api/v1/sister-companies/",
            "/api/v1/project-categories/",
            "/api/v1/projects/",
            "/api/v1/projects/road-project/",
        ]

        for path in paths:
            with self.subTest(path=path):
                self.assertIsNotNone(resolve(path).func)
