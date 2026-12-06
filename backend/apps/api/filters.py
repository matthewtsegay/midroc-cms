from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError

TRUE_VALUES = {"true", "1"}
FALSE_VALUES = {"false", "0"}


def parse_boolean(value, *, field_name):
    if isinstance(value, bool):
        return value

    normalized = str(value).strip().lower()
    if normalized in TRUE_VALUES:
        return True
    if normalized in FALSE_VALUES:
        return False

    raise ValidationError({field_name: "Must be true, false, 1, or 0."})


def parse_date_value(value, *, field_name):
    if hasattr(value, "year") and hasattr(value, "month") and hasattr(value, "day"):
        return value

    try:
        parsed = parse_date(str(value).strip())
    except (TypeError, ValueError):
        parsed = None
    if parsed is None:
        raise ValidationError(
            {field_name: "Must be a valid date in YYYY-MM-DD format."}
        )
    return parsed


def choice_values(choices):
    values = []
    for choice in choices:
        if isinstance(choice, (tuple, list)):
            value = choice[0]
        else:
            value = choice.value if hasattr(choice, "value") else choice
        if value not in values:
            values.append(value)
    return values


def validate_choice(value, choices, *, field_name):
    if value is None or value == "":
        return None

    allowed = choice_values(choices)
    if value not in allowed:
        allowed_text = ", ".join(str(item) for item in allowed)
        raise ValidationError({field_name: f"Must be one of {allowed_text}."})
    return value
