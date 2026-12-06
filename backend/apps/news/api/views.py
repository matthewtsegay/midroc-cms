from datetime import datetime, time, timedelta, timezone as dt_timezone

from django.db.models import F, Prefetch
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny

from apps.api.filters import parse_date_value, validate_choice
from apps.api.pagination import CmsPageNumberPagination
from apps.news.models import NewsArticle, NewsMedia

from .serializers import (
    NewsArticleDetailSerializer,
    NewsArticleListSerializer,
    VideoSerializer,
)

DEFAULT_NEWS_ORDERING = (
    F("published_at").desc(nulls_last=True),
    "-created_at",
    "-pk",
)
ASCENDING_NEWS_ORDERING = (
    F("published_at").asc(nulls_last=True),
    "created_at",
    "pk",
)
NEWS_ORDERING_CHOICES = ("-published_at", "published_at", "title")

DEFAULT_VIDEO_ORDERING = (
    F("article__published_at").desc(nulls_last=True),
    "display_order",
    "pk",
)
ASCENDING_VIDEO_ORDERING = (
    F("article__published_at").asc(nulls_last=True),
    "display_order",
    "pk",
)
VIDEO_ORDERING_CHOICES = (
    "-published_at",
    "published_at",
    "display_order",
    "-display_order",
    "article_title",
)


class PublicReadOnlyMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]


def parse_year(value):
    raw = str(value).strip()
    if len(raw) != 4 or not raw.isdigit() or int(raw) < 1:
        raise ValidationError({"year": "Must be a valid four-digit year."})
    return int(raw)


def date_boundary(value, *, field_name, next_day=False):
    parsed = parse_date_value(value, field_name=field_name)
    boundary_date = parsed + timedelta(days=1) if next_day else parsed
    return datetime.combine(boundary_date, time.min, tzinfo=dt_timezone.utc)


def validate_content_type(value):
    raw = str(value).strip()
    if not raw:
        raise ValidationError({"content_type": "This field may not be blank."})
    return validate_choice(
        raw,
        NewsArticle.ContentType.choices,
        field_name="content_type",
    )


def apply_news_ordering(queryset, value):
    ordering = value or "-published_at"
    if ordering not in NEWS_ORDERING_CHOICES:
        allowed = ", ".join(NEWS_ORDERING_CHOICES)
        raise ValidationError({"ordering": f"Must be one of {allowed}."})

    if ordering == "-published_at":
        return queryset.order_by(*DEFAULT_NEWS_ORDERING)
    if ordering == "published_at":
        return queryset.order_by(*ASCENDING_NEWS_ORDERING)
    return queryset.order_by("title", "pk")


def apply_video_ordering(queryset, value):
    ordering = value or "-published_at"
    if ordering not in VIDEO_ORDERING_CHOICES:
        allowed = ", ".join(VIDEO_ORDERING_CHOICES)
        raise ValidationError({"ordering": f"Must be one of {allowed}."})

    if ordering == "-published_at":
        return queryset.order_by(*DEFAULT_VIDEO_ORDERING)
    if ordering == "published_at":
        return queryset.order_by(*ASCENDING_VIDEO_ORDERING)
    if ordering == "display_order":
        return queryset.order_by("display_order", "pk")
    if ordering == "-display_order":
        return queryset.order_by("-display_order", "-pk")
    return queryset.order_by("article__title", "pk")


class NewsArticleListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = NewsArticleListSerializer
    pagination_class = CmsPageNumberPagination

    def get_queryset(self):
        queryset = NewsArticle.objects.filter(status=NewsArticle.Status.PUBLISHED).only(
            "title",
            "slug",
            "content_type",
            "summary",
            "published_at",
            "created_at",
        )
        params = self.request.query_params

        if "content_type" in params:
            queryset = queryset.filter(
                content_type=validate_content_type(params.get("content_type", ""))
            )

        if "published_from" in params:
            lower_bound = date_boundary(
                params.get("published_from", ""),
                field_name="published_from",
            )
            queryset = queryset.filter(published_at__gte=lower_bound)

        if "published_to" in params:
            upper_bound = date_boundary(
                params.get("published_to", ""),
                field_name="published_to",
                next_day=True,
            )
            queryset = queryset.filter(published_at__lt=upper_bound)

        if "year" in params:
            queryset = queryset.filter(published_at__year=parse_year(params.get("year", "")))

        return apply_news_ordering(queryset, params.get("ordering"))


class NewsArticleDetailView(PublicReadOnlyMixin, generics.RetrieveAPIView):
    serializer_class = NewsArticleDetailSerializer
    lookup_field = "slug"
    lookup_url_kwarg = "slug"
    queryset = (
        NewsArticle.objects.filter(status=NewsArticle.Status.PUBLISHED)
        .only(
            "title",
            "slug",
            "content_type",
            "summary",
            "body",
            "published_at",
            "created_at",
        )
        .prefetch_related(
            Prefetch(
                "media",
                queryset=NewsMedia.objects.order_by("display_order", "pk").only(
                    "article",
                    "media_type",
                    "file",
                    "external_url",
                    "caption",
                    "display_order",
                ),
                to_attr="public_media",
            )
        )
    )


class VideoListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = VideoSerializer
    pagination_class = CmsPageNumberPagination

    def get_queryset(self):
        queryset = (
            NewsMedia.objects.filter(
                media_type=NewsMedia.MediaType.VIDEO,
                article__status=NewsArticle.Status.PUBLISHED,
            )
            .select_related("article")
            .only(
                "article",
                "external_url",
                "caption",
                "display_order",
                "article__title",
                "article__slug",
                "article__published_at",
            )
        )
        params = self.request.query_params

        if "article" in params:
            queryset = queryset.filter(article__slug=params.get("article", ""))

        if "published_from" in params:
            lower_bound = date_boundary(
                params.get("published_from", ""),
                field_name="published_from",
            )
            queryset = queryset.filter(article__published_at__gte=lower_bound)

        if "published_to" in params:
            upper_bound = date_boundary(
                params.get("published_to", ""),
                field_name="published_to",
                next_day=True,
            )
            queryset = queryset.filter(article__published_at__lt=upper_bound)

        return apply_video_ordering(queryset, params.get("ordering"))
