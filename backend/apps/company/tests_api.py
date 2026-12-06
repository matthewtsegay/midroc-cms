from datetime import date

from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import resolve, reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.company.models import Award, CoreValue, SisterCompany, SisterCompanySection


def create_core_value(title, slug, display_order=0, is_active=True):
    return CoreValue.objects.create(
        title=title,
        slug=slug,
        description=f"{title} description",
        icon=f"{slug}-icon",
        display_order=display_order,
        is_active=is_active,
    )


def create_award(title, display_order=0, award_date=None, is_published=True, image=None):
    award = Award.objects.create(
        title=title,
        issuing_organization="Midroc",
        description=f"{title} description",
        award_date=award_date,
        display_order=display_order,
        is_published=is_published,
    )
    if image:
        Award.objects.filter(pk=award.pk).update(image=image)
    return award


def create_company(
    name,
    slug,
    display_order=0,
    is_active=True,
    logo=None,
    banner_image=None,
):
    company = SisterCompany.objects.create(
        name=name,
        slug=slug,
        description=f"{name} description",
        website_url=f"https://{slug}.example.com",
        seo_title=f"{name} SEO title",
        seo_description=f"{name} SEO description",
        display_order=display_order,
        is_active=is_active,
    )
    updates = {}
    if logo:
        updates["logo"] = logo
    if banner_image:
        updates["banner_image"] = banner_image
    if updates:
        SisterCompany.objects.filter(pk=company.pk).update(**updates)
    return company


def create_section(company, heading, display_order=0, is_active=True, image=None):
    section = SisterCompanySection.objects.create(
        sister_company=company,
        heading=heading,
        body=f"{heading} body",
        image_alt=f"{heading} alt",
        layout_type=SisterCompanySection.LayoutType.FULL_WIDTH,
        display_order=display_order,
        is_active=is_active,
    )
    if image:
        SisterCompanySection.objects.filter(pk=section.pk).update(image=image)
    return section


