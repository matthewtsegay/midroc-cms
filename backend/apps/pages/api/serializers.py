from rest_framework import serializers

from apps.pages.models import ContentPage, ContentSection


class ContentSectionSerializer(serializers.ModelSerializer):
    heading = serializers.CharField(read_only=True)
    body = serializers.CharField(read_only=True)
    image = serializers.ImageField(read_only=True, use_url=True)
    image_alt = serializers.CharField(read_only=True)
    layout_type = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = ContentSection
        fields = [
            "heading",
            "body",
            "image",
            "image_alt",
            "layout_type",
            "display_order",
        ]


class ContentPageDetailSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    introduction = serializers.CharField(read_only=True)
    banner_image = serializers.ImageField(read_only=True, use_url=True)
    seo_title = serializers.CharField(read_only=True)
    seo_description = serializers.CharField(read_only=True)
    published_at = serializers.DateTimeField(read_only=True)
    sections = serializers.SerializerMethodField()

    class Meta:
        model = ContentPage
        fields = [
            "title",
            "slug",
            "introduction",
            "banner_image",
            "seo_title",
            "seo_description",
            "published_at",
            "sections",
        ]

    def get_sections(self, obj):
        sections = getattr(obj, "public_sections", None)
        if sections is None:
            sections = obj.sections.filter(is_active=True).order_by(
                "display_order", "pk"
            )
        return ContentSectionSerializer(
            sections, many=True, context=self.context
        ).data


class HomeAboutTeaserSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    introduction = serializers.CharField(read_only=True)
    banner_image = serializers.ImageField(read_only=True, use_url=True)
    href = serializers.SerializerMethodField()

    class Meta:
        model = ContentPage
        fields = [
            "title",
            "slug",
            "introduction",
            "banner_image",
            "href",
        ]

    def get_href(self, obj):
        return f"/pages/{obj.slug}"
