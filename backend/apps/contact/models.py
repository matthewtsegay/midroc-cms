from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class OfficeLocation(models.Model):
    name = models.CharField(max_length=150)
    address = models.TextField()
    city = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, blank=True)
    map_embed_url = models.URLField(max_length=1000, blank=True)
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        blank=True,
        null=True,
        validators=[MinValueValidator(-90), MaxValueValidator(90)],
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        blank=True,
        null=True,
        validators=[MinValueValidator(-180), MaxValueValidator(180)],
    )
    is_primary = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Office location"
        verbose_name_plural = "Office locations"
        constraints = [
            models.UniqueConstraint(
                fields=["is_primary"],
                condition=models.Q(is_primary=True),
                name="unique_primary_office_location",
            )
        ]

    def __str__(self):
        return self.name

    def clean(self):
        super().clean()
        # If setting primary, uniqueness constraint handles DB; also allow clearing others via admin logic if desired.
        # Extra safety: if this is primary, ensure no other primary exists (handled by constraint on save in practice after DB set,
        # but for full_clean before save in some flows, we can be permissive). Constraint is the enforcement.
        pass


class ContactChannel(models.Model):
    class ChannelType(models.TextChoices):
        PHONE = "PHONE", "Phone"
        FAX = "FAX", "Fax"
        EMAIL = "EMAIL", "Email"
        WEBSITE = "WEBSITE", "Website"

    office = models.ForeignKey(
        OfficeLocation, on_delete=models.CASCADE, related_name="channels"
    )
    channel_type = models.CharField(max_length=20, choices=ChannelType.choices)
    label = models.CharField(max_length=100, blank=True)
    value = models.CharField(max_length=255)
    display_order = models.PositiveIntegerField(default=0)
    is_public = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Contact channel"
        verbose_name_plural = "Contact channels"
        indexes = [
            models.Index(
                fields=["office", "display_order"],
                name="contact_chan_office_ord_idx",
            )
        ]

    def __str__(self):
        return f"{self.office_id}: {self.channel_type} {self.value}"


class ContactInquiry(models.Model):
    class Status(models.TextChoices):
        NEW = "NEW", "New"
        READ = "READ", "Read"
        RESPONDED = "RESPONDED", "Responded"
        CLOSED = "CLOSED", "Closed"

    full_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=30, blank=True)
    subject = models.CharField(max_length=200)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="assigned_contact_inquiries",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Contact inquiry"
        verbose_name_plural = "Contact inquiries"
        indexes = [
            models.Index(
                fields=["status", "created_at"],
                name="contact_inq_status_created_idx",
            )
        ]

    def __str__(self):
        return f"{self.full_name} - {self.subject}"