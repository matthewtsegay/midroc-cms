from urllib.parse import unquote, urlsplit, urlunsplit

from django.core.exceptions import ValidationError
from django.core.validators import URLValidator

EXTERNAL_URL_VALIDATOR = URLValidator(schemes=["http", "https"])


def has_unsafe_characters(value):
    return any(ord(character) < 32 or ord(character) == 127 for character in value)


def normalize_internal_path(value):
    if not value:
        return None

    if has_unsafe_characters(value) or "\\" in value:
        return None

    trimmed = value.strip()
    if not trimmed:
        return None

    decoded = unquote(trimmed)
    if has_unsafe_characters(decoded) or "\\" in decoded:
        return None
    if decoded.startswith("//"):
        return None

    parsed = urlsplit(trimmed)
    if parsed.scheme or parsed.netloc:
        return None

    path = unquote(parsed.path) or "/"
    if not path.startswith("/"):
        path = f"/{path}"
    if path != "/":
        path = path.rstrip("/")

    query_and_fragment = urlunsplit(("", "", "", parsed.query, parsed.fragment))
    return f"{path}{query_and_fragment}"


def normalize_external_url(value):
    if not value:
        return None

    if has_unsafe_characters(value) or "\\" in value:
        return None

    trimmed = value.strip()
    if not trimmed:
        return None

    decoded = unquote(trimmed)
    if has_unsafe_characters(decoded) or "\\" in decoded:
        return None

    try:
        EXTERNAL_URL_VALIDATOR(trimmed)
    except ValidationError:
        return None

    return trimmed
