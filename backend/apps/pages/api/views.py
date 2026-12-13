from django.db.models import Prefetch
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.pages.models import ContentPage, ContentSection, ContentSectionImage

from .serializers import ContentPageDetailSerializer


class ContentPageDetailView(generics.RetrieveAPIView):
    queryset = ContentPage.objects.filter(
        status=ContentPage.Status.PUBLISHED
    ).prefetch_related(
        Prefetch(
            "sections",
            queryset=ContentSection.objects.filter(is_active=True).order_by(
                "display_order", "pk"
            ).prefetch_related(
                Prefetch(
                    "images",
                    queryset=ContentSectionImage.objects.order_by("display_order", "pk"),
                    to_attr="public_images",
                )
            ),
            to_attr="public_sections",
        )
    )
    serializer_class = ContentPageDetailSerializer
    lookup_field = "slug"
    lookup_url_kwarg = "slug"
    authentication_classes = []
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]
