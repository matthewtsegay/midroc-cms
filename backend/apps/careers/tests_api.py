from datetime import date, datetime, timedelta, timezone
from tempfile import TemporaryDirectory

from django.core.files.storage import FileSystemStorage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import resolve, reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework.throttling import SimpleRateThrottle

from apps.careers.models import JobApplication, JobOpening

LIST_PUBLIC_FIELDS = {
    "title",
    "slug",
    "department",
    "employment_type",
    "location",
    "summary",
    "closing_date",
    "published_at",
}

DETAIL_PUBLIC_FIELDS = LIST_PUBLIC_FIELDS | {"description", "requirements"}

EXCLUDED_FIELDS = {
    "id",
    "status",
    "created_by",
    "created_at",
    "updated_by",
    "updated_at",
    "responsibilities",
    "application_email",
    "application_url",
}


def aware_datetime(year, month, day, hour=12, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)


def create_job(
    title,
    slug,
    *,
    status_value=JobOpening.Status.OPEN,
    department="Engineering",
    employment_type=JobOpening.EmploymentType.FULL_TIME,
    location="Addis Ababa",
    description=None,
    requirements=None,
    closing_date=None,
    published_at=None,
    created_at=None,
):
    if published_at is None and status_value == JobOpening.Status.OPEN:
        published_at = aware_datetime(2026, 11, 30)

    job = JobOpening.objects.create(
        title=title,
        slug=slug,
        department=department,
        employment_type=employment_type,
        location=location,
        description=description or f"{title} description",
        requirements=requirements or f"{title} requirements",
        closing_date=closing_date,
        status=status_value,
        published_at=published_at,
    )
    if created_at is not None:
        JobOpening.objects.filter(pk=job.pk).update(created_at=created_at)
    return job


class CareersApiTestCase(APITestCase):
    def setUp(self):
        super().setUp()
        SimpleRateThrottle.cache.clear()


