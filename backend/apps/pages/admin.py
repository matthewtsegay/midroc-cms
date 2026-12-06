from django.contrib import admin

from .models import ContentPage, ContentSection


class ContentSectionInline(admin.TabularInline):
    model = ContentSection
    extra = 0
    fields = ("heading", "layout_type", "display_order", "is_active", "image", "image_alt")


@admin.register(ContentPage)
class ContentPageAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "status", "published_at", "updated_at")
    list_filter = ("status",)
    search_fields = ("title", "slug")
    readonly_fields = ("created_at", "updated_at", "created_by", "updated_by", "published_at")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [ContentSectionInline]
    fieldsets = (
        (None, {"fields": ("title", "slug", "status", "introduction", "banner_image")}),
        ("SEO", {"fields": ("seo_title", "seo_description")}),
        ("Publishing", {"fields": ("published_at", "created_by", "updated_by")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )

    def save_model(self, request, obj, form, change):
        if not change or not obj.created_by_id:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)
