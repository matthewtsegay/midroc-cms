from rest_framework import serializers

from apps.pages.models import ContentPage, ContentSection, ContentSectionImage


class ContentSectionImageSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(read_only=True, use_url=True)
    image_alt = serializers.CharField(read_only=True)
    caption = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = ContentSectionImage
        fields = [
            "image",
            "image_alt",
            "caption",
            "display_order",
        ]


class ContentSectionSerializer(serializers.ModelSerializer):
    heading = serializers.CharField(read_only=True)
    body = serializers.CharField(read_only=True)
    # Legacy single-image fields retained for backward compatibility.
    image = serializers.SerializerMethodField()
    image_alt = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    layout_type = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = ContentSection
        fields = [
            "heading",
            "body",
            "image",
            "image_alt",
            "images",
            "layout_type",
            "display_order",
        ]

    def _section_images(self, obj):
        images = getattr(obj, "public_images", None)
        if images is None:
            images = list(obj.images.all().order_by("display_order", "pk"))
        return images

    def get_images(self, obj):
        images = self._section_images(obj)
        if not images and obj.image:
            # Backward compat for legacy records not yet represented in ContentSectionImage.
            request = self.context.get("request")
            url = request.build_absolute_uri(obj.image.url) if request else obj.image.url
            return [{
                "image": url,
                "image_alt": obj.image_alt or "",
                "caption": "",
                "display_order": 0,
            }]
        return ContentSectionImageSerializer(
            images, many=True, context=self.context
        ).data

    def get_image(self, obj):
        images = self._section_images(obj)
        if images:
            image = images[0].image
            if not image:
                return None
            request = self.context.get("request")
            return request.build_absolute_uri(image.url) if request else image.url
        image = obj.image
        if not image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(image.url) if request else image.url

    def get_image_alt(self, obj):
        images = self._section_images(obj)
        if images:
            return images[0].image_alt
        return obj.image_alt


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
            ).prefetch_related("images")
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
