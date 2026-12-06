from datetime import datetime, time, timedelta, timezone as dt_timezone

from django.db.models import F, Prefetch
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny

from apps.api.filters import choice_values, parse_boolean, parse_date_value, validate_choice
from apps.api.pagination import CmsPageNumberPagination
from apps.projects.models import Project, ProjectCategory, ProjectImage

from .serializers import (
    ProjectCategorySerializer,
    ProjectDetailSerializer,
    ProjectListSerializer,
)

DEFAULT_PROJECT_ORDERING = (
    F("published_at").desc(nulls_last=True),
    "-created_at",
    "-pk",
)

ASCENDING_PROJECT_ORDERING = (
    F("published_at").asc(nulls_last=True),
    "created_at",
    "pk",
)

ORDERING_CHOICES = {"-published_at", "published_at", "title", "category"}


class PublicReadOnlyMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]


def date_boundary(value, *, field_name, next_day=False):
    parsed = parse_date_value(value, field_name=field_name)
    boundary_date = parsed + timedelta(days=1) if next_day else parsed
    return datetime.combine(boundary_date, time.min, tzinfo=dt_timezone.utc)


def validate_status(value):
    raw = str(value).strip()
    if not raw:
        allowed = ", ".join(choice_values(Project.Status.choices))
        raise ValidationError({"status": f"Must be one of {allowed}."})
    return validate_choice(raw, Project.Status.choices, field_name="status")


def apply_project_ordering(queryset, value):
    if value in (None, ""):
        return queryset.order_by(*DEFAULT_PROJECT_ORDERING)

    if value not in ORDERING_CHOICES:
        raise ValidationError(
            {
                "ordering": "Must be one of -published_at, published_at, title, category."
            }
        )

    if value == "-published_at":
        return queryset.order_by(*DEFAULT_PROJECT_ORDERING)
    if value == "published_at":
        return queryset.order_by(*ASCENDING_PROJECT_ORDERING)
    if value == "title":
        return queryset.order_by("title", "pk")
    return queryset.order_by("category__name", "pk")


def public_project_queryset(*, include_description=False):
    fields = [
        "title",
        "slug",
        "summary",
        "category",
        "category__name",
        "category__slug",
        "status",
        "location",
        "client",
        "start_date",
        "end_date",
        "progress_percent",
        "is_featured",
        "published_at",
        "created_at",
    ]
    if include_description:
        fields.append("description")

    image_prefetch = Prefetch(
        "images",
        queryset=ProjectImage.objects.order_by("display_order", "pk").only(
            "project",
            "image",
            "alt_text",
            "caption",
            "is_cover",
            "display_order",
        ),
        to_attr="public_images",
    )

    return (
        Project.objects.filter(is_published=True, category__is_active=True)
        .only(*fields)
        .select_related("category")
        .prefetch_related(image_prefetch)
    )


class ProjectCategoryListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = ProjectCategorySerializer
    pagination_class = CmsPageNumberPagination
    queryset = ProjectCategory.objects.filter(is_active=True).only(
        "name",
        "slug",
        "description",
        "display_order",
    ).order_by("display_order", "pk")


class ProjectListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = ProjectListSerializer
    pagination_class = CmsPageNumberPagination

    def get_queryset(self):
        params = self.request.query_params
        queryset = public_project_queryset()

        if "category" in params:
            category = str(params.get("category", "")).strip()
            if not category:
                raise ValidationError({"category": "This field may not be blank."})
            queryset = queryset.filter(category__slug=category)

        if "status" in params:
            status = validate_status(params.get("status", ""))
            queryset = queryset.filter(status=status)

        if "featured" in params:
            featured = parse_boolean(params.get("featured", ""), field_name="featured")
            queryset = queryset.filter(is_featured=featured)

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

        return apply_project_ordering(queryset, params.get("ordering"))


class ProjectDetailView(PublicReadOnlyMixin, generics.RetrieveAPIView):
    serializer_class = ProjectDetailSerializer
    lookup_field = "slug"
    lookup_url_kwarg = "slug"
    queryset = public_project_queryset(include_description=True)
