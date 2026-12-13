import html
from html.parser import HTMLParser
from urllib.parse import urlparse


ALLOWED_TAGS = {
    "p", "br",
    "strong", "b", "em", "i", "u",
    "ul", "ol", "li",
    "h2", "h3", "h4",
    "a", "blockquote",
}
ALLOWED_ATTRS = {
    "a": {"href", "title", "target", "rel"},
}
ALLOWED_PROTOCOLS = {"http", "https", "mailto", "tel"}
SELF_CLOSING = {"br"}


def _is_safe_url(value: str) -> bool:
    value = (value or "").strip()
    if not value:
        return False
    # Allow relative URLs
    if value.startswith("/") and not value.startswith("//"):
        return True
    parsed = urlparse(value)
    if not parsed.scheme:
        return True
    return parsed.scheme.lower() in ALLOWED_PROTOCOLS


class _Sanitizer(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.out = []
        self.skip_depth = 0

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        if tag not in ALLOWED_TAGS:
            # Drop unknown tags but keep their children by not increasing skip.
            return
        if tag in SELF_CLOSING:
            self.out.append(f"<{tag} />")
            return
        clean_attrs = []
        allowed = ALLOWED_ATTRS.get(tag, set())
        for name, value in attrs:
            if name is None:
                continue
            name = name.lower()
            if name not in allowed or value is None:
                continue
            if name == "href" and not _is_safe_url(value):
                continue
            clean_attrs.append((name, value))
        # Ensure safe link behavior for target=_blank
        attr_names = {n for n, _ in clean_attrs}
        if tag == "a" and "target" in attr_names:
            rel = " ".join(v for n, v in clean_attrs if n == "rel").strip()
            rel_parts = {p for p in rel.split() if p}
            rel_parts.update({"noopener", "noreferrer"})
            clean_attrs = [(n, v) for n, v in clean_attrs if n != "rel"]
            clean_attrs.append(("rel", " ".join(sorted(rel_parts))))
        if clean_attrs:
            rendered = "".join(
                f' {name}="{html.escape(value, quote=True)}"' for name, value in clean_attrs
            )
            self.out.append(f"<{tag}{rendered}>")
        else:
            self.out.append(f"<{tag}>")

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in ALLOWED_TAGS and tag not in SELF_CLOSING:
            self.out.append(f"</{tag}>")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_data(self, data):
        self.out.append(html.escape(data))

    def handle_entityref(self, name):
        self.out.append(f"&{name};")

    def handle_charref(self, name):
        self.out.append(f"&#{name};")


def sanitize_rich_text_html(value: str) -> str:
    """Sanitize rich-text HTML using an allowlist.

    Keeps basic formatting tags used by the CMS editor and strips unsafe
    tags/attributes/protocols. Stored content is therefore safe to render.
    """
    if not value:
        return ""
    parser = _Sanitizer()
    parser.feed(value)
    parser.close()
    cleaned = "".join(parser.out).strip()
    # Normalize empty rich-text artifacts
    empty_markers = {
        "<p></p>", "<p><br /></p>", "<p>&nbsp;</p>", "<p> </p>",
        "<div></div>", "<br />",
    }
    if cleaned in empty_markers:
        return ""
    return cleaned
