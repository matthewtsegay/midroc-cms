from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class NewsArticle(models.Model):
    class ContentType(models.TextChoices):
        NEWS = "NEWS", "News"
        EVENT = "EVENT", "Event"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"
        ARCHIVED = "ARCHIVED", "Archived"

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    content_type = models.CharField(max_length=20, choices=ContentType.choices)
    summary = models.CharField(max_length=500, blank=True)
    body = models.TextField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    published_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="created_news_articles",
        blank=True,
        null=True,
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="updated_news_articles",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-published_at", "-created_at"]
        verbose_name = "News article"
        verbose_name_plural = "News articles"
        indexes = [
            models.Index(
                fields=["status", "published_at"],
                name="news_art_status_pub_idx",
            )
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        if self.status in {self.Status.PUBLISHED, self.Status.ARCHIVED} and not self.published_at:
            raise ValidationError(
                {"published_at": "Published or archived articles must have a published_at timestamp."}
            )


class NewsMedia(models.Model):
    class MediaType(models.TextChoices):
        IMAGE = "IMAGE", "Image"
        VIDEO = "VIDEO", "Video"

    article = models.ForeignKey(
        NewsArticle, on_delete=models.CASCADE, related_name="media"
    )
    media_type = models.CharField(max_length=10, choices=MediaType.choices)
    file = models.ImageField(upload_to="news/media/", blank=True, null=True)
    external_url = models.URLField(blank=True)
    caption = models.CharField(max_length=255, blank=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "News media"
        verbose_name_plural = "News media"
        indexes = [
            models.Index(
                fields=["article", "display_order"],
                name="news_media_art_order_idx",
            )
        ]

    def __str__(self):
        return f"{self.article_id} media {self.pk or ''}".strip()

    def clean(self):
        super().clean()
        if self.media_type == self.MediaType.IMAGE:
            if not self.file:
                raise ValidationError({"file": "Image media requires a file."})
            if self.external_url:
                raise ValidationError({"external_url": "Image media must not have an external URL."})
        elif self.media_type == self.MediaType.VIDEO:
            if not self.external_url:
                raise ValidationError({"external_url": "Video media requires an external URL."})
            if self.file:
                raise ValidationError({"file": "Video media must not have a file."})

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)
