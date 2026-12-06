from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from .navigation_urls import normalize_external_url, normalize_internal_path


class SiteProfile(models.Model):
    company_name = models.CharField(max_length=200)
    tagline = models.CharField(max_length=255, blank=True)
    short_description = models.TextField(blank=True)
    logo = models.ImageField(upload_to="core/site/", blank=True, null=True)
    favicon = models.FileField(upload_to="core/site/", blank=True, null=True)
    copyright_text = models.CharField(max_length=255, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Site profile"
        verbose_name_plural = "Site profile"

    def __str__(self):
        return self.company_name or "Site profile"

    def clean(self):
        super().clean()
        if not self.pk:
            if SiteProfile.objects.exists():
                raise ValidationError("Only one site profile is allowed.")

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)


class HeroSlide(models.Model):
    heading = models.CharField(max_length=200)
    subheading = models.TextField(blank=True)
    image = models.ImageField(upload_to="core/hero/")
    image_alt = models.CharField(max_length=255)
    button_label = models.CharField(max_length=100, blank=True)
    button_url = models.URLField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Hero slide"
        verbose_name_plural = "Hero slides"

    def __str__(self):
        return self.heading

    def clean(self):
        super().clean()
        has_label = bool(self.button_label)
        has_url = bool(self.button_url)
        if has_label != has_url:
            raise ValidationError(
                "Both button label and button URL must be provided together, or both left empty."
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)


class NavigationMenu(models.Model):
    name = models.CharField(max_length=100)
    code = models.SlugField(max_length=50, unique=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Navigation menu"
        verbose_name_plural = "Navigation menus"
        ordering = ["name"]

    def __str__(self):
        return self.name


class NavigationItem(models.Model):
    class LinkType(models.TextChoices):
        PAGE = "PAGE", "Page"
        INTERNAL = "INTERNAL", "Internal"
        EXTERNAL = "EXTERNAL", "External"
        NONE = "NONE", "None"

    menu = models.ForeignKey(
        NavigationMenu, on_delete=models.CASCADE, related_name="items"
    )
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        related_name="children",
        blank=True,
        null=True,
    )
    title = models.CharField(max_length=100)
    link_type = models.CharField(max_length=20, choices=LinkType.choices)
    page = models.ForeignKey(
        "pages.ContentPage",
        on_delete=models.PROTECT,
        related_name="navigation_items",
        blank=True,
        null=True,
    )
    url = models.CharField(max_length=500, blank=True, default="")
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    open_new_tab = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "pk"]
        verbose_name = "Navigation item"
        verbose_name_plural = "Navigation items"
        indexes = [
            models.Index(
                fields=["menu", "parent", "display_order"],
                name="core_nav_menu_parent_ord_idx",
            )
        ]

    def __str__(self):
        return self.title

    def _depth(self):
        depth = 1
        current = self.parent
        seen = {self.pk} if self.pk else set()
        while current is not None:
            if current.pk in seen:
                break
            seen.add(current.pk)
            depth += 1
            current = current.parent
        return depth

    def clean(self):
        super().clean()
        if self.parent_id:
            if self.pk and self.parent_id == self.pk:
                raise ValidationError({"parent": "An item cannot be its own parent."})
            if self.parent.menu_id != self.menu_id:
                raise ValidationError(
                    {"parent": "Parent menu item must belong to the same menu."}
                )
            # cycle: ensure chosen parent is not self or any descendant
            if self.pk:
                anc = self.parent
                seen = set()
                while anc is not None:
                    if anc.pk == self.pk:
                        raise ValidationError({"parent": "Circular navigation hierarchy is not allowed."})
                    if anc.pk in seen:
                        break
                    seen.add(anc.pk)
                    anc = anc.parent

        if self._depth() > 3:
            raise ValidationError({"parent": "Menu depth cannot exceed 3 levels."})

        if self.link_type == self.LinkType.PAGE:
            if not self.page_id:
                raise ValidationError({"page": "Page is required for link type PAGE."})
            if self.url:
                raise ValidationError({"url": "URL must be empty for link type PAGE."})
        elif self.link_type == self.LinkType.INTERNAL:
            if not self.url:
                raise ValidationError({"url": "URL is required for link type INTERNAL."})
            if self.page_id:
                raise ValidationError({"page": "Page must be empty for link type INTERNAL."})
            normalized_url = normalize_internal_path(self.url)
            if normalized_url is None:
                raise ValidationError(
                    {"url": "INTERNAL URL must be a safe relative frontend path."}
                )
            self.url = normalized_url
        elif self.link_type == self.LinkType.EXTERNAL:
            if not self.url:
                raise ValidationError({"url": "URL is required for link type EXTERNAL."})
            if self.page_id:
                raise ValidationError({"page": "Page must be empty for link type EXTERNAL."})
            normalized_url = normalize_external_url(self.url)
            if normalized_url is None:
                raise ValidationError(
                    {"url": "EXTERNAL URL must be an absolute http or https URL."}
                )
            self.url = normalized_url
        elif self.link_type == self.LinkType.NONE:
            errors = {}
            if self.page_id:
                errors["page"] = "Page must be empty for link type NONE."
            if self.url:
                errors["url"] = "URL must be empty for link type NONE."
            if errors:
                raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)