class CoreValueApiTests(APITestCase):
    def test_anonymous_get_returns_active_values_with_public_fields(self):
        create_core_value("Integrity", "integrity", display_order=2)
        create_core_value("Innovation", "innovation", display_order=1)

        response = self.client.get("/api/v1/core-values/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)
        self.assertEqual(
            set(response.data["results"][0].keys()),
            {"title", "slug", "description", "icon", "display_order"},
        )
        self.assertEqual(response.data["results"][0]["title"], "Innovation")
        self.assertEqual(response.data["results"][0]["icon"], "innovation-icon")
        self.assertNotIn("is_active", response.data["results"][0])

    def test_inactive_values_are_omitted(self):
        create_core_value("Active", "active")
        create_core_value("Hidden", "hidden", is_active=False)

        response = self.client.get("/api/v1/core-values/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["slug"], "active")

    def test_values_are_ordered_by_display_order_then_pk(self):
        create_core_value("Third", "third", display_order=2)
        earlier = create_core_value("First", "first", display_order=0)
        later = create_core_value("Second", "second", display_order=0)

        response = self.client.get("/api/v1/core-values/")

        self.assertEqual(
            [item["slug"] for item in response.data["results"]],
            [earlier.slug, later.slug, "third"],
        )

    def test_pagination_works(self):
        for index in range(13):
            create_core_value(f"Value {index}", f"value-{index}", display_order=index)

        first_page = self.client.get("/api/v1/core-values/")
        second_page = self.client.get("/api/v1/core-values/?page=2")
        sized_page = self.client.get("/api/v1/core-values/?page_size=2")

        self.assertEqual(first_page.status_code, status.HTTP_200_OK)
        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(second_page.status_code, status.HTTP_200_OK)
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertIsNone(second_page.data["next"])
        self.assertEqual(len(sized_page.data["results"]), 2)

    def test_public_write_methods_return_405(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/core-values/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )


class AwardApiTests(APITestCase):
    def test_published_awards_are_returned_with_public_fields(self):
        create_award(
            "Best Employer",
            award_date=date(2026, 5, 10),
            image="company/awards/best-employer.png",
        )

        response = self.client.get("/api/v1/awards/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        award = response.data["results"][0]
        self.assertEqual(
            set(award.keys()),
            {
                "title",
                "issuing_organization",
                "description",
                "award_date",
                "image",
                "display_order",
            },
        )
        self.assertEqual(award["award_date"], "2026-05-10")
        self.assertTrue(award["image"].startswith("http://testserver"))
        self.assertTrue(award["image"].endswith("company/awards/best-employer.png"))
        self.assertNotIn("is_published", award)

    def test_unpublished_awards_are_omitted(self):
        create_award("Published", award_date=date(2026, 1, 1))
        create_award("Hidden", award_date=date(2026, 2, 1), is_published=False)

        response = self.client.get("/api/v1/awards/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["title"], "Published")

    def test_year_filter_returns_matching_awards_only(self):
        create_award("2025 Award", award_date=date(2025, 6, 1))
        create_award("2026 Award", award_date=date(2026, 6, 1))
        create_award("No Date", award_date=None)

        response = self.client.get("/api/v1/awards/?year=2026")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["title"], "2026 Award")

    def test_null_award_dates_are_handled_correctly(self):
        create_award("Dated", award_date=date(2026, 6, 1))
        create_award("Undated", award_date=None)

        unfiltered = self.client.get("/api/v1/awards/")
        filtered = self.client.get("/api/v1/awards/?year=2026")

        self.assertEqual(unfiltered.status_code, status.HTTP_200_OK)
        self.assertEqual(unfiltered.data["count"], 2)
        self.assertEqual(filtered.status_code, status.HTTP_200_OK)
        self.assertEqual(filtered.data["count"], 1)
        self.assertEqual(filtered.data["results"][0]["title"], "Dated")

    def test_invalid_year_returns_400_field_error(self):
        for invalid_year in ("", "abcd", "26", "0000", "202a"):
            response = self.client.get(f"/api/v1/awards/?year={invalid_year}")
            self.assertEqual(
                response.status_code,
                status.HTTP_400_BAD_REQUEST,
                msg=f"year={invalid_year!r} should be rejected",
            )
            self.assertIn("year", response.data)
            self.assertEqual(
                str(response.data["year"]), "Must be a valid four-digit year."
            )

    def test_awards_are_ordered_by_display_order_then_pk(self):
        create_award("Third", display_order=2)
        first = create_award("First", display_order=0)
        second = create_award("Second", display_order=0)

        response = self.client.get("/api/v1/awards/")

        self.assertEqual(
            [item["title"] for item in response.data["results"]],
            [first.title, second.title, "Third"],
        )

    def test_pagination_works(self):
        for index in range(13):
            create_award(
                f"Award {index}",
                display_order=index,
                award_date=date(2026, 1, 1),
            )

        first_page = self.client.get("/api/v1/awards/")
        second_page = self.client.get("/api/v1/awards/?page=2")

        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertEqual(second_page.status_code, status.HTTP_200_OK)

    def test_public_write_methods_return_405(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/awards/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )


class SisterCompanyListApiTests(APITestCase):
    def test_active_companies_are_returned_with_public_fields(self):
        create_company(
            "Dembel City Center",
            "dembel-city-center",
            logo="company/sister-companies/dembel.png",
        )
        create_company("Hidden Company", "hidden-company", is_active=False)

        response = self.client.get("/api/v1/sister-companies/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        company = response.data["results"][0]
        self.assertEqual(
            set(company.keys()),
            {
                "name",
                "slug",
                "description",
                "logo",
                "website_url",
                "display_order",
            },
        )
        self.assertEqual(company["slug"], "dembel-city-center")
        self.assertTrue(company["logo"].startswith("http://testserver"))
        self.assertTrue(company["logo"].endswith("company/sister-companies/dembel.png"))
        self.assertNotIn("sections", company)
        self.assertNotIn("is_active", company)
        self.assertNotIn("banner_image", company)
        self.assertNotIn("seo_title", company)

    def test_companies_are_ordered_by_display_order_then_pk(self):
        create_company("Third", "third", display_order=2)
        first = create_company("First", "first", display_order=0)
        second = create_company("Second", "second", display_order=0)

        response = self.client.get("/api/v1/sister-companies/")

        self.assertEqual(
            [item["slug"] for item in response.data["results"]],
            [first.slug, second.slug, "third"],
        )

    def test_list_does_not_query_nested_sections(self):
        company = create_company("Detailed", "detailed")
        create_section(company, "Overview", 1)
        create_section(company, "Projects", 2)

        with CaptureQueriesContext(connection) as context:
            response = self.client.get("/api/v1/sister-companies/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn("sections", response.data["results"][0])
        section_queries = [
            query["sql"]
            for query in context
            if "company_sistercompanysection" in query["sql"].lower()
        ]
        self.assertEqual(section_queries, [])

    def test_pagination_works(self):
        for index in range(13):
            create_company(f"Company {index}", f"company-{index}", display_order=index)

        first_page = self.client.get("/api/v1/sister-companies/")
        second_page = self.client.get("/api/v1/sister-companies/?page=2")

        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(second_page.status_code, status.HTTP_200_OK)
        self.assertEqual(len(second_page.data["results"]), 1)

    def test_public_write_methods_return_405(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/sister-companies/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )


class SisterCompanyDetailApiTests(APITestCase):
    def test_anonymous_get_returns_active_company_with_nested_details(self):
        company = create_company(
            "Dembel City Center",
            "dembel-city-center",
            logo="company/sister-companies/dembel.png",
            banner_image="company/sister-companies/banners/dembel.jpg",
        )
        create_section(
            company,
            "Overview",
            1,
            image="company/sister-companies/sections/overview.png",
        )

        response = self.client.get("/api/v1/sister-companies/dembel-city-center/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            set(response.data.keys()),
            {
                "name",
                "slug",
                "description",
                "logo",
                "banner_image",
                "website_url",
                "seo_title",
                "seo_description",
                "display_order",
                "sections",
            },
        )
        self.assertEqual(response.data["name"], "Dembel City Center")
        self.assertEqual(response.data["seo_title"], "Dembel City Center SEO title")
        self.assertTrue(response.data["logo"].startswith("http://testserver"))
        self.assertTrue(response.data["banner_image"].startswith("http://testserver"))

        section = response.data["sections"][0]
        self.assertEqual(
            set(section.keys()),
            {"heading", "body", "image", "image_alt", "layout_type", "display_order"},
        )
        self.assertEqual(section["heading"], "Overview")
        self.assertEqual(section["layout_type"], "FULL_WIDTH")
        self.assertTrue(section["image"].startswith("http://testserver"))

    def test_inactive_and_missing_companies_return_404(self):
        create_company("Hidden Company", "hidden-company", is_active=False)

        inactive = self.client.get("/api/v1/sister-companies/hidden-company/")
        missing = self.client.get("/api/v1/sister-companies/missing-company/")

        self.assertEqual(inactive.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(missing.status_code, status.HTTP_404_NOT_FOUND)

    def test_only_active_sections_are_returned(self):
        company = create_company("Active Company", "active-company")
        create_section(company, "Visible", 1)
        create_section(company, "Hidden", 2, is_active=False)

        response = self.client.get("/api/v1/sister-companies/active-company/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [section["heading"] for section in response.data["sections"]],
            ["Visible"],
        )

    def test_sections_are_ordered_by_display_order_then_pk(self):
        company = create_company("Active Company", "active-company")
        first = create_section(company, "First", 0)
        earlier_same_order = create_section(company, "Earlier", 1)
        later_same_order = create_section(company, "Later", 1)

        response = self.client.get("/api/v1/sister-companies/active-company/")

        self.assertEqual(
            [section["heading"] for section in response.data["sections"]],
            [first.heading, earlier_same_order.heading, later_same_order.heading],
        )

    def test_active_company_without_sections_returns_empty_sections(self):
        create_company("Empty Company", "empty-company")

        response = self.client.get("/api/v1/sister-companies/empty-company/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["sections"], [])

    def test_internal_fields_are_not_exposed(self):
        company = create_company("Active Company", "active-company")
        create_section(company, "Visible", 1)

        response = self.client.get("/api/v1/sister-companies/active-company/")

        for field in (
            "id",
            "is_active",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
            "sister_company",
        ):
            self.assertNotIn(field, response.data)
            self.assertNotIn(field, response.data["sections"][0])

    def test_public_write_methods_return_405(self):
        create_company("Active Company", "active-company")

        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)(
                "/api/v1/sister-companies/active-company/", {}
            )
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

    def test_detail_query_count_does_not_grow_with_each_section(self):
        company = create_company("Active Company", "active-company")
        create_section(company, "Section 1", 1)

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/sister-companies/active-company/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 12):
            create_section(company, f"Section {index}", index)

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/sister-companies/active-company/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)
        self.assertEqual(len(second_response.data["sections"]), 11)


class CompanyApiUrlTests(APITestCase):
    def test_company_routes_reverse_to_expected_paths(self):
        self.assertEqual(
            reverse("company_api:core-values-list"), "/api/v1/core-values/"
        )
        self.assertEqual(reverse("company_api:award-list"), "/api/v1/awards/")
        self.assertEqual(
            reverse("company_api:sister-company-list"), "/api/v1/sister-companies/"
        )
        self.assertEqual(
            reverse(
                "company_api:sister-company-detail",
                kwargs={"slug": "dembel-city-center"},
            ),
            "/api/v1/sister-companies/dembel-city-center/",
        )

    def test_existing_and_company_endpoints_resolve(self):
        paths = [
            "/api/health/",
            "/api/v1/site-profile/",
            "/api/v1/navigation/main/",
            "/api/v1/pages/about-us/",
            "/api/v1/core-values/",
            "/api/v1/awards/",
            "/api/v1/sister-companies/",
            "/api/v1/sister-companies/dembel-city-center/",
        ]

        for path in paths:
            with self.subTest(path=path):
                self.assertIsNotNone(resolve(path).func)
