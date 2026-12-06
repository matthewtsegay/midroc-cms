from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import TestCase

from apps.contact.models import ContactInquiry, OfficeLocation


class OfficeLocationTests(TestCase):
    def test_single_primary(self):
        OfficeLocation.objects.create(name="A", address="addr", is_primary=True)
        second = OfficeLocation(name="B", address="addr2", is_primary=True)
        with self.assertRaises(Exception):
            second.save()


class ContactInquiryTests(TestCase):
    def test_assign_user(self):
        User = get_user_model()
        u = User.objects.create_user(username="u1", password="pass")
        ci = ContactInquiry.objects.create(full_name="F", email="a@b.com", subject="S", message="M", assigned_to=u)
        self.assertEqual(ci.assigned_to, u)
