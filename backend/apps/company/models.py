from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q


class CoreValue(models.Model):
    title = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True)
    description = models.TextField()
    icon = models.CharField(max_length=100, blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Core value"
        verbose_name_plural = "Core values"

    def __str__(self):
        return self.title


class Award(models.Model):
    title = models.CharField(max_length=200)
    issuing_organization = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    award_date = models.DateField(blank=True, null=True)
    image = models.ImageField(upload_to="company/awards/", blank=True, null=True)
    display_order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=False)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Award"
        verbose_name_plural = "Awards"

    def __str__(self):
        return self.title


class SisterCompany(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    description = models.TextField(blank=True)
    logo = models.ImageField(upload_to="company/sister-companies/", blank=True, null=True)
    banner_image = models.ImageField(upload_to="company/sister-companies/banners/", blank=True, null=True)
    website_url = models.URLField(blank=True)
    seo_title = models.CharField(max_length=255, blank=True)
    seo_description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Sister company"
        verbose_name_plural = "Sister companies"

    def __str__(self):
        return self.name


class SisterCompanySection(models.Model):
    class LayoutType(models.TextChoices):
        FULL_WIDTH = "FULL_WIDTH", "Full width"
        TWO_COLUMNS = "TWO_COLUMNS", "Two columns"
        IMAGE_LEFT = "IMAGE_LEFT", "Image left"
        IMAGE_RIGHT = "IMAGE_RIGHT", "Image right"
        TEXT_ONLY = "TEXT_ONLY", "Text only"

    sister_company = models.ForeignKey(
        SisterCompany, on_delete=models.CASCADE, related_name="sections"
    )
    heading = models.CharField(max_length=200, blank=True)
    body = models.TextField(blank=True)
    image = models.ImageField(upload_to="company/sister-companies/sections/", blank=True, null=True)
    image_alt = models.CharField(max_length=255, blank=True)
    layout_type = models.CharField(max_length=30, choices=LayoutType.choices)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Sister company section"
        verbose_name_plural = "Sister company sections"
        indexes = [
            models.Index(
                fields=["sister_company", "display_order"],
                name="company_sister_sec_order_idx",
            )
        ]
        constraints = [
            models.CheckConstraint(
                condition=~Q(heading="") | ~Q(body="") | (Q(image__isnull=False) & ~Q(image="")),
                name="sister_company_section_not_empty",
            )
        ]

    def __str__(self):
        return self.heading or f"Sister company section {self.pk or ''}".strip()

    def clean(self):
        super().clean()
        if not self.heading and not self.body and not self.image:
            raise ValidationError(
                "A section must have at least one of heading, body, or image."
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)