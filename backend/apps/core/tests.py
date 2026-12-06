from django.core.exceptions import ValidationError
from django.test import TestCase

from apps.core.admin import NavigationItemAdminForm, NavigationMenuAdminForm
from apps.core.models import HeroSlide, NavigationItem, NavigationMenu, SiteProfile
from apps.pages.models import ContentPage


class NavigationAdminFormTests(TestCase):
    def test_menu_code_explains_the_main_navigation_value(self):
        form = NavigationMenuAdminForm()

        self.assertEqual(form.fields["code"].label, "Menu code")
        self.assertIn("'main'", form.fields["code"].help_text)

    def test_navigation_item_form_explains_link_and_parent_rules(self):
        form = NavigationItemAdminForm()

        self.assertEqual(form.fields["parent"].label, "Parent item")
        self.assertIn("three levels", form.fields["parent"].help_text)
        self.assertIn("Internal", form.fields["link_type"].help_text)
        self.assertIn("External", form.fields["url"].help_text)


class SiteProfileTests(TestCase):
    def test_singleton_enforced(self):
        SiteProfile.objects.create(company_name="A")
        with self.assertRaises(ValidationError):
            SiteProfile(company_name="B").save()


class HeroSlideTests(TestCase):
    def test_button_label_and_url_must_be_together(self):
        slide = HeroSlide(
            heading="H",
            image_alt="Alt",
            image="core/hero/test.png",
            button_label="Go",
        )
        with self.assertRaises(ValidationError):
            slide.full_clean()


