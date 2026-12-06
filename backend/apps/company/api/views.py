from django.db.models import Prefetch
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny

from apps.api.pagination import CmsPageNumberPagination
from apps.company.models import Award, CoreValue, SisterCompany, SisterCompanySection

from .serializers import (
    AwardSerializer,
    CoreValueSerializer,
    SisterCompanyDetailSerializer,
    SisterCompanyListSerializer,
)


class PublicReadOnlyMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]


def parse_award_year(value):
    raw = str(value).strip()
    if len(raw) != 4 or not raw.isdigit() or int(raw) < 1:
        raise ValidationError({"year": "Must be a valid four-digit year."})
    return int(raw)


class CoreValueListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = CoreValueSerializer
    pagination_class = CmsPageNumberPagination
    queryset = CoreValue.objects.filter(is_active=True).only(
        "title",
        "slug",
        "description",
        "icon",
        "display_order",
    ).order_by("display_order", "pk")


class AwardListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = AwardSerializer
    pagination_class = CmsPageNumberPagination

    def get_queryset(self):
        queryset = Award.objects.filter(is_published=True).only(
            "title",
            "issuing_organization",
            "description",
            "award_date",
            "image",
            "display_order",
        ).order_by("display_order", "pk")

        if "year" in self.request.query_params:
            year = parse_award_year(self.request.query_params.get("year", ""))
            queryset = queryset.filter(award_date__year=year)

        return queryset


# List responses intentionally omit nested sections; the detail view prefetches them.
class SisterCompanyListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = SisterCompanyListSerializer
    pagination_class = CmsPageNumberPagination
    queryset = SisterCompany.objects.filter(is_active=True).only(
        "name",
        "slug",
        "description",
        "logo",
        "website_url",
        "display_order",
    ).order_by("display_order", "pk")


class SisterCompanyDetailView(PublicReadOnlyMixin, generics.RetrieveAPIView):
    serializer_class = SisterCompanyDetailSerializer
    lookup_field = "slug"
    lookup_url_kwarg = "slug"
    queryset = SisterCompany.objects.filter(is_active=True).only(
        "name",
        "slug",
        "description",
        "logo",
        "banner_image",
        "website_url",
        "seo_title",
        "seo_description",
        "display_order",
    ).prefetch_related(
        Prefetch(
            "sections",
            queryset=SisterCompanySection.objects.filter(is_active=True)
            # Include the FK so prefetch assignment does not reload each section.
            .only(
                "sister_company",
                "heading",
                "body",
                "image",
                "image_alt",
                "layout_type",
                "display_order",
            )
            .order_by("display_order", "pk"),
            to_attr="public_sections",
        )
    )
