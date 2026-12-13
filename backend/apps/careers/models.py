import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.storage import storages
from django.core.validators import FileExtensionValidator
from django.db import models
from django.db.models import Q

MAX_CV_BYTES = 5 * 1024 * 1024
MAX_YEARS_OF_EXPERIENCE = 60


def validate_cv_file_size(value):
    if value.size > MAX_CV_BYTES:
        raise ValidationError("CV file size must be 5 MB or less.")


def career_application_cv_upload_to(instance, filename):
    """Store each CV under a random name with a .pdf extension.

    The original filename is deliberately not reused so an applicant cannot
    choose the stored path and two applicants can never collide.
    """
    return f"careers/applications/{uuid.uuid4().hex}.pdf"


def private_cv_storage():
    return storages["private"]


class JobOpening(models.Model):
    class EmploymentType(models.TextChoices):
        FULL_TIME = "FULL_TIME", "Full time"
        PART_TIME = "PART_TIME", "Part time"
        CONTRACT = "CONTRACT", "Contract"
        INTERNSHIP = "INTERNSHIP", "Internship"
        TEMPORARY = "TEMPORARY", "Temporary"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        OPEN = "OPEN", "Open"
        CLOSED = "CLOSED", "Closed"

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    department = models.CharField(max_length=150, blank=True)
    employment_type = models.CharField(
        max_length=20, choices=EmploymentType.choices, blank=True
    )
    location = models.CharField(max_length=200, blank=True)
    description = models.TextField()
    requirements = models.TextField(blank=True)
    closing_date = models.DateField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    published_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="created_job_openings",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Job opening"
        verbose_name_plural = "Job openings"
        indexes = [
            models.Index(
                fields=["status", "closing_date"],
                name="careers_job_status_close_idx",
            )
        ]

    def __str__(self):
        return self.title


class JobApplication(models.Model):
    """A vacancy application or a general talent-roster submission.

    `job_opening` is null for talent-roster submissions. Email is stored
    lower-cased so the uniqueness constraints below behave consistently.
    """

    class Status(models.TextChoices):
        NEW = "NEW", "New"
        REVIEWED = "REVIEWED", "Reviewed"
        SHORTLISTED = "SHORTLISTED", "Shortlisted"
        REJECTED = "REJECTED", "Rejected"

    job_opening = models.ForeignKey(
        JobOpening,
        on_delete=models.PROTECT,
        related_name="applications",
        blank=True,
        null=True,
    )
    full_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=30)
    location = models.CharField(max_length=200)
    current_role = models.CharField(max_length=200)
    years_of_experience = models.PositiveSmallIntegerField()
    linkedin_url = models.URLField(max_length=500, blank=True)
    cv = models.FileField(
        upload_to=career_application_cv_upload_to,
        storage=private_cv_storage,
        validators=[
            FileExtensionValidator(["pdf"], message="Upload a PDF file."),
            validate_cv_file_size,
        ],
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Job application"
        verbose_name_plural = "Job applications"
        indexes = [
            models.Index(
                fields=["status", "created_at"],
                name="careers_app_status_created_idx",
            ),
            models.Index(
                fields=["email", "created_at"],
                name="careers_app_email_created_idx",
            ),
        ]
        constraints = [
            # One application per email address for a given vacancy.
            models.UniqueConstraint(
                fields=["job_opening", "email"],
                name="unique_job_application_per_opening_email",
            ),
            # One talent-roster profile per email address.
            models.UniqueConstraint(
                fields=["email"],
                condition=Q(job_opening__isnull=True),
                name="unique_general_talent_application_email",
            ),
        ]

    def _normalized_email(self):
        return (self.email or "").strip().lower()

    def clean(self):
        super().clean()

        self.email = self._normalized_email()
        if not self.email:
            raise ValidationError({"email": "Enter a valid email address."})

        if self.years_of_experience is not None and (
            self.years_of_experience < 0
            or self.years_of_experience > MAX_YEARS_OF_EXPERIENCE
        ):
            raise ValidationError(
                {
                    "years_of_experience": (
                        f"Enter a value between 0 and {MAX_YEARS_OF_EXPERIENCE}."
                    )
                }
            )

        if self.job_opening_id and self.job_opening.status != JobOpening.Status.OPEN:
            raise ValidationError(
                {"job_opening": "Applications are only accepted for open positions."}
            )

    def save(self, *args, **kwargs):
        self.email = self._normalized_email()
        super().save(*args, **kwargs)

    def __str__(self):
        target = self.job_opening.title if self.job_opening_id else "Talent Roster"
        return f"{self.full_name} - {target}"
