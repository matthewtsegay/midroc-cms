from django.contrib import admin

from .models import ContactChannel, ContactInquiry, OfficeLocation


class ContactChannelInline(admin.TabularInline):
    model = ContactChannel
    extra = 0
    fields = ("channel_type", "label", "value", "display_order", "is_public")


@admin.register(OfficeLocation)
class OfficeLocationAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "country", "is_primary", "is_active")
    list_filter = ("is_active", "is_primary")
    search_fields = ("name", "city", "country")
    inlines = [ContactChannelInline]


@admin.register(ContactInquiry)
class ContactInquiryAdmin(admin.ModelAdmin):
    list_display = ("full_name", "email", "subject", "status", "assigned_to", "created_at")
    list_filter = ("status",)
    search_fields = ("full_name", "email", "subject")
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (None, {"fields": ("full_name", "email", "phone", "subject", "message")}),
        ("Management", {"fields": ("status", "assigned_to")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )
