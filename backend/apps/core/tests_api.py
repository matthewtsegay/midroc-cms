from django.urls import Resolver404, resolve, reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.core.models import NavigationItem, NavigationMenu, SiteProfile
from apps.pages.models import ContentPage


def find_navigation_item(items, title):
    for item in items:
        if item["title"] == title:
            return item
        nested_item = find_navigation_item(item["children"], title)
        if nested_item is not None:
            return nested_item
    return None


class SiteProfileApiTests(APITestCase):
    def setUp(self):
        self.profile = SiteProfile.objects.create(
            company_name="Midroc",
            tagline="Building tomorrow",
            short_description="Corporate profile",
            copyright_text="2026 Midroc",
        )
        SiteProfile.objects.filter(pk=self.profile.pk).update(
            logo="core/site/logo.png",
            favicon="core/site/favicon.ico",
        )
        self.profile.refresh_from_db()

    def test_anonymous_get_returns_expected_fields(self):
        response = self.client.get("/api/v1/site-profile/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            set(response.data.keys()),
            {
                "company_name",
                "tagline",
                "short_description",
                "logo",
                "favicon",
                "copyright_text",
                "updated_at",
            },
        )
        self.assertEqual(response.data["company_name"], "Midroc")
        self.assertEqual(response.data["tagline"], "Building tomorrow")
        self.assertEqual(response.data["short_description"], "Corporate profile")
        self.assertEqual(response.data["copyright_text"], "2026 Midroc")
        self.assertNotIn("id", response.data)

    def test_media_fields_are_absolute_urls(self):
        response = self.client.get("/api/v1/site-profile/")

        self.assertTrue(response.data["logo"].startswith("http://testserver"))
        self.assertTrue(response.data["logo"].endswith("core/site/logo.png"))
        self.assertTrue(response.data["favicon"].startswith("http://testserver"))
        self.assertTrue(response.data["favicon"].endswith("core/site/favicon.ico"))

    def test_missing_profile_returns_404(self):
        SiteProfile.objects.all().delete()

        response = self.client.get("/api/v1/site-profile/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_public_write_is_not_allowed(self):
        response = self.client.post("/api/v1/site-profile/", {})

        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class NavigationApiTests(APITestCase):
    def setUp(self):
        self.menu = NavigationMenu.objects.create(
            name="Main Navigation",
            code="main",
            is_active=True,
        )

    def create_item(self, title, link_type, **kwargs):
        return NavigationItem.objects.create(
            menu=self.menu,
            title=title,
            link_type=link_type,
            **kwargs,
        )

    def create_unvalidated_item(self, title, link_type, **kwargs):
        return NavigationItem.objects.bulk_create(
            [
                NavigationItem(
                    menu=self.menu,
                    title=title,
                    link_type=link_type,
                    **kwargs,
                )
            ]
        )[0]

    def create_page(self, title, slug, published=True):
        return ContentPage.objects.create(
            title=title,
            slug=slug,
            status=(
                ContentPage.Status.PUBLISHED
                if published
                else ContentPage.Status.DRAFT
            ),
        )

    def get_navigation(self, code="main"):
        response = self.client.get(f"/api/v1/navigation/{code}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data

    def test_anonymous_get_returns_active_menu(self):
        data = self.get_navigation()

        self.assertEqual(data["code"], "main")
        self.assertEqual(data["name"], "Main Navigation")
        self.assertEqual(data["items"], [])

    def test_inactive_menu_returns_404(self):
        NavigationMenu.objects.filter(pk=self.menu.pk).update(is_active=False)

        response = self.client.get("/api/v1/navigation/main/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_unknown_menu_returns_404(self):
        response = self.client.get("/api/v1/navigation/missing/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_root_items_are_ordered(self):
        self.create_item("Second", NavigationItem.LinkType.NONE, display_order=2)
        self.create_item("First", NavigationItem.LinkType.NONE, display_order=1)

        items = self.get_navigation()["items"]

        self.assertEqual([item["title"] for item in items], ["First", "Second"])

    def test_nested_children_are_returned_and_ordered(self):
        root = self.create_item("Root", NavigationItem.LinkType.NONE)
        self.create_item(
            "Second child",
            NavigationItem.LinkType.NONE,
            parent=root,
            display_order=2,
        )
        self.create_item(
            "First child",
            NavigationItem.LinkType.NONE,
            parent=root,
            display_order=1,
        )

        root_data = self.get_navigation()["items"][0]

        self.assertEqual(
            [child["title"] for child in root_data["children"]],
            ["First child", "Second child"],
        )

    def test_inactive_items_and_descendants_are_omitted(self):
        self.create_item("Inactive root", NavigationItem.LinkType.NONE, is_active=False)
        active_root = self.create_item("Active root", NavigationItem.LinkType.NONE)
        inactive_child = self.create_item(
            "Inactive child",
            NavigationItem.LinkType.NONE,
            parent=active_root,
            is_active=False,
        )
        self.create_item(
            "Hidden grandchild",
            NavigationItem.LinkType.NONE,
            parent=inactive_child,
        )

        items = self.get_navigation()["items"]

        self.assertEqual([item["title"] for item in items], ["Active root"])
        self.assertEqual(items[0]["children"], [])
        self.assertIsNone(find_navigation_item(items, "Hidden grandchild"))

    def test_page_items_require_published_pages(self):
        published_page = self.create_page("About Us", "about-us")
        draft_page = self.create_page("Draft Page", "draft-page", published=False)
        self.create_item(
            "Published",
            NavigationItem.LinkType.PAGE,
            page=published_page,
        )
        self.create_item(
            "Draft",
            NavigationItem.LinkType.PAGE,
            page=draft_page,
        )

        items = self.get_navigation()["items"]
        published_item = find_navigation_item(items, "Published")
        draft_item = find_navigation_item(items, "Draft")

        self.assertIsNotNone(published_item)
        self.assertEqual(published_item["page_slug"], "about-us")
        self.assertEqual(published_item["href"], "/pages/about-us")
        self.assertIsNone(draft_item)

    def test_internal_paths_are_normalized(self):
        self.create_item(
            "Careers",
            NavigationItem.LinkType.INTERNAL,
            url="/careers",
        )
        self.create_item(
            "About",
            NavigationItem.LinkType.INTERNAL,
            url="/pages/about-us",
        )
        self.create_item(
            "Projects",
            NavigationItem.LinkType.INTERNAL,
            url="projects",
        )
        self.create_item(
            "Relative",
            NavigationItem.LinkType.INTERNAL,
            url="news/events/?utm=1#section",
        )
        self.create_item(
            "Root",
            NavigationItem.LinkType.INTERNAL,
            url="/",
        )
        self.create_item(
            "Fragment",
            NavigationItem.LinkType.INTERNAL,
            url="#section",
        )

        items = self.get_navigation()["items"]

        self.assertEqual(find_navigation_item(items, "Careers")["href"], "/careers")
        self.assertEqual(
            find_navigation_item(items, "About")["href"],
            "/pages/about-us",
        )
        self.assertEqual(find_navigation_item(items, "Projects")["href"], "/projects")
        self.assertEqual(
            find_navigation_item(items, "Relative")["href"],
            "/news/events?utm=1#section",
        )
        self.assertEqual(find_navigation_item(items, "Root")["href"], "/")
        self.assertEqual(find_navigation_item(items, "Fragment")["href"], "/#section")

    def test_unsafe_internal_urls_are_omitted(self):
        unsafe_urls = {
            "Protocol relative": "//evil.example.com",
            "JavaScript": "javascript:alert(1)",
            "Data": "data:text/html,hello",
            "External scheme": "http://example.com",
            "Backslash": "\\\\evil.example.com",
            "Encoded protocol relative": "%2F%2Fevil.example.com",
        }
        for title, url in unsafe_urls.items():
            self.create_unvalidated_item(
                title,
                NavigationItem.LinkType.INTERNAL,
                url=url,
            )

        items = self.get_navigation()["items"]

        self.assertEqual(items, [])

    def test_external_http_and_https_links_are_accepted(self):
        self.create_item(
            "HTTP",
            NavigationItem.LinkType.EXTERNAL,
            url="http://example.com",
        )
        self.create_item(
            "HTTPS",
            NavigationItem.LinkType.EXTERNAL,
            url="https://example.com/path?x=1#top",
        )
        self.create_unvalidated_item(
            "FTP",
            NavigationItem.LinkType.EXTERNAL,
            url="ftp://example.com",
        )

        items = self.get_navigation()["items"]
        http_item = find_navigation_item(items, "HTTP")
        https_item = find_navigation_item(items, "HTTPS")

        self.assertEqual(http_item["href"], "http://example.com")
        self.assertEqual(https_item["href"], "https://example.com/path?x=1#top")
        self.assertIsNone(find_navigation_item(items, "FTP"))
        self.assertNotIn("page_slug", http_item)

    def test_none_items_have_null_destination(self):
        self.create_item("Group", NavigationItem.LinkType.NONE)

        item = self.get_navigation()["items"][0]

        self.assertIsNone(item["href"])
        self.assertIsNone(item["page_slug"])
        self.assertEqual(item["children"], [])

    def test_navigation_depth_is_limited_to_three_levels(self):
        level_one = self.create_item("Level one", NavigationItem.LinkType.NONE)
        level_two = self.create_item(
            "Level two",
            NavigationItem.LinkType.NONE,
            parent=level_one,
        )
        level_three = self.create_item(
            "Level three",
            NavigationItem.LinkType.NONE,
            parent=level_two,
        )
        self.create_unvalidated_item(
            "Level four",
            NavigationItem.LinkType.NONE,
            parent=level_three,
        )

        items = self.get_navigation()["items"]

        self.assertEqual(items[0]["title"], "Level one")
        self.assertEqual(items[0]["children"][0]["title"], "Level two")
        self.assertEqual(items[0]["children"][0]["children"][0]["title"], "Level three")
        self.assertIsNone(find_navigation_item(items, "Level four"))


class ApiUrlTests(APITestCase):
    def test_health_route_works_without_duplicate_route(self):
        response = self.client.get("/api/health/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.json(),
            {
                "status": "success",
                "message": "Organization Website API is running",
            },
        )
        self.assertEqual(reverse("health"), "/api/health/")
        self.assertEqual(resolve("/api/health/").url_name, "health")
        with self.assertRaises(Resolver404):
            resolve("/api/health/health/")

    def test_health_post_returns_405(self):
        response = self.client.post("/api/health/", {})

        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    def test_core_api_routes_resolve(self):
        self.assertEqual(reverse("core_api:site-profile"), "/api/v1/site-profile/")
        self.assertEqual(
            reverse("core_api:navigation", kwargs={"code": "main"}),
            "/api/v1/navigation/main/",
        )
        self.assertEqual(
            self.client.get("/api/v1/site-profile/").status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.get("/api/v1/navigation/main/").status_code,
            status.HTTP_404_NOT_FOUND,
        )
