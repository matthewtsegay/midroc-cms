from rest_framework import serializers

from apps.core.models import HeroSlide, SiteProfile


class SiteProfileSerializer(serializers.ModelSerializer):
    logo = serializers.ImageField(use_url=True, required=False, allow_null=True)
    favicon = serializers.FileField(use_url=True, required=False, allow_null=True)
    updated_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = SiteProfile
        fields = [
            "company_name",
            "tagline",
            "short_description",
            "logo",
            "favicon",
            "copyright_text",
            "updated_at",
        ]


class HeroSlideSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(use_url=True)

    class Meta:
        model = HeroSlide
        fields = [
            "id",
            "heading",
            "subheading",
            "image",
            "image_alt",
            "button_label",
            "button_url",
        ]


class NavigationItemTreeSerializer(serializers.Serializer):
    title = serializers.CharField()
    link_type = serializers.CharField()
    page_slug = serializers.CharField(required=False, allow_null=True)
    href = serializers.CharField(allow_null=True)
    open_new_tab = serializers.BooleanField()
    display_order = serializers.IntegerField()
    children = serializers.SerializerMethodField()

    def get_children(self, obj):
        children = obj.get("children", [])
        return NavigationItemTreeSerializer(
            children, many=True, context=self.context
        ).data

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if "page_slug" not in instance:
            data.pop("page_slug", None)
        return data


class NavigationMenuTreeSerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    items = serializers.SerializerMethodField()

    def get_items(self, obj):
        items = getattr(obj, "public_items", [])
        return NavigationItemTreeSerializer(
            items, many=True, context=self.context
        ).data
