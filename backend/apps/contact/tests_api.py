import importlib
from decimal import Decimal

from django.conf import settings
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import (
    NoReverseMatch,
    Resolver404,
    clear_url_caches,
    resolve,
    reverse,
)
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework.throttling import SimpleRateThrottle

from apps.api import urls as api_urls
from apps.contact.api import urls as contact_api_urls
from apps.contact.models import ContactChannel, ContactInquiry, OfficeLocation
from config import urls as root_urls

LOCATION_PUBLIC_FIELDS = {
    "name",
    "address",
    "city",
    "country",
    "map_embed_url",
    "latitude",
    "longitude",
    "is_primary",
    "channels",
}

CHANNEL_PUBLIC_FIELDS = {
    "channel_type",
    "label",
    "value",
    "display_order",
}

EXCLUDED_LOCATION_FIELDS = {
    "id",
    "is_active",
}

EXCLUDED_CHANNEL_FIELDS = {
    "id",
    "office",
    "is_public",
}

VALID_INQUIRY_PAYLOAD = {
    "full_name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+123456789",
    "subject": "Project enquiry",
    "message": "Please contact me about a project.",
}

NO_THROTTLE_SETTINGS = {
    **settings.REST_FRAMEWORK,
    "DEFAULT_THROTTLE_CLASSES": [],
}


def reload_url_configuration():
    importlib.reload(contact_api_urls)
    importlib.reload(api_urls)
    importlib.reload(root_urls)
    clear_url_caches()


def create_office(
    name,
    *,
    address=None,
    city="Addis Ababa",
    country="Ethiopia",
    map_embed_url="https://maps.example.com/embed",
    latitude=Decimal("9.030000"),
    longitude=Decimal("38.740000"),
    is_primary=False,
    is_active=True,
):
    return OfficeLocation.objects.create(
        name=name,
        address=address or f"{name} address",
        city=city,
        country=country,
        map_embed_url=map_embed_url,
        latitude=latitude,
        longitude=longitude,
        is_primary=is_primary,
        is_active=is_active,
    )


def create_channel(
    office,
    *,
    channel_type=ContactChannel.ChannelType.PHONE,
    label="Reception",
    value="+251111111111",
    display_order=0,
    is_public=True,
):
    return ContactChannel.objects.create(
        office=office,
        channel_type=channel_type,
        label=label,
        value=value,
        display_order=display_order,
        is_public=is_public,
    )


class ContactApiTestCase(APITestCase):
    def setUp(self):
        super().setUp()
        SimpleRateThrottle.cache.clear()

    def set_contact_inquiry_flag(self, enabled):
        flag_override = override_settings(CONTACT_INQUIRY_API_ENABLED=enabled)
        flag_override.enable()
        self.addCleanup(self.restore_url_configuration, flag_override)
        reload_url_configuration()
        SimpleRateThrottle.cache.clear()

    def restore_url_configuration(self, flag_override):
        flag_override.disable()
        reload_url_configuration()
        SimpleRateThrottle.cache.clear()


@override_settings(REST_FRAMEWORK=NO_THROTTLE_SETTINGS)
class ContactLocationApiTests(ContactApiTestCase):
    def test_active_location_appears_with_public_fields(self):
        office = create_office("Head Office", is_primary=True)
        create_channel(office)

        response = self.client.get("/api/v1/contact/locations/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        location = response.data["results"][0]
        self.assertEqual(set(location.keys()), LOCATION_PUBLIC_FIELDS)
        self.assertEqual(location["name"], "Head Office")
        self.assertEqual(location["map_embed_url"], "https://maps.example.com/embed")
        self.assertEqual(location["latitude"], "9.030000")
        self.assertEqual(location["longitude"], "38.740000")
        self.assertTrue(location["is_primary"])

        channel = location["channels"][0]
        self.assertEqual(set(channel.keys()), CHANNEL_PUBLIC_FIELDS)
        for field in EXCLUDED_LOCATION_FIELDS:
            self.assertNotIn(field, location)
        for field in EXCLUDED_CHANNEL_FIELDS:
            self.assertNotIn(field, channel)

    def test_inactive_location_is_omitted(self):
        create_office("Active Office")
        create_office("Inactive Office", is_active=False)

        response = self.client.get("/api/v1/contact/locations/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            [item["name"] for item in response.data["results"]],
            ["Active Office"],
        )

    def test_only_public_channels_appear(self):
        office = create_office("Head Office")
        create_channel(office, label="Public", value="public-value", is_public=True)
        create_channel(office, label="Private", value="private-value", is_public=False)

        response = self.client.get("/api/v1/contact/locations/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        channels = response.data["results"][0]["channels"]
        self.assertEqual([channel["label"] for channel in channels], ["Public"])
        self.assertNotIn("private-value", str(response.data))

    def test_nested_channels_are_ordered_by_display_order_then_pk(self):
        office = create_office("Head Office")
        third = create_channel(office, label="Third", display_order=2)
        first = create_channel(office, label="First", display_order=0)
        second = create_channel(office, label="Second", display_order=1)

        response = self.client.get("/api/v1/contact/locations/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        channels = response.data["results"][0]["channels"]
        self.assertEqual(
            [channel["label"] for channel in channels],
            ["First", "Second", "Third"],
        )
        self.assertNotEqual(first.pk, second.pk)
        self.assertNotEqual(second.pk, third.pk)

    def test_locations_are_ordered_primary_first_then_name(self):
        create_office("Alpha Office")
        create_office("Zulu Head Office", is_primary=True)
        create_office("Beta Office")

        response = self.client.get("/api/v1/contact/locations/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["name"] for item in response.data["results"]],
            ["Zulu Head Office", "Alpha Office", "Beta Office"],
        )

    def test_empty_locations_return_paginated_empty_result(self):
        create_office("Inactive Office", is_active=False)

        response = self.client.get("/api/v1/contact/locations/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            set(response.data.keys()),
            {"count", "next", "previous", "results"},
        )
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_pagination_works(self):
        for index in range(13):
            create_office(f"Office {index:02d}")

        first_page = self.client.get("/api/v1/contact/locations/")
        second_page = self.client.get("/api/v1/contact/locations/?page=2")
        sized_page = self.client.get("/api/v1/contact/locations/?page_size=2")

        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertEqual(len(sized_page.data["results"]), 2)

    def test_only_get_is_supported(self):
        create_office("Head Office")

        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)(
                "/api/v1/contact/locations/", {}
            )
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

        self.assertEqual(
            self.client.head("/api/v1/contact/locations/").status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.options("/api/v1/contact/locations/").status_code,
            status.HTTP_200_OK,
        )

    def test_location_route_reverses_and_resolves(self):
        self.assertEqual(
            reverse("contact_api:office-location-list"),
            "/api/v1/contact/locations/",
        )
        self.assertIsNotNone(resolve("/api/v1/contact/locations/").func)

    def test_query_count_does_not_grow_with_locations_or_channels(self):
        first_office = create_office("First Office")
        create_channel(first_office, label="First Channel")

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/contact/locations/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 7):
            office = create_office(f"Office {index}")
            create_channel(office, label=f"Channel {index}-a", display_order=0)
            create_channel(office, label=f"Channel {index}-b", display_order=1)

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/contact/locations/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)


