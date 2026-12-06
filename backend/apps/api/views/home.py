from django.conf import settings
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.api.permissions import (
    PUBLIC_AUTHENTICATION_CLASSES,
    PUBLIC_PERMISSION_CLASSES,
)
from apps.careers.api.serializers import JobOpeningListSerializer
from apps.careers.api.views import DEFAULT_CAREERS_ORDERING, public_job_queryset
from apps.company.api.serializers import CoreValueSerializer
from apps.company.models import CoreValue
from apps.core.api.serializers import HeroSlideSerializer, SiteProfileSerializer
from apps.core.models import HeroSlide, SiteProfile
from apps.news.api.serializers import NewsArticleListSerializer
from apps.news.api.views import DEFAULT_NEWS_ORDERING
from apps.news.models import NewsArticle
from apps.pages.api.serializers import HomeAboutTeaserSerializer
from apps.pages.models import ContentPage
from apps.projects.api.serializers import ProjectListSerializer
from apps.projects.api.views import DEFAULT_PROJECT_ORDERING, public_project_queryset

FEATURED_PROJECTS_LIMIT = 6
CORE_VALUES_LIMIT = 8
LATEST_NEWS_LIMIT = 5
OPEN_JOBS_LIMIT = 5


def _public_hero_slides():
    return (
        HeroSlide.objects.filter(is_active=True)
        .only(
            "heading",
            "subheading",
            "image",
            "image_alt",
            "button_label",
            "button_url",
            "display_order",
        )
        .order_by("display_order", "pk")
    )


def _about_teaser_page():
    return (
        ContentPage.objects.filter(
            status=ContentPage.Status.PUBLISHED,
            slug=settings.HOME_ABOUT_PAGE_SLUG,
        )
        .only("title", "slug", "introduction", "banner_image")
        .first()
    )


def _featured_projects():
    return public_project_queryset().filter(is_featured=True).order_by(
        *DEFAULT_PROJECT_ORDERING
    )[:FEATURED_PROJECTS_LIMIT]


def _public_core_values():
    return (
        CoreValue.objects.filter(is_active=True)
        .only("title", "slug", "description", "icon", "display_order")
        .order_by("display_order", "pk")[:CORE_VALUES_LIMIT]
    )


def _latest_news():
    return (
        NewsArticle.objects.filter(status=NewsArticle.Status.PUBLISHED)
        .only(
            "title",
            "slug",
            "content_type",
            "summary",
            "published_at",
            "created_at",
        )
        .order_by(*DEFAULT_NEWS_ORDERING)[:LATEST_NEWS_LIMIT]
    )


def _open_jobs():
    return public_job_queryset().order_by(*DEFAULT_CAREERS_ORDERING)[
        :OPEN_JOBS_LIMIT
    ]


class HomeView(APIView):
    authentication_classes = PUBLIC_AUTHENTICATION_CLASSES
    permission_classes = PUBLIC_PERMISSION_CLASSES
    http_method_names = ["get", "head", "options"]

    def get(self, request, *args, **kwargs):
        context = {"request": request}
        payload = {
            "site_profile": self._serialize_site_profile(context),
            "hero_slides": self._serialize_hero_slides(context),
            "about_teaser": self._serialize_about_teaser(context),
            "featured_projects": self._serialize_featured_projects(context),
            "core_values": self._serialize_core_values(context),
            "latest_news": self._serialize_latest_news(context),
        }
        if settings.HOME_INCLUDE_OPEN_JOBS:
            payload["open_jobs"] = self._serialize_open_jobs(context)
        return Response(payload)

    def _serialize_site_profile(self, context):
        profile = SiteProfile.objects.order_by("pk").first()
        if profile is None:
            return None
        return SiteProfileSerializer(profile, context=context).data

    def _serialize_hero_slides(self, context):
        return HeroSlideSerializer(
            _public_hero_slides(), many=True, context=context
        ).data

    def _serialize_about_teaser(self, context):
        page = _about_teaser_page()
        if page is None:
            return None
        return HomeAboutTeaserSerializer(page, context=context).data

    def _serialize_featured_projects(self, context):
        return ProjectListSerializer(
            _featured_projects(), many=True, context=context
        ).data

    def _serialize_core_values(self, context):
        return CoreValueSerializer(
            _public_core_values(), many=True, context=context
        ).data

    def _serialize_latest_news(self, context):
        return NewsArticleListSerializer(
            _latest_news(), many=True, context=context
        ).data

    def _serialize_open_jobs(self, context):
        return JobOpeningListSerializer(
            _open_jobs(), many=True, context=context
        ).data
