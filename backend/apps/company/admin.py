from django.contrib import admin

from .models import Award, CoreValue, SisterCompany, SisterCompanySection


@admin.register(CoreValue)
class CoreValueAdmin(admin.ModelAdmin):
    list_display = ("title", "display_order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("title",)
    prepopulated_fields = {"slug": ("title",)}


@admin.register(Award)
class AwardAdmin(admin.ModelAdmin):
    list_display = ("title", "issuing_organization", "award_date", "is_published", "display_order")
    list_filter = ("is_published",)
    search_fields = ("title", "issuing_organization")
    ordering = ("display_order",)


class SisterCompanySectionInline(admin.TabularInline):
    model = SisterCompanySection
    extra = 0
    fields = (
        "heading",
        "body",
        "image",
        "image_alt",
        "layout_type",
        "display_order",
        "is_active",
    )


@admin.register(SisterCompany)
class SisterCompanyAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active", "display_order")
    list_filter = ("is_active",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}
    inlines = [SisterCompanySectionInline]
    fieldsets = (
        (None, {"fields": ("name", "slug", "description", "logo", "banner_image", "website_url", "is_active", "display_order")}),
        ("SEO", {"fields": ("seo_title", "seo_description")}),
    )
