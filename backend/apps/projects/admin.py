from django import forms
from django.contrib import admin

from .models import Project, ProjectCategory, ProjectImage


class ProjectAdminForm(forms.ModelForm):
    class Meta:
        model = Project
        fields = "__all__"
        labels = {
            "is_published": "Published",
            "is_featured": "Featured on homepage",
        }
        help_texts = {
            "is_published": "Published projects appear on the public projects page when their category is active.",
            "is_featured": "Featured published projects with an active category appear in the homepage Featured Projects section.",
        }


class ProjectImageInline(admin.TabularInline):
    model = ProjectImage
    extra = 0
    fields = ("image", "alt_text", "caption", "display_order", "is_cover")


@admin.register(ProjectCategory)
class ProjectCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active", "display_order")
    list_filter = ("is_active",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    form = ProjectAdminForm
    list_display = ("title", "category", "status", "published_status", "featured_status", "published_at")
    list_filter = ("category", "status", "is_published", "is_featured")
    search_fields = ("title", "location", "client")
    readonly_fields = ("created_at", "updated_at", "created_by", "updated_by")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [ProjectImageInline]
    fieldsets = (
        (None, {"fields": ("category", "title", "slug", "status", "summary", "description")}),
        ("Details", {"fields": ("location", "client", "start_date", "end_date", "progress_percent")}),
        ("Commercial", {"fields": ("contract_amount", "currency")}),
        ("Publishing", {"fields": ("is_featured", "is_published", "published_at", "created_by", "updated_by")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )

    def save_model(self, request, obj, form, change):
        if not change or not obj.created_by_id:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)

    @admin.display(boolean=True, ordering="is_published", description="Published")
    def published_status(self, obj):
        return obj.is_published

    @admin.display(
        boolean=True,
        ordering="is_featured",
        description="Featured on homepage",
    )
    def featured_status(self, obj):
        return obj.is_featured
