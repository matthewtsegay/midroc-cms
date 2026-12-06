from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.test import TestCase

from apps.company.models import SisterCompany, SisterCompanySection


class SisterCompanySectionTests(TestCase):
    def setUp(self):
        self.company = SisterCompany.objects.create(name="Test Company", slug="test-company")

    def test_create_sister_company(self):
        self.assertEqual(self.company.name, "Test Company")
        self.assertEqual(str(self.company), "Test Company")

    def test_create_multiple_sections_for_one_company(self):
        first = SisterCompanySection.objects.create(
            sister_company=self.company,
            heading="Overview",
            body="About the company",
            layout_type=SisterCompanySection.LayoutType.FULL_WIDTH,
            display_order=1,
        )
        second = SisterCompanySection.objects.create(
            sister_company=self.company,
            heading="Projects",
            body="Company projects",
            layout_type=SisterCompanySection.LayoutType.IMAGE_LEFT,
            display_order=2,
        )
        self.assertEqual(list(self.company.sections.all()), [first, second])
        self.assertEqual(first.sister_company, self.company)

    def test_sections_ordered_by_display_order_and_pk(self):
        third = SisterCompanySection.objects.create(
            sister_company=self.company,
            heading="Third",
            body="Third body",
            layout_type=SisterCompanySection.LayoutType.TEXT_ONLY,
            display_order=3,
        )
        first = SisterCompanySection.objects.create(
            sister_company=self.company,
            heading="First",
            body="First body",
            layout_type=SisterCompanySection.LayoutType.TEXT_ONLY,
            display_order=1,
        )
        second = SisterCompanySection.objects.create(
            sister_company=self.company,
            heading="Second",
            body="Second body",
            layout_type=SisterCompanySection.LayoutType.TEXT_ONLY,
            display_order=2,
        )
        self.assertEqual(list(self.company.sections.all()), [first, second, third])

    def test_delete_sister_company_deletes_sections(self):
        SisterCompanySection.objects.create(
            sister_company=self.company,
            heading="Overview",
            body="About",
            layout_type=SisterCompanySection.LayoutType.FULL_WIDTH,
        )
        self.company.delete()
        self.assertEqual(SisterCompanySection.objects.count(), 0)

    def test_reject_empty_section_model_validation(self):
        section = SisterCompanySection(
            sister_company=self.company,
            heading="",
            body="",
            layout_type=SisterCompanySection.LayoutType.TEXT_ONLY,
        )
        with self.assertRaises(ValidationError):
            section.full_clean()

    def test_reject_empty_section_database_constraint(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            SisterCompanySection.objects.bulk_create(
                [
                    SisterCompanySection(
                        sister_company=self.company,
                        heading="",
                        body="",
                        layout_type=SisterCompanySection.LayoutType.TEXT_ONLY,
                    )
                ]
            )
