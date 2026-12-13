import re

from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator
from django.db import IntegrityError, transaction
from rest_framework import serializers

from apps.careers.models import JobApplication, JobOpening

MAX_CV_BYTES = 5 * 1024 * 1024
MAX_YEARS_OF_EXPERIENCE = 60
PDF_SIGNATURE = b"%PDF-"

_PHONE_ALLOWED = re.compile(r"^\+?[0-9 ()\-]+$")
_DUPLICATE_MESSAGES = {
    "vacancy": "You have already applied for this position with this email.",
    "talent_roster": "An application with this email is already in the talent roster.",
}


def validate_linkedin_or_website(value: str) -> str:
    if not value:
        return value
    lowered = value.lower()
    if not (lowered.startswith("http://") or lowered.startswith("https://")):
        raise serializers.ValidationError(
            "Enter a valid URL starting with http:// or https://."
        )
    return value


def _looks_like_pdf(value) -> bool:
    try:
        value.seek(0)
    except (AttributeError, OSError):
        return False
    header = value.read(len(PDF_SIGNATURE))
    try:
        value.seek(0)
    except (AttributeError, OSError):
        return False
    return header.startswith(PDF_SIGNATURE)


class JobOpeningListSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    department = serializers.CharField(read_only=True)
    employment_type = serializers.CharField(read_only=True)
    location = serializers.CharField(read_only=True)
    summary = serializers.CharField(
        source="description", read_only=True
    )
    closing_date = serializers.DateField(read_only=True)
    published_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = JobOpening
        fields = [
            "title",
            "slug",
            "department",
            "employment_type",
            "location",
            "summary",
            "closing_date",
            "published_at",
        ]


class JobOpeningDetailSerializer(JobOpeningListSerializer):
    description = serializers.CharField(read_only=True)
    requirements = serializers.CharField(read_only=True)

    class Meta(JobOpeningListSerializer.Meta):
        fields = JobOpeningListSerializer.Meta.fields + [
            "description",
            "requirements",
        ]


class JobApplicationCreateSerializer(serializers.ModelSerializer):
    job_opening_slug = serializers.SlugField(
        write_only=True, required=False, allow_blank=True
    )

    class Meta:
        model = JobApplication
        fields = [
            "job_opening_slug",
            "full_name",
            "email",
            "phone",
            "location",
            "current_role",
            "years_of_experience",
            "linkedin_url",
            "cv",
        ]
        extra_kwargs = {
            "full_name": {"trim_whitespace": True, "max_length": 150},
            "email": {"max_length": 254},
            "phone": {"trim_whitespace": True, "max_length": 30},
            "location": {"trim_whitespace": True, "max_length": 200},
            "current_role": {"trim_whitespace": True, "max_length": 200},
            "linkedin_url": {
                "required": False,
                "allow_blank": True,
                "max_length": 500,
            },
            "cv": {"allow_empty_file": False},
        }

    def validate_full_name(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError("Enter your full name.")
        return value

    def validate_phone(self, value):
        value = value.strip()
        if not value or not _PHONE_ALLOWED.match(value):
            raise serializers.ValidationError(
                "Enter a valid phone number, including +251 if applicable."
            )

        digits = "".join(char for char in value if char.isdigit())
        if digits.startswith("251") and len(digits) == 12:
            return f"+{digits}"
        if digits.startswith("0") and len(digits) == 10:
            return f"+251{digits[1:]}"
        if len(digits) < 9 or len(digits) > 15:
            raise serializers.ValidationError(
                "Enter a valid phone number, including +251 if applicable."
            )
        return value

    def validate_years_of_experience(self, value):
        if value < 0 or value > MAX_YEARS_OF_EXPERIENCE:
            raise serializers.ValidationError(
                f"Enter a value between 0 and {MAX_YEARS_OF_EXPERIENCE}."
            )
        return value

    def validate_linkedin_url(self, value):
        return validate_linkedin_or_website(value.strip())

    def validate_cv(self, value):
        FileExtensionValidator(["pdf"], message="Upload a PDF file.")(value)
        if value.size > MAX_CV_BYTES:
            raise serializers.ValidationError("CV file size must be 5 MB or less.")

        content_type = (getattr(value, "content_type", "") or "").lower()
        if content_type and content_type not in {
            "application/pdf",
            "application/x-pdf",
            "application/octet-stream",
        }:
            raise serializers.ValidationError("Upload a PDF file.")

        if not _looks_like_pdf(value):
            raise serializers.ValidationError(
                "The uploaded file does not look like a valid PDF."
            )
        return value

    def validate(self, attrs):
        slug = (attrs.pop("job_opening_slug", "") or "").strip()
        job_opening = None
        if slug:
            job_opening = JobOpening.objects.filter(
                slug=slug, status=JobOpening.Status.OPEN
            ).first()
            if job_opening is None:
                raise serializers.ValidationError(
                    {
                        "job_opening_slug": (
                            "The selected job opening is not available."
                        )
                    }
                )

        email = attrs.get("email", "").strip().lower()
        attrs["email"] = email

        duplicate = JobApplication.objects.filter(
            email__iexact=email, job_opening=job_opening
        ).exists()
        if duplicate:
            message = (
                _DUPLICATE_MESSAGES["talent_roster"]
                if job_opening is None
                else _DUPLICATE_MESSAGES["vacancy"]
            )
            raise serializers.ValidationError({"email": message})

        attrs["job_opening"] = job_opening
        return attrs

    def create(self, validated_data):
        try:
            with transaction.atomic():
                application = JobApplication(**validated_data)
                try:
                    application.full_clean(exclude=["cv"])
                except ValidationError as exc:
                    raise serializers.ValidationError(exc.message_dict) from exc
                application.save()
        except IntegrityError as exc:
            key = (
                "talent_roster"
                if validated_data.get("job_opening") is None
                else "vacancy"
            )
            raise serializers.ValidationError(
                {"email": _DUPLICATE_MESSAGES[key]}
            ) from exc
        return application


class JobApplicationCreatedSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobApplication
        fields = ["id", "status", "created_at"]
        read_only_fields = fields
