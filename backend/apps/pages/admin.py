from django.contrib import admin
from django.utils.html import format_html

from .models import ContentPage, ContentSection, ContentSectionImage
from .widgets import RichTextAdminWidget


class ContentSectionImageInline(admin.TabularInline):
    model = ContentSectionImage
    extra = 1
    fields = ("preview", "image", "image_alt", "caption", "display_order")
    readonly_fields = ("preview",)
    ordering = ("display_order", "pk")

    @admin.display(description="Preview")
    def preview(self, obj):
        if not obj.pk or not obj.image:
            return "Save section to preview"
        return format_html(
            '<img src="{}" style="max-height:72px;max-width:120px;object-fit:cover;border-radius:4px;" />',
            obj.image.url,
        )


class ContentSectionInline(admin.StackedInline):
    model = ContentSection
    extra = 0
    fields = (
        "heading",
        "layout_type",
        "display_order",
        "is_active",
        "body",
    )
    ordering = ("display_order", "pk")
    show_change_link = True

    formfield_overrides = {
        # Keep fallback safe even if formfield_for_dbfield is bypassed.
    }

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        if db_field.name == "body":
            kwargs["widget"] = RichTextAdminWidget()
        return super().formfield_for_dbfield(db_field, request, **kwargs)


@admin.register(ContentSection)
class ContentSectionAdmin(admin.ModelAdmin):
    """Allows managing multiple images per section (including existing sections)."""

    list_display = ("__str__", "page", "layout_type", "display_order", "is_active")
    list_filter = ("is_active", "layout_type", "page")
    search_fields = ("heading", "body", "page__title")
    ordering = ("page", "display_order", "pk")
    inlines = [ContentSectionImageInline]
    fields = (
        "page",
        "heading",
        "layout_type",
        "display_order",
        "is_active",
        "body",
    )

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        if db_field.name == "body":
            kwargs["widget"] = RichTextAdminWidget()
        return super().formfield_for_dbfield(db_field, request, **kwargs)


@admin.register(ContentPage)
class ContentPageAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "status", "published_at", "updated_at")
    list_filter = ("status",)
    search_fields = ("title", "slug")
    readonly_fields = ("created_at", "updated_at", "created_by", "updated_by", "published_at")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [ContentSectionInline]
    fieldsets = (
        (
            "Page Information",
            {"fields": ("title", "slug", "introduction", "banner_image")},
        ),
        ("SEO Settings", {"fields": ("seo_title", "seo_description")}),
        ("Publishing Information", {"fields": ("status", "published_at", "created_by", "updated_by")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
        (
            "Content Sections",
            {
                "fields": (),
                "description": "Add sections below. To add/reorder multiple images for a section, save the page then use the section's 'Change' link (or open Content sections).",
            },
        ),
    )

    def save_model(self, request, obj, form, change):
        if not change or not obj.created_by_id:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)
