from django.conf import settings
from django.db import models
from django.utils import timezone


class ContentPage(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    introduction = models.TextField(blank=True)
    banner_image = models.ImageField(upload_to="pages/banners/", blank=True, null=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT
    )
    seo_title = models.CharField(max_length=255, blank=True)
    seo_description = models.TextField(blank=True)
    published_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="created_pages",
        blank=True,
        null=True,
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="updated_pages",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["title"]
        verbose_name = "Content page"
        verbose_name_plural = "Content pages"

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        if self.status == self.Status.PUBLISHED and not self.published_at:
            self.published_at = timezone.now()

    def save(self, *args, **kwargs):
        if self.status == self.Status.DRAFT:
            # Keep published_at if explicitly set historically is unusual; prefer clearing to avoid implying published
            self.published_at = None
        self.full_clean()
        return super().save(*args, **kwargs)


class ContentSection(models.Model):
    class LayoutType(models.TextChoices):
        FULL_WIDTH = "FULL_WIDTH", "Full width"
        TWO_COLUMNS = "TWO_COLUMNS", "Two columns"
        IMAGE_LEFT = "IMAGE_LEFT", "Image left"
        IMAGE_RIGHT = "IMAGE_RIGHT", "Image right"
        TEXT_ONLY = "TEXT_ONLY", "Text only"

    page = models.ForeignKey(
        ContentPage, on_delete=models.CASCADE, related_name="sections"
    )
    heading = models.CharField(max_length=200, blank=True)
    body = models.TextField(blank=True)
    image = models.ImageField(upload_to="pages/sections/", blank=True, null=True)
    image_alt = models.CharField(max_length=255, blank=True)
    layout_type = models.CharField(max_length=30, choices=LayoutType.choices)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Content section"
        verbose_name_plural = "Content sections"
        indexes = [
            models.Index(
                fields=["page", "display_order"], name="pages_sect_page_order_idx"
            )
        ]

    def __str__(self):
        return self.heading or f"Section {self.pk or ''}".strip()