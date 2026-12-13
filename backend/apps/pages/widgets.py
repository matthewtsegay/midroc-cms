from django import forms


class RichTextAdminWidget(forms.Textarea):
    """Lightweight rich-text widget for Django admin (no external Python deps)."""

    @property
    def media(self):
        return forms.Media(
            css={"all": ("pages/admin/richtext.css",)},
            js=("pages/admin/richtext.js",),
        )

    def __init__(self, attrs=None):
        base = {"class": "js-richtext-admin", "rows": 14}
        if attrs:
            base.update(attrs)
        super().__init__(attrs=base)
