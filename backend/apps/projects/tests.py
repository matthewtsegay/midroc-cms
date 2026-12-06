from decimal import Decimal

from django.core.exceptions import ValidationError
from django.test import TestCase

from apps.projects.admin import ProjectAdminForm
from apps.projects.models import Project, ProjectCategory, ProjectImage


class ProjectAdminFormTests(TestCase):
    def test_publishing_controls_explain_project_visibility(self):
        form = ProjectAdminForm()

        self.assertEqual(form.fields["is_published"].label, "Published")
        self.assertIn("public projects page", form.fields["is_published"].help_text)
        self.assertEqual(
            form.fields["is_featured"].label,
            "Featured on homepage",
        )
        self.assertIn(
            "homepage Featured Projects",
            form.fields["is_featured"].help_text,
        )


class ProjectTests(TestCase):
    def setUp(self):
        self.cat = ProjectCategory.objects.create(name="Roads", slug="roads")

    def test_create_project(self):
        p = Project.objects.create(
            category=self.cat,
            title="P1",
            slug="p1",
            description="Desc",
            status=Project.Status.ONGOING,
        )
        self.assertEqual(p.category, self.cat)

    def test_progress_range(self):
        p = Project(
            category=self.cat,
            title="P2",
            slug="p2",
            description="Desc",
            status=Project.Status.PLANNED,
            progress_percent=Decimal("101.00"),
        )
        with self.assertRaises(ValidationError):
            p.full_clean()

    def test_category_protect_on_delete(self):
        p = Project.objects.create(
            category=self.cat,
            title="P3",
            slug="p3",
            description="Desc",
            status=Project.Status.PLANNED,
        )
        with self.assertRaises(Exception):
            self.cat.delete()


class ProjectImageTests(TestCase):
    def setUp(self):
        self.cat = ProjectCategory.objects.create(name="Buildings", slug="buildings")
        self.proj = Project.objects.create(
            category=self.cat,
            title="B1",
            slug="b1",
            description="Desc",
            status=Project.Status.COMPLETED,
        )

    def test_single_cover_constraint(self):
        ProjectImage.objects.create(project=self.proj, image="projects/images/a.png", alt_text="a", is_cover=True)
        img2 = ProjectImage(project=self.proj, image="projects/images/b.png", alt_text="b", is_cover=True)
        with self.assertRaises(Exception):
            img2.save()
