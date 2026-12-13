from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIRequestFactory, APITestCase

from apps.pages.api.serializers import HomeAboutTeaserSerializer
from apps.pages.models import ContentPage, ContentSection


class ContentPageDetailApiTests(APITestCase):
    def create_page(self, title="About Us", slug="about-us", published=True, banner=None):
        page = ContentPage.objects.create(
            title=title,
            slug=slug,
            introduction="Company introduction",
            seo_title="About Midroc",
            seo_description="Company overview",
            status=(
                ContentPage.Status.PUBLISHED
                if published
                else ContentPage.Status.DRAFT
            ),
        )
        if banner:
            ContentPage.objects.filter(pk=page.pk).update(banner_image=banner)
        return page

    def create_section(
        self,
        page,
        heading,
        display_order,
        is_active=True,
        image=None,
    ):
        section = ContentSection.objects.create(
            page=page,
            heading=heading,
            body=f"{heading} body",
            image_alt=f"{heading} alt",
            layout_type=ContentSection.LayoutType.FULL_WIDTH,
            display_order=display_order,
            is_active=is_active,
        )
        if image:
            ContentSection.objects.filter(pk=section.pk).update(image=image)
        return section

    def get_page(self, slug="about-us"):
        return self.client.get(f"/api/v1/pages/{slug}/")

    def test_anonymous_get_returns_published_page_with_sections(self):
        page = self.create_page(banner="pages/banners/about.jpg")
        self.create_section(
            page,
            "History",
            1,
            image="pages/sections/history.png",
        )

        response = self.get_page()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            set(response.data.keys()),
            {
                "title",
                "slug",
                "introduction",
                "banner_image",
                "seo_title",
                "seo_description",
                "published_at",
                "sections",
            },
        )
        self.assertEqual(response.data["title"], "About Us")
        self.assertEqual(response.data["slug"], "about-us")
        self.assertEqual(response.data["introduction"], "Company introduction")
        self.assertEqual(response.data["seo_title"], "About Midroc")
        self.assertEqual(response.data["seo_description"], "Company overview")
        self.assertIsNotNone(response.data["published_at"])

        section = response.data["sections"][0]
        self.assertEqual(
            set(section.keys()),
            {
                "heading",
                "body",
                "image",
                "image_alt",
                "images",
                "layout_type",
                "display_order",
            },
        )
        self.assertEqual(section["heading"], "History")
        self.assertEqual(section["body"], "History body")
        self.assertEqual(section["layout_type"], "FULL_WIDTH")
        self.assertTrue(section["image"].startswith("http://testserver"))
        self.assertTrue(section["image"].endswith("pages/sections/history.png"))
        self.assertEqual(len(section["images"]), 1)
        self.assertEqual(section["images"][0]["caption"], "")
        self.assertTrue(section["images"][0]["image"].endswith("pages/sections/history.png"))

    def test_draft_page_returns_404(self):
        self.create_page(published=False)

        response = self.get_page()

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_missing_page_returns_404(self):
        response = self.get_page("missing")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_published_page_without_sections_returns_empty_sections(self):
        self.create_page()

        response = self.get_page()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["sections"], [])

    def test_inactive_sections_are_excluded(self):
        page = self.create_page()
        self.create_section(page, "Visible", 1)
        self.create_section(page, "Hidden", 2, is_active=False)

        response = self.get_page()

        self.assertEqual(
            [section["heading"] for section in response.data["sections"]],
            ["Visible"],
        )

    def test_sections_are_ordered_by_display_order_then_pk(self):
        page = self.create_page()
        earlier_order = self.create_section(page, "First", 0)
        earlier_same_order = self.create_section(page, "Earlier", 1)
        later_same_order = self.create_section(page, "Later", 1)

        response = self.get_page()

        self.assertEqual(
            [section["heading"] for section in response.data["sections"]],
            [
                earlier_order.heading,
                earlier_same_order.heading,
                later_same_order.heading,
            ],
        )

    def test_internal_fields_are_not_exposed(self):
        page = self.create_page()
        self.create_section(page, "Visible", 1)

        response = self.get_page()

        for field in (
            "id",
            "created_by",
            "updated_by",
            "created_at",
            "updated_at",
            "status",
            "is_active",
            "page",
        ):
            self.assertNotIn(field, response.data)
            self.assertNotIn(field, response.data["sections"][0])

    def test_public_write_methods_are_rejected(self):
        self.create_page()

        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)(
                "/api/v1/pages/about-us/", {}, format="json"
            )
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

    def test_query_count_does_not_grow_with_each_section(self):
        page = self.create_page()
        self.create_section(page, "Section 1", 1)

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.get_page()
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 12):
            self.create_section(page, f"Section {index}", index)

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.get_page()
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(
            len(second_context) - len(first_context),
            1,
        )
        self.assertEqual(len(second_response.data["sections"]), 11)

    def test_pages_api_route_reverses_correctly(self):
        self.assertEqual(
            reverse("pages_api:page-detail", kwargs={"slug": "about-us"}),
            "/api/v1/pages/about-us/",
        )


class HomeAboutTeaserSerializerTests(APITestCase):
    def setUp(self):
        self.request = APIRequestFactory().get("/")

    def test_serializer_exposes_only_teaser_fields(self):
        page = ContentPage(
            title="About Us",
            slug="about-us",
            introduction="Company introduction",
            banner_image="pages/banners/about.jpg",
        )

        data = HomeAboutTeaserSerializer(
            page,
            context={"request": self.request},
        ).data

        self.assertEqual(
            set(data.keys()),
            {"title", "slug", "introduction", "banner_image", "href"},
        )
        self.assertEqual(data["title"], "About Us")
        self.assertEqual(data["slug"], "about-us")
        self.assertEqual(data["introduction"], "Company introduction")
        self.assertEqual(data["href"], "/pages/about-us")
        self.assertTrue(data["banner_image"].startswith("http://testserver"))
        self.assertTrue(data["banner_image"].endswith("pages/banners/about.jpg"))

    def test_missing_banner_image_serializes_as_none(self):
        page = ContentPage(
            title="About Us",
            slug="about-us",
            introduction="Company introduction",
        )

        data = HomeAboutTeaserSerializer(
            page,
            context={"request": self.request},
        ).data

        self.assertIsNone(data["banner_image"])
        self.assertEqual(data["href"], "/pages/about-us")
