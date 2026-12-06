from django.conf import settings
from django.urls import path

from .views import ContactInquiryCreateView, OfficeLocationListView

app_name = "contact_api"

urlpatterns = [
    path(
        "contact/locations/",
        OfficeLocationListView.as_view(),
        name="office-location-list",
    ),
]

if getattr(settings, "CONTACT_INQUIRY_API_ENABLED", False):
    urlpatterns.append(
        path(
            "contact/inquiries/",
            ContactInquiryCreateView.as_view(),
            name="contact-inquiry-create",
        )
    )
