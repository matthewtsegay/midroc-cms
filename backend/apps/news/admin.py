from django.contrib import admin

from .models import NewsArticle, NewsMedia


class NewsMediaInline(admin.TabularInline):
    model = NewsMedia
    extra = 0
    fields = ("media_type", "file", "external_url", "caption", "display_order")


@admin.register(NewsArticle)
class NewsArticleAdmin(admin.ModelAdmin):
    list_display = ("title", "content_type", "status", "published_at", "updated_at")
    list_filter = ("content_type", "status")
    search_fields = ("title",)
    readonly_fields = ("created_at", "updated_at", "created_by", "updated_by")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [NewsMediaInline]
    fieldsets = (
        (None, {"fields": ("title", "slug", "content_type", "status", "summary", "body")}),
        ("Publishing", {"fields": ("published_at", "created_by", "updated_by")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )

    def save_model(self, request, obj, form, change):
        if not change or not obj.created_by_id:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)