class NavigationTests(TestCase):
    def setUp(self):
        self.menu = NavigationMenu.objects.create(name="Main", code="main")
        self.page = ContentPage.objects.create(title="About", slug="about", status=ContentPage.Status.PUBLISHED)

    def test_internal_paths_can_be_saved_and_normalized(self):
        cases = {
            "/careers": "/careers",
            "/pages/about-us": "/pages/about-us",
            "/projects": "/projects",
            "careers": "/careers",
            "pages/about-us/?ref=nav#top": "/pages/about-us?ref=nav#top",
        }
        for raw_url, expected_url in cases.items():
            item = NavigationItem.objects.create(
                menu=self.menu,
                title=raw_url,
                link_type=NavigationItem.LinkType.INTERNAL,
                url=raw_url,
            )
            self.assertEqual(item.url, expected_url)
            item.refresh_from_db()
            self.assertEqual(item.url, expected_url)

    def test_external_http_and_https_urls_can_be_saved(self):
        for url in (
            "http://example.com",
            "https://example.com/path?x=1#top",
        ):
            item = NavigationItem.objects.create(
                menu=self.menu,
                title=url,
                link_type=NavigationItem.LinkType.EXTERNAL,
                url=url,
            )
            self.assertEqual(item.url, url)

    def test_internal_unsafe_urls_are_rejected(self):
        unsafe_urls = (
            "javascript:alert(1)",
            "data:text/html,hello",
            "//evil.example.com",
            "http://example.com",
            "https://example.com",
            "\\\\evil.example.com",
            "careers\n",
        )
        for url in unsafe_urls:
            item = NavigationItem(
                menu=self.menu,
                title="Unsafe internal",
                link_type=NavigationItem.LinkType.INTERNAL,
                url=url,
            )
            with self.assertRaises(ValidationError) as error:
                item.full_clean()
            self.assertIn("url", error.exception.message_dict)

    def test_external_unsafe_urls_are_rejected(self):
        unsafe_urls = (
            "javascript:alert(1)",
            "data:text/html,hello",
            "//example.com",
            "ftp://example.com",
            "/careers",
        )
        for url in unsafe_urls:
            item = NavigationItem(
                menu=self.menu,
                title="Unsafe external",
                link_type=NavigationItem.LinkType.EXTERNAL,
                url=url,
            )
            with self.assertRaises(ValidationError) as error:
                item.full_clean()
            self.assertIn("url", error.exception.message_dict)

    def test_page_rules_remain_valid(self):
        item = NavigationItem.objects.create(
            menu=self.menu,
            title="Page link",
            link_type=NavigationItem.LinkType.PAGE,
            page=self.page,
        )
        self.assertEqual(item.page, self.page)
        self.assertEqual(item.url, "")

        missing_page = NavigationItem(
            menu=self.menu,
            title="Missing page",
            link_type=NavigationItem.LinkType.PAGE,
        )
        with self.assertRaises(ValidationError) as error:
            missing_page.full_clean()
        self.assertIn("page", error.exception.message_dict)

        page_with_url = NavigationItem(
            menu=self.menu,
            title="Page with url",
            link_type=NavigationItem.LinkType.PAGE,
            page=self.page,
            url="/careers",
        )
        with self.assertRaises(ValidationError) as error:
            page_with_url.full_clean()
        self.assertIn("url", error.exception.message_dict)

    def test_none_rules_remain_valid(self):
        NavigationItem.objects.create(
            menu=self.menu,
            title="Group",
            link_type=NavigationItem.LinkType.NONE,
        )

        none_with_url = NavigationItem(
            menu=self.menu,
            title="Group with url",
            link_type=NavigationItem.LinkType.NONE,
            url="/careers",
        )
        with self.assertRaises(ValidationError) as error:
            none_with_url.full_clean()
        self.assertIn("url", error.exception.message_dict)

        none_with_page = NavigationItem(
            menu=self.menu,
            title="Group with page",
            link_type=NavigationItem.LinkType.NONE,
            page=self.page,
        )
        with self.assertRaises(ValidationError) as error:
            none_with_page.full_clean()
        self.assertIn("page", error.exception.message_dict)

    def test_create_root_and_child(self):
        root = NavigationItem.objects.create(
            menu=self.menu,
            title="About",
            link_type=NavigationItem.LinkType.PAGE,
            page=self.page,
        )
        child = NavigationItem.objects.create(
            menu=self.menu,
            parent=root,
            title="Team",
            link_type=NavigationItem.LinkType.NONE,
        )
        self.assertEqual(child.parent, root)

    def test_parent_must_be_same_menu(self):
        other_menu = NavigationMenu.objects.create(name="Footer", code="footer")
        root_other = NavigationItem.objects.create(
            menu=other_menu,
            title="X",
            link_type=NavigationItem.LinkType.NONE,
        )
        item = NavigationItem(
            menu=self.menu,
            parent=root_other,
            title="Bad",
            link_type=NavigationItem.LinkType.NONE,
        )
        with self.assertRaises(ValidationError):
            item.full_clean()

    def test_self_parent_rejected(self):
        item = NavigationItem.objects.create(
            menu=self.menu,
            title="Self",
            link_type=NavigationItem.LinkType.NONE,
        )
        item.parent = item
        with self.assertRaises(ValidationError):
            item.full_clean()

    def test_cycle_rejected(self):
        a = NavigationItem.objects.create(menu=self.menu, title="A", link_type=NavigationItem.LinkType.NONE)
        b = NavigationItem.objects.create(menu=self.menu, parent=a, title="B", link_type=NavigationItem.LinkType.NONE)
        a.parent = b
        with self.assertRaises(ValidationError):
            a.full_clean()

    def test_depth_limit_rejected(self):
        l1 = NavigationItem.objects.create(menu=self.menu, title="L1", link_type=NavigationItem.LinkType.NONE)
        l2 = NavigationItem.objects.create(menu=self.menu, parent=l1, title="L2", link_type=NavigationItem.LinkType.NONE)
        l3 = NavigationItem.objects.create(menu=self.menu, parent=l2, title="L3", link_type=NavigationItem.LinkType.NONE)
        l4 = NavigationItem(menu=self.menu, parent=l3, title="L4", link_type=NavigationItem.LinkType.NONE)
        with self.assertRaises(ValidationError):
            l4.full_clean()