class ContactInquiryDisabledApiTests(ContactApiTestCase):
    def setUp(self):
        super().setUp()
        self.set_contact_inquiry_flag(False)

    def test_feature_flag_disabled_returns_404(self):
        response = self.client.post(
            "/api/v1/contact/inquiries/",
            VALID_INQUIRY_PAYLOAD,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_disabled_route_is_not_registered(self):
        with self.assertRaises(Resolver404):
            resolve("/api/v1/contact/inquiries/")
        with self.assertRaises(NoReverseMatch):
            reverse("contact_api:contact-inquiry-create")

    def test_contact_inquiry_flag_is_disabled_by_default(self):
        self.assertFalse(settings.CONTACT_INQUIRY_API_ENABLED)


class ContactInquiryEnabledApiTests(ContactApiTestCase):
    def setUp(self):
        super().setUp()
        self.set_contact_inquiry_flag(True)

    def test_valid_submission_returns_201_and_creates_record(self):
        response = self.client.post(
            "/api/v1/contact/inquiries/",
            VALID_INQUIRY_PAYLOAD,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(set(response.data.keys()), {"id", "status", "created_at"})
        self.assertEqual(response.data["status"], ContactInquiry.Status.NEW)
        self.assertEqual(ContactInquiry.objects.count(), 1)

        inquiry = ContactInquiry.objects.get()
        self.assertEqual(inquiry.full_name, "Jane Doe")
        self.assertEqual(inquiry.email, "jane@example.com")
        self.assertEqual(inquiry.phone, "+123456789")
        self.assertEqual(inquiry.subject, "Project enquiry")
        self.assertEqual(inquiry.message, "Please contact me about a project.")
        self.assertEqual(inquiry.status, ContactInquiry.Status.NEW)
        self.assertIsNone(inquiry.assigned_to)

    def test_submitted_values_are_trimmed(self):
        payload = {
            **VALID_INQUIRY_PAYLOAD,
            "full_name": "  Jane Doe  ",
            "email": "  jane@example.com  ",
            "phone": "  +123456789  ",
            "subject": "  Project enquiry  ",
            "message": "  Please contact me about a project.  ",
        }

        response = self.client.post(
            "/api/v1/contact/inquiries/",
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        inquiry = ContactInquiry.objects.get()
        self.assertEqual(inquiry.full_name, "Jane Doe")
        self.assertEqual(inquiry.email, "jane@example.com")
        self.assertEqual(inquiry.phone, "+123456789")
        self.assertEqual(inquiry.subject, "Project enquiry")
        self.assertEqual(inquiry.message, "Please contact me about a project.")

    def test_client_cannot_set_status_timestamps_or_assignment(self):
        payload = {
            **VALID_INQUIRY_PAYLOAD,
            "status": ContactInquiry.Status.CLOSED,
            "created_at": "2000-01-01T00:00:00Z",
            "updated_at": "2000-01-01T00:00:00Z",
            "assigned_to": 1,
        }

        response = self.client.post(
            "/api/v1/contact/inquiries/",
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        inquiry = ContactInquiry.objects.get()
        self.assertEqual(inquiry.status, ContactInquiry.Status.NEW)
        self.assertIsNone(inquiry.assigned_to)
        self.assertNotEqual(inquiry.created_at.year, 2000)
        self.assertNotEqual(inquiry.updated_at.year, 2000)

    def test_invalid_email_returns_400(self):
        payload = {**VALID_INQUIRY_PAYLOAD, "email": "not-an-email"}

        response = self.client.post(
            "/api/v1/contact/inquiries/",
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)
        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_missing_required_fields_return_400(self):
        response = self.client.post(
            "/api/v1/contact/inquiries/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ("full_name", "email", "subject", "message"):
            self.assertIn(field, response.data)
        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_blank_subject_or_message_returns_400(self):
        for field in ("subject", "message"):
            with self.subTest(field=field):
                SimpleRateThrottle.cache.clear()
                payload = {**VALID_INQUIRY_PAYLOAD, field: "   "}
                response = self.client.post(
                    "/api/v1/contact/inquiries/",
                    payload,
                    format="json",
                )
                self.assertEqual(
                    response.status_code,
                    status.HTTP_400_BAD_REQUEST,
                )
                self.assertIn(field, response.data)

        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_excessively_long_input_is_rejected(self):
        cases = {
            "full_name": "x" * 151,
            "subject": "x" * 201,
            "phone": "1" * 31,
        }

        for field, value in cases.items():
            with self.subTest(field=field):
                SimpleRateThrottle.cache.clear()
                payload = {**VALID_INQUIRY_PAYLOAD, field: value}
                response = self.client.post(
                    "/api/v1/contact/inquiries/",
                    payload,
                    format="json",
                )
                self.assertEqual(
                    response.status_code,
                    status.HTTP_400_BAD_REQUEST,
                )
                self.assertIn(field, response.data)

        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_contact_throttle_is_applied(self):
        for index in range(5):
            response = self.client.post(
                "/api/v1/contact/inquiries/",
                {
                    **VALID_INQUIRY_PAYLOAD,
                    "subject": f"Project enquiry {index}",
                },
                format="json",
            )
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        throttled = self.client.post(
            "/api/v1/contact/inquiries/",
            {**VALID_INQUIRY_PAYLOAD, "subject": "Project enquiry throttled"},
            format="json",
        )

        self.assertEqual(
            throttled.status_code,
            status.HTTP_429_TOO_MANY_REQUESTS,
        )
        self.assertEqual(ContactInquiry.objects.count(), 5)

    def test_no_public_inquiry_reads_or_detail_routes(self):
        response = self.client.get("/api/v1/contact/inquiries/")

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertEqual(
            self.client.get("/api/v1/contact/inquiries/1/").status_code,
            status.HTTP_404_NOT_FOUND,
        )

        for method in ("put", "patch", "delete"):
            response = getattr(self.client, method)(
                "/api/v1/contact/inquiries/",
                VALID_INQUIRY_PAYLOAD,
                format="json",
            )
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

    def test_success_response_does_not_expose_submitted_or_internal_data(self):
        response = self.client.post(
            "/api/v1/contact/inquiries/",
            VALID_INQUIRY_PAYLOAD,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        for field in (
            "full_name",
            "email",
            "phone",
            "subject",
            "message",
            "assigned_to",
            "updated_at",
        ):
            self.assertNotIn(field, response.data)
        self.assertNotIn(VALID_INQUIRY_PAYLOAD["message"], str(response.data))

    def test_enabled_routes_reverse_and_resolve(self):
        self.assertEqual(
            reverse("contact_api:office-location-list"),
            "/api/v1/contact/locations/",
        )
        self.assertEqual(
            reverse("contact_api:contact-inquiry-create"),
            "/api/v1/contact/inquiries/",
        )
        self.assertIsNotNone(resolve("/api/v1/contact/inquiries/").func)
