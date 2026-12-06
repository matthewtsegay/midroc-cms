from rest_framework import serializers

from apps.company.models import (
    Award,
    CoreValue,
    SisterCompany,
    SisterCompanySection,
)


class CoreValueSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    description = serializers.CharField(read_only=True)
    icon = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = CoreValue
        fields = [
            "title",
            "slug",
            "description",
            "icon",
            "display_order",
        ]


class AwardSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    issuing_organization = serializers.CharField(read_only=True)
    description = serializers.CharField(read_only=True)
    award_date = serializers.DateField(read_only=True)
    image = serializers.ImageField(read_only=True, use_url=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = Award
        fields = [
            "title",
            "issuing_organization",
            "description",
            "award_date",
            "image",
            "display_order",
        ]


class SisterCompanyListSerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    description = serializers.CharField(read_only=True)
    logo = serializers.ImageField(read_only=True, use_url=True)
    website_url = serializers.URLField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = SisterCompany
        fields = [
            "name",
            "slug",
            "description",
            "logo",
            "website_url",
            "display_order",
        ]


class SisterCompanySectionSerializer(serializers.ModelSerializer):
    heading = serializers.CharField(read_only=True)
    body = serializers.CharField(read_only=True)
    image = serializers.ImageField(read_only=True, use_url=True)
    image_alt = serializers.CharField(read_only=True)
    layout_type = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = SisterCompanySection
        fields = [
            "heading",
            "body",
            "image",
            "image_alt",
            "layout_type",
            "display_order",
        ]


class SisterCompanyDetailSerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    description = serializers.CharField(read_only=True)
    logo = serializers.ImageField(read_only=True, use_url=True)
    banner_image = serializers.ImageField(read_only=True, use_url=True)
    website_url = serializers.URLField(read_only=True)
    seo_title = serializers.CharField(read_only=True)
    seo_description = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)
    sections = serializers.SerializerMethodField()

    class Meta:
        model = SisterCompany
        fields = [
            "name",
            "slug",
            "description",
            "logo",
            "banner_image",
            "website_url",
            "seo_title",
            "seo_description",
            "display_order",
            "sections",
        ]

    def get_sections(self, obj):
        sections = getattr(obj, "public_sections", None)
        if sections is None:
            sections = obj.sections.filter(is_active=True).order_by(
                "display_order", "pk"
            )
        return SisterCompanySectionSerializer(
            sections, many=True, context=self.context
        ).data
