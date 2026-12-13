from django.db.models import F
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.api.filters import parse_date_value, validate_choice
from apps.api.pagination import CmsPageNumberPagination
from apps.api.throttling import ContactInquiryThrottle
from apps.careers.models import JobOpening

from .serializers import (
    JobApplicationCreatedSerializer,
    JobApplicationCreateSerializer,
    JobOpeningDetailSerializer,
    JobOpeningListSerializer,
)

DEFAULT_CAREERS_ORDERING = (
    F("published_at").desc(nulls_last=True),
    "-created_at",
    "-pk",
)
ASCENDING_CAREERS_ORDERING = (
    F("published_at").asc(nulls_last=True),
    "created_at",
    "pk",
)
CLOSING_DATE_ORDERING = (
    F("closing_date").asc(nulls_last=True),
    "pk",
)
CLOSING_DATE_DESC_ORDERING = (
    F("closing_date").desc(nulls_last=True),
    "-pk",
)
CAREERS_ORDERING_CHOICES = (
    "-published_at",
    "published_at",
    "closing_date",
    "-closing_date",
    "title",
)


class PublicReadOnlyMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]


def parse_required_text(value, *, field_name):
    raw = str(value).strip()
    if not raw:
        raise ValidationError({field_name: "This field may not be blank."})
    return raw


def validate_employment_type(value):
    raw = parse_required_text(value, field_name="employment_type")
    return validate_choice(
        raw,
        JobOpening.EmploymentType.choices,
        field_name="employment_type",
    )


def apply_careers_ordering(queryset, value):
    ordering = value or "-published_at"
    if ordering not in CAREERS_ORDERING_CHOICES:
        allowed = ", ".join(CAREERS_ORDERING_CHOICES)
        raise ValidationError({"ordering": f"Must be one of {allowed}."})

    if ordering == "-published_at":
        return queryset.order_by(*DEFAULT_CAREERS_ORDERING)
    if ordering == "published_at":
        return queryset.order_by(*ASCENDING_CAREERS_ORDERING)
    if ordering == "closing_date":
        return queryset.order_by(*CLOSING_DATE_ORDERING)
    if ordering == "-closing_date":
        return queryset.order_by(*CLOSING_DATE_DESC_ORDERING)
    return queryset.order_by("title", "pk")


def public_job_queryset(*, include_detail=False):
    fields = [
        "title",
        "slug",
        "department",
        "employment_type",
        "location",
        "description",
        "closing_date",
        "published_at",
        "created_at",
    ]
    if include_detail:
        fields.append("requirements")

    return JobOpening.objects.filter(status=JobOpening.Status.OPEN).only(*fields)


class JobOpeningListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = JobOpeningListSerializer
    pagination_class = CmsPageNumberPagination

    def get_queryset(self):
        queryset = public_job_queryset()
        params = self.request.query_params

        if "department" in params:
            department = parse_required_text(
                params.get("department", ""),
                field_name="department",
            )
            queryset = queryset.filter(department__iexact=department)

        if "employment_type" in params:
            employment_type = validate_employment_type(
                params.get("employment_type", "")
            )
            queryset = queryset.filter(employment_type=employment_type)

        if "location" in params:
            location = parse_required_text(
                params.get("location", ""),
                field_name="location",
            )
            queryset = queryset.filter(location__icontains=location)

        if "closing_before" in params:
            closing_before = parse_date_value(
                params.get("closing_before", ""),
                field_name="closing_before",
            )
            queryset = queryset.filter(closing_date__lt=closing_before)

        if "closing_after" in params:
            closing_after = parse_date_value(
                params.get("closing_after", ""),
                field_name="closing_after",
            )
            queryset = queryset.filter(closing_date__gt=closing_after)

        return apply_careers_ordering(queryset, params.get("ordering"))


class JobOpeningDetailView(PublicReadOnlyMixin, generics.RetrieveAPIView):
    serializer_class = JobOpeningDetailSerializer
    lookup_field = "slug"
    lookup_url_kwarg = "slug"
    queryset = public_job_queryset(include_detail=True)


class JobApplicationCreateView(generics.CreateAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["post", "options"]
    serializer_class = JobApplicationCreateSerializer
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [ContactInquiryThrottle]
    throttle_scope = "contact"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        application = serializer.save()
        return Response(
            JobApplicationCreatedSerializer(application).data,
            status=status.HTTP_201_CREATED,
        )
