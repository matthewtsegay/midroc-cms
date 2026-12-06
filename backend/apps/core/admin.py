from django import forms
from django.contrib import admin

from .models import HeroSlide, NavigationItem, NavigationMenu, SiteProfile


class NavigationMenuAdminForm(forms.ModelForm):
    class Meta:
        model = NavigationMenu
        fields = "__all__"
        labels = {"code": "Menu code"}
        help_texts = {
            "code": "Use 'main' for the website's primary header navigation."
        }


class NavigationItemAdminForm(forms.ModelForm):
    class Meta:
        model = NavigationItem
        fields = "__all__"
        labels = {
            "parent": "Parent item",
            "page": "Published page",
            "is_active": "Active",
        }
        help_texts = {
            "parent": "Leave blank for a top-level item. Menus support up to three levels.",
            "link_type": "Choose Page, Internal, External, or None to match the destination.",
            "url": "Required for Internal paths (for example, /projects) and External http(s) links.",
            "is_active": "Inactive items and their descendants are hidden from the public menu.",
        }


@admin.register(SiteProfile)
class SiteProfileAdmin(admin.ModelAdmin):
    list_display = ("company_name", "updated_at")
    readonly_fields = ("updated_at",)

    def has_add_permission(self, request):
        if SiteProfile.objects.exists():
            return False
        return super().has_add_permission(request)


class NavigationItemInline(admin.TabularInline):
    model = NavigationItem
    form = NavigationItemAdminForm
    extra = 0
    fields = ("title", "parent", "link_type", "page", "url", "display_order", "is_active", "open_new_tab")
    autocomplete_fields = ("page", "parent")


@admin.register(NavigationMenu)
class NavigationMenuAdmin(admin.ModelAdmin):
    form = NavigationMenuAdminForm
    list_display = ("name", "code", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "code")
    inlines = [NavigationItemInline]


@admin.register(NavigationItem)
class NavigationItemAdmin(admin.ModelAdmin):
    form = NavigationItemAdminForm
    list_display = ("title", "menu", "parent", "link_type", "display_order", "is_active")
    list_filter = ("menu", "link_type", "is_active")
    search_fields = ("title",)
    autocomplete_fields = ("page",)


@admin.register(HeroSlide)
class HeroSlideAdmin(admin.ModelAdmin):
    list_display = ("heading", "display_order", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("heading",)
    readonly_fields = ("created_at",)
    ordering = ("display_order",)