class CareersListApiTests(CareersApiTestCase):
    def test_open_jobs_appear_with_public_fields(self):
        create_job("Open Job", "open-job")
        create_job("Closed Job", "closed-job", status_value=JobOpening.Status.CLOSED)
        create_job("Draft Job", "draft-job", status_value=JobOpening.Status.DRAFT)

        response = self.client.get("/api/v1/careers/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        job = response.data["results"][0]
        self.assertEqual(set(job.keys()), LIST_PUBLIC_FIELDS)
        self.assertEqual(job["slug"], "open-job")
        self.assertEqual(job["summary"], "Open Job description")
        self.assertNotIn("description", job)
        self.assertNotIn("requirements", job)
        for field in EXCLUDED_FIELDS:
            self.assertNotIn(field, job)

    def test_status_query_cannot_expose_hidden_jobs(self):
        create_job("Open Job", "open-job")
        create_job("Closed Job", "closed-job", status_value=JobOpening.Status.CLOSED)
        create_job("Draft Job", "draft-job", status_value=JobOpening.Status.DRAFT)

        for value in ("OPEN", "CLOSED", "DRAFT"):
            with self.subTest(value=value):
                response = self.client.get(f"/api/v1/careers/?status={value}")
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(
                    {item["slug"] for item in response.data["results"]},
                    {"open-job"},
                )

    def test_pagination_works(self):
        for index in range(13):
            create_job(
                f"Job {index}",
                f"job-{index}",
                published_at=aware_datetime(2026, 1, 1) + timedelta(days=index),
            )

        first_page = self.client.get("/api/v1/careers/")
        second_page = self.client.get("/api/v1/careers/?page=2")
        sized_page = self.client.get("/api/v1/careers/?page_size=2")

        self.assertEqual(
            set(first_page.data.keys()),
            {"count", "next", "previous", "results"},
        )
        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertEqual(len(sized_page.data["results"]), 2)

    def test_department_filter_is_case_insensitive_exact_match(self):
        create_job("Engineer", "engineer", department="Engineering")
        create_job("Engineer Ops", "engineer-ops", department="Engineering Operations")
        create_job("Finance", "finance", department="Finance")

        response = self.client.get("/api/v1/careers/?department=engineering")

        self.assertEqual(
            [item["slug"] for item in response.data["results"]], ["engineer"]
        )

    def test_employment_type_filter(self):
        create_job(
            "Full Time", "full-time", employment_type=JobOpening.EmploymentType.FULL_TIME
        )
        create_job(
            "Contract", "contract", employment_type=JobOpening.EmploymentType.CONTRACT
        )

        response = self.client.get("/api/v1/careers/?employment_type=CONTRACT")

        self.assertEqual([item["slug"] for item in response.data["results"]], ["contract"])

    def test_location_filter_is_case_insensitive_contains(self):
        create_job("Addis", "addis", location="Addis Ababa")
        create_job("Addis Extended", "addis-extended", location="Addis Ababa, Ethiopia")
        create_job("Nairobi", "nairobi", location="Nairobi")

        response = self.client.get("/api/v1/careers/?location=addis")

        self.assertEqual(
            {item["slug"] for item in response.data["results"]},
            {"addis", "addis-extended"},
        )

    def test_closing_before_and_after_filters(self):
        create_job(
            "January", "january", closing_date=date(2026, 1, 1)
        )
        create_job(
            "February", "february", closing_date=date(2026, 2, 1)
        )
        create_job("No Deadline", "no-deadline", closing_date=None)

        before = self.client.get("/api/v1/careers/?closing_before=2026-02-01")
        after = self.client.get("/api/v1/careers/?closing_after=2026-01-01")

        self.assertEqual([item["slug"] for item in before.data["results"]], ["january"])
        self.assertEqual([item["slug"] for item in after.data["results"]], ["february"])

    def test_invalid_recognized_filters_return_400(self):
        cases = {
            "department": "",
            "employment_type": "REMOTE",
            "location": "",
            "closing_before": "2026-13-40",
            "closing_after": "not-a-date",
            "ordering": "-title",
        }

        for field, value in cases.items():
            with self.subTest(field=field, value=value):
                response = self.client.get(f"/api/v1/careers/?{field}={value}")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)

    def test_default_and_alternate_ordering(self):
        first = create_job(
            "Alpha", "alpha", published_at=aware_datetime(2026, 1, 1)
        )
        second = create_job(
            "Beta", "beta", published_at=aware_datetime(2026, 2, 1)
        )
        undated = create_job(
            "Zeta", "zeta", published_at=aware_datetime(2026, 3, 1)
        )
        JobOpening.objects.filter(pk=undated.pk).update(published_at=None)

        default = self.client.get("/api/v1/careers/")
        ascending = self.client.get("/api/v1/careers/?ordering=published_at")
        descending = self.client.get("/api/v1/careers/?ordering=-published_at")
        title = self.client.get("/api/v1/careers/?ordering=title")

        self.assertEqual(
            [item["slug"] for item in default.data["results"]],
            [second.slug, first.slug, undated.slug],
        )
        self.assertEqual(
            [item["slug"] for item in ascending.data["results"]],
            [first.slug, second.slug, undated.slug],
        )
        self.assertEqual(
            [item["slug"] for item in descending.data["results"]],
            [second.slug, first.slug, undated.slug],
        )
        self.assertEqual(
            [item["slug"] for item in title.data["results"]],
            [first.slug, second.slug, undated.slug],
        )

    def test_closing_date_ordering(self):
        january = create_job("January", "january", closing_date=date(2026, 1, 1))
        february = create_job("February", "february", closing_date=date(2026, 2, 1))
        no_deadline = create_job("No Deadline", "no-deadline", closing_date=None)

        ascending = self.client.get("/api/v1/careers/?ordering=closing_date")
        descending = self.client.get("/api/v1/careers/?ordering=-closing_date")

        self.assertEqual(
            [item["slug"] for item in ascending.data["results"]],
            [january.slug, february.slug, no_deadline.slug],
        )
        self.assertEqual(
            [item["slug"] for item in descending.data["results"]],
            [february.slug, january.slug, no_deadline.slug],
        )

    def test_unknown_parameters_are_ignored(self):
        create_job("Open Job", "open-job")

        response = self.client.get("/api/v1/careers/?utm_source=newsletter")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_open_job_remains_visible_after_closing_date_passes(self):
        create_job("Past Deadline", "past-deadline", closing_date=date(2020, 1, 1))

        response = self.client.get("/api/v1/careers/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["slug"], "past-deadline")

    def test_read_only_methods(self):
        create_job("Open Job", "open-job")

        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/careers/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

        self.assertEqual(
            JobOpening.objects.get(slug="open-job").status,
            JobOpening.Status.OPEN,
        )
        self.assertEqual(
            self.client.head("/api/v1/careers/").status_code, status.HTTP_200_OK
        )
        self.assertEqual(
            self.client.options("/api/v1/careers/").status_code, status.HTTP_200_OK
        )

    def test_list_query_count_does_not_grow_with_jobs(self):
        create_job("First", "first")

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/careers/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 8):
            create_job(f"Job {index}", f"job-{index}")

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/careers/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)


class CareersDetailApiTests(CareersApiTestCase):
    def test_open_job_can_be_retrieved_by_slug(self):
        create_job("Open Job", "open-job")

        response = self.client.get("/api/v1/careers/open-job/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(set(response.data.keys()), DETAIL_PUBLIC_FIELDS)
        self.assertEqual(response.data["title"], "Open Job")
        self.assertEqual(response.data["description"], "Open Job description")
        self.assertEqual(response.data["requirements"], "Open Job requirements")
        for field in EXCLUDED_FIELDS:
            self.assertNotIn(field, response.data)

    def test_hidden_and_unknown_jobs_return_404(self):
        create_job("Closed Job", "closed-job", status_value=JobOpening.Status.CLOSED)
        create_job("Draft Job", "draft-job", status_value=JobOpening.Status.DRAFT)

        for slug in ("closed-job", "draft-job", "missing-job"):
            with self.subTest(slug=slug):
                response = self.client.get(f"/api/v1/careers/{slug}/")
                self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_public_api_cannot_change_job_status(self):
        create_job("Open Job", "open-job")

        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)(
                "/api/v1/careers/open-job/", {"status": "CLOSED"}
            )
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

        self.assertEqual(
            JobOpening.objects.get(slug="open-job").status,
            JobOpening.Status.OPEN,
        )

    def test_read_only_methods(self):
        create_job("Open Job", "open-job")

        self.assertEqual(
            self.client.head("/api/v1/careers/open-job/").status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.options("/api/v1/careers/open-job/").status_code,
            status.HTTP_200_OK,
        )

    def test_detail_query_count_does_not_grow_with_other_jobs(self):
        job = create_job("Open Job", "open-job")

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get(f"/api/v1/careers/{job.slug}/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 12):
            create_job(f"Job {index}", f"job-{index}")

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get(f"/api/v1/careers/{job.slug}/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)


class CareersApiUrlTests(CareersApiTestCase):
    def test_careers_routes_reverse_to_expected_paths(self):
        self.assertEqual(reverse("careers_api:job-opening-list"), "/api/v1/careers/")
        self.assertEqual(
            reverse("careers_api:job-opening-detail", kwargs={"slug": "open-job"}),
            "/api/v1/careers/open-job/",
        )
        self.assertEqual(
            reverse("careers_api:job-application-create"),
            "/api/v1/careers/applications/",
        )

    def test_existing_and_careers_routes_resolve(self):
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
            "/api/v1/news/",
            "/api/v1/news/latest-news/",
            "/api/v1/videos/",
            "/api/v1/careers/",
            "/api/v1/careers/applications/",
            "/api/v1/careers/open-job/",
        ]

        for path in paths:
            with self.subTest(path=path):
                self.assertIsNotNone(resolve(path).func)


PDF_BYTES = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF\n"


def make_pdf(
    name="cv.pdf",
    content_type="application/pdf",
    content=PDF_BYTES,
):
    return SimpleUploadedFile(name, content, content_type=content_type)


def application_payload(**overrides):
    payload = {
        "full_name": "Hanna Bekele",
        "email": "Hanna.Bekele@Example.com",
        "phone": "+251 911 234 567",
        "location": "Addis Ababa, Ethiopia",
        "current_role": "Civil Engineer",
        "years_of_experience": 5,
        "linkedin_url": "https://www.linkedin.com/in/hanna-bekele",
        "cv": make_pdf(),
    }
    payload.update(overrides)
    return payload


class JobApplicationApiTests(CareersApiTestCase):
    def setUp(self):
        super().setUp()
        self._private_dir = TemporaryDirectory()
        self.addCleanup(self._private_dir.cleanup)
        self._cv_field = JobApplication._meta.get_field("cv")
        self._original_cv_storage = self._cv_field.storage
        self._cv_field.storage = FileSystemStorage(location=self._private_dir.name)
        self.addCleanup(
            setattr, self._cv_field, "storage", self._original_cv_storage
        )

    def post_application(self, **overrides):
        return self.client.post(
            "/api/v1/careers/applications/",
            application_payload(**overrides),
            format="multipart",
        )

    def test_talent_roster_submission_is_created_and_acknowledged(self):
        response = self.post_application()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(set(response.data.keys()), {"id", "status", "created_at"})
        self.assertEqual(response.data["status"], JobApplication.Status.NEW)

        application = JobApplication.objects.get(pk=response.data["id"])
        self.assertIsNone(application.job_opening)
        self.assertEqual(application.email, "hanna.bekele@example.com")
        self.assertEqual(application.phone, "+251911234567")
        self.assertTrue(application.cv.name.startswith("careers/applications/"))
        self.assertTrue(application.cv.name.endswith(".pdf"))
        self.assertTrue(self._cv_field.storage.exists(application.cv.name))

    def test_vacancy_application_links_the_open_job(self):
        job = create_job("Open Job", "open-job")

        response = self.post_application(job_opening_slug=job.slug)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        application = JobApplication.objects.get(pk=response.data["id"])
        self.assertEqual(application.job_opening, job)

    def test_closed_or_unknown_vacancy_is_rejected(self):
        closed = create_job(
            "Closed Job", "closed-job", status_value=JobOpening.Status.CLOSED
        )

        for slug in (closed.slug, "missing-job"):
            with self.subTest(slug=slug):
                response = self.post_application(job_opening_slug=slug)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("job_opening_slug", response.data)
                self.assertEqual(JobApplication.objects.count(), 0)

    def test_duplicate_vacancy_application_is_rejected(self):
        job = create_job("Open Job", "open-job")

        first = self.post_application(job_opening_slug=job.slug)
        second = self.post_application(
            job_opening_slug=job.slug, email="HANNA.BEKELE@example.com"
        )

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", second.data)
        self.assertEqual(JobApplication.objects.count(), 1)

    def test_same_email_may_apply_to_different_vacancies(self):
        first_job = create_job("First Job", "first-job")
        second_job = create_job("Second Job", "second-job")

        first = self.post_application(job_opening_slug=first_job.slug)
        second = self.post_application(job_opening_slug=second_job.slug)

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)
        self.assertEqual(JobApplication.objects.count(), 2)

    def test_duplicate_talent_roster_submission_is_rejected(self):
        first = self.post_application()
        second = self.post_application(email="hanna.bekele@example.com")

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", second.data)
        self.assertEqual(JobApplication.objects.count(), 1)

    def test_talent_roster_and_vacancy_application_are_independent(self):
        job = create_job("Open Job", "open-job")

        roster = self.post_application()
        vacancy = self.post_application(job_opening_slug=job.slug)

        self.assertEqual(roster.status_code, status.HTTP_201_CREATED)
        self.assertEqual(vacancy.status_code, status.HTTP_201_CREATED)
        self.assertEqual(JobApplication.objects.count(), 2)

    def test_required_fields_are_validated(self):
        cases = {
            "full_name": "",
            "email": "not-an-email",
            "phone": "abc",
            "location": "",
            "current_role": "",
            "years_of_experience": 61,
            "linkedin_url": "ftp://example.com/profile",
        }

        for field, value in cases.items():
            with self.subTest(field=field):
                SimpleRateThrottle.cache.clear()
                response = self.post_application(**{field: value})
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)
                self.assertEqual(JobApplication.objects.count(), 0)

    def test_cv_must_be_a_pdf(self):
        cases = [
            {"cv": make_pdf(name="cv.txt", content_type="text/plain")},
            {
                "cv": SimpleUploadedFile(
                    "cv.pdf", b"not a pdf", content_type="application/pdf"
                )
            },
            {},
        ]

        for payload in cases:
            with self.subTest(payload=payload):
                SimpleRateThrottle.cache.clear()
                data = application_payload()
                data.pop("cv")
                data.update(payload)
                response = self.client.post(
                    "/api/v1/careers/applications/", data, format="multipart"
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("cv", response.data)
                self.assertEqual(JobApplication.objects.count(), 0)

    def test_cv_larger_than_five_megabytes_is_rejected(self):
        oversized = make_pdf(
            content=b"%PDF-" + (b"0" * (5 * 1024 * 1024)),
        )

        response = self.post_application(cv=oversized)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("cv", response.data)
        self.assertEqual(JobApplication.objects.count(), 0)

    def test_applications_are_not_publicly_readable(self):
        for method in ("get", "put", "patch", "delete"):
            with self.subTest(method=method):
                SimpleRateThrottle.cache.clear()
                response = getattr(self.client, method)(
                    "/api/v1/careers/applications/", {}
                )
                self.assertEqual(
                    response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED
                )

        SimpleRateThrottle.cache.clear()
        self.assertEqual(
            self.client.options("/api/v1/careers/applications/").status_code,
            status.HTTP_200_OK,
        )

    def test_repeated_submissions_are_throttled(self):
        for index in range(5):
            response = self.post_application(email=f"applicant{index}@example.com")
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        throttled = self.post_application(email="applicant5@example.com")

        self.assertEqual(
            throttled.status_code, status.HTTP_429_TOO_MANY_REQUESTS
        )
        self.assertEqual(JobApplication.objects.count(), 5)
