from django.db.models import Prefetch
from django.http import Http404
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.core.models import NavigationItem, NavigationMenu, SiteProfile
from apps.core.navigation_urls import normalize_external_url, normalize_internal_path
from apps.pages.models import ContentPage

from .serializers import (
    NavigationMenuTreeSerializer,
    SiteProfileSerializer,
)

MAX_NAVIGATION_DEPTH = 3


def _resolve_item_destination(item):
    link_type = item.link_type

    if link_type == NavigationItem.LinkType.PAGE:
        page = item.page
        if page is None or page.status != ContentPage.Status.PUBLISHED:
            return None
        return {
            "href": f"/pages/{page.slug}",
            "page_slug": page.slug,
            "include_page_slug": True,
        }

    if link_type == NavigationItem.LinkType.INTERNAL:
        href = normalize_internal_path(item.url)
        if href is None:
            return None
        return {"href": href, "page_slug": None, "include_page_slug": False}

    if link_type == NavigationItem.LinkType.EXTERNAL:
        href = normalize_external_url(item.url)
        if href is None:
            return None
        return {"href": href, "page_slug": None, "include_page_slug": False}

    if link_type == NavigationItem.LinkType.NONE:
        return {"href": None, "page_slug": None, "include_page_slug": True}

    return None


def _active_items_queryset(menu):
    return (
        NavigationItem.objects.filter(menu=menu, is_active=True)
        .select_related("page")
        .order_by("display_order", "pk")
    )


def _root_items_queryset(menu):
    third_level_prefetch = Prefetch(
        "children",
        queryset=_active_items_queryset(menu),
        to_attr="public_children",
    )
    second_level_prefetch = Prefetch(
        "children",
        queryset=_active_items_queryset(menu).prefetch_related(third_level_prefetch),
        to_attr="public_children",
    )
    return _active_items_queryset(menu).filter(parent__isnull=True).prefetch_related(
        second_level_prefetch
    )


def _build_navigation_item(item, menu_id, depth):
    if depth > MAX_NAVIGATION_DEPTH or item.menu_id != menu_id:
        return None

    destination = _resolve_item_destination(item)
    if destination is None:
        return None

    data = {
        "title": item.title,
        "link_type": item.link_type,
    }
    if destination["include_page_slug"]:
        data["page_slug"] = destination["page_slug"]
    data["href"] = destination["href"]
    data["open_new_tab"] = item.open_new_tab
    data["display_order"] = item.display_order

    children = []
    if depth < MAX_NAVIGATION_DEPTH:
        for child in getattr(item, "public_children", []):
            child_data = _build_navigation_item(child, menu_id, depth + 1)
            if child_data is not None:
                children.append(child_data)
    data["children"] = children

    return data


class SiteProfileView(generics.RetrieveAPIView):
    serializer_class = SiteProfileSerializer
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]

    def get_object(self):
        profile = SiteProfile.objects.first()
        if profile is None:
            raise Http404
        return profile


class NavigationView(generics.RetrieveAPIView):
    queryset = NavigationMenu.objects.filter(is_active=True)
    serializer_class = NavigationMenuTreeSerializer
    lookup_field = "code"
    lookup_url_kwarg = "code"
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]

    def get_object(self):
        menu = super().get_object()
        items = []
        for item in _root_items_queryset(menu):
            item_data = _build_navigation_item(item, menu.pk, 1)
            if item_data is not None:
                items.append(item_data)
        menu.public_items = items
        return menu
