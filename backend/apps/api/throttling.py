from rest_framework.throttling import ScopedRateThrottle

ANONYMOUS_THROTTLE_SCOPE = "anon"
CONTACT_THROTTLE_SCOPE = "contact"


class ContactInquiryThrottle(ScopedRateThrottle):
    scope = CONTACT_THROTTLE_SCOPE
