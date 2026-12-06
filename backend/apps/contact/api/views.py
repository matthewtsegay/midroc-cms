from django.db.models import F, Prefetch
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.api.pagination import CmsPageNumberPagination
from apps.api.throttling import CONTACT_THROTTLE_SCOPE, ContactInquiryThrottle
from apps.contact.models import ContactChannel, OfficeLocation

from .serializers import (
    ContactInquiryCreatedSerializer,
    ContactInquiryCreateSerializer,
    OfficeLocationSerializer,
)


class PublicReadOnlyMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]


class OfficeLocationListView(PublicReadOnlyMixin, generics.ListAPIView):
    serializer_class = OfficeLocationSerializer
    pagination_class = CmsPageNumberPagination
    queryset = (
        OfficeLocation.objects.filter(is_active=True)
        .only(
            "name",
            "address",
            "city",
            "country",
            "map_embed_url",
            "latitude",
            "longitude",
            "is_primary",
        )
        .prefetch_related(
            Prefetch(
                "channels",
                queryset=ContactChannel.objects.filter(is_public=True)
                # Include the FK so prefetch assignment does not reload each channel.
                .only(
                    "office",
                    "channel_type",
                    "label",
                    "value",
                    "display_order",
                )
                .order_by("display_order", "pk"),
                to_attr="public_channels",
            )
        )
        .order_by(F("is_primary").desc(), "name", "pk")
    )


class ContactInquiryCreateView(generics.CreateAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["post", "options"]
    serializer_class = ContactInquiryCreateSerializer
    throttle_classes = [ContactInquiryThrottle]
    throttle_scope = CONTACT_THROTTLE_SCOPE

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        inquiry = serializer.save()
        acknowledgement = ContactInquiryCreatedSerializer(inquiry)
        return Response(acknowledgement.data, status=status.HTTP_201_CREATED)
