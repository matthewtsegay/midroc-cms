from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from apps.pages.models import ContentPage, ContentSection


class ContentPageAdminWorkflowTests(TestCase):
    def setUp(self):
        self.admin_user = get_user_model().objects.create_superuser(
            username="content-admin",
            email="content-admin@example.com",
            password="test-password",
        )
        self.client.force_login(self.admin_user)

    def admin_page_data(self, *, status, title="About Us", slug="about-us"):
        return {
            "title": title,
            "slug": slug,
            "status": status,
            "introduction": "Company introduction",
            "seo_title": "About Us",
            "seo_description": "Company information",
            "_save": "Save",
            "sections-TOTAL_FORMS": "0",
            "sections-INITIAL_FORMS": "0",
            "sections-MIN_NUM_FORMS": "0",
            "sections-MAX_NUM_FORMS": "1000",
        }

    def test_admin_add_form_opens_and_saves_unpublished_page(self):
        add_url = reverse("admin:pages_contentpage_add")

        self.assertEqual(self.client.get(add_url).status_code, 200)

        response = self.client.post(
            add_url,
            self.admin_page_data(status=ContentPage.Status.DRAFT),
        )

        self.assertEqual(response.status_code, 302)
        page = ContentPage.objects.get(slug="about-us")
        self.assertEqual(page.status, ContentPage.Status.DRAFT)
        self.assertIsNone(page.published_at)
        self.assertEqual(
            self.client.get("/api/v1/pages/about-us/").status_code,
            404,
        )

    def test_admin_edits_and_publishes_page_with_managed_timestamp(self):
        add_response = self.client.post(
            reverse("admin:pages_contentpage_add"),
            self.admin_page_data(status=ContentPage.Status.DRAFT),
        )
        self.assertEqual(add_response.status_code, 302)
        page = ContentPage.objects.get(slug="about-us")
        change_url = reverse(
            "admin:pages_contentpage_change",
            args=(page.pk,),
        )

        edit_response = self.client.post(
            change_url,
            self.admin_page_data(
                status=ContentPage.Status.DRAFT,
                title="About Our Company",
            ),
        )
        self.assertEqual(edit_response.status_code, 302)

        before_publish = timezone.now()
        publish_response = self.client.post(
            change_url,
            self.admin_page_data(
                status=ContentPage.Status.PUBLISHED,
                title="About Our Company",
            ),
        )
        after_publish = timezone.now()

        self.assertEqual(publish_response.status_code, 302)
        page.refresh_from_db()
        self.assertEqual(page.status, ContentPage.Status.PUBLISHED)
        self.assertIsNotNone(page.published_at)
        self.assertLessEqual(before_publish, page.published_at)
        self.assertLessEqual(page.published_at, after_publish)

        published_at = page.published_at
        edit_response = self.client.post(
            change_url,
            self.admin_page_data(
                status=ContentPage.Status.PUBLISHED,
                title="About Midroc",
            ),
        )
        self.assertEqual(edit_response.status_code, 302)
        page.refresh_from_db()
        self.assertEqual(page.title, "About Midroc")
        self.assertEqual(page.published_at, published_at)

        response = self.client.get("/api/v1/pages/about-us/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["title"], "About Midroc")
        self.assertIsNotNone(response.data["published_at"])


class ContentPageTests(TestCase):
    def test_unique_slug(self):
        ContentPage.objects.create(title="A", slug="a")
        with self.assertRaises(Exception):
            ContentPage.objects.create(title="B", slug="a")

    def test_sections_ordered_by_page(self):
        page = ContentPage.objects.create(title="Home", slug="home")
        s2 = ContentSection.objects.create(page=page, layout_type=ContentSection.LayoutType.TEXT_ONLY, display_order=2)
        s1 = ContentSection.objects.create(page=page, layout_type=ContentSection.LayoutType.TEXT_ONLY, display_order=1)
        sections = list(page.sections.all())
        self.assertEqual(sections, [s1, s2])
