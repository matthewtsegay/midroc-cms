from django.contrib import admin

from .models import JobApplication, JobOpening


@admin.register(JobOpening)
class JobOpeningAdmin(admin.ModelAdmin):
    list_display = ("title", "department", "employment_type", "status", "closing_date", "published_at", "created_at")
    list_filter = ("status", "employment_type")
    search_fields = ("title", "department", "location")
    readonly_fields = ("created_at", "created_by")
    prepopulated_fields = {"slug": ("title",)}
    fieldsets = (
        (None, {"fields": ("title", "slug", "department", "employment_type", "location", "status")}),
        ("Content", {"fields": ("description", "requirements")}),
        ("Dates", {"fields": ("closing_date", "published_at", "created_at")}),
        ("Audit", {"fields": ("created_by",)}),
    )

    def save_model(self, request, obj, form, change):
        if not change or not obj.created_by_id:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(JobApplication)
class JobApplicationAdmin(admin.ModelAdmin):
    list_display = (
        "full_name",
        "email",
        "phone",
        "job_opening",
        "current_role",
        "years_of_experience",
        "status",
        "created_at",
    )
    list_filter = ("status", "job_opening")
    search_fields = ("full_name", "email", "phone", "current_role", "location")
    readonly_fields = ("created_at", "cv")
    fieldsets = (
        (
            "Applicant",
            {
                "fields": (
                    "job_opening",
                    "full_name",
                    "email",
                    "phone",
                    "location",
                    "current_role",
                    "years_of_experience",
                    "linkedin_url",
                    "cv",
                )
            },
        ),
        ("Management", {"fields": ("status", "created_at")}),
    )
