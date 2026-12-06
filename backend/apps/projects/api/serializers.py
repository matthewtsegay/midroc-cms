from rest_framework import serializers

from apps.projects.models import Project, ProjectCategory, ProjectImage


class ProjectCategorySerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    description = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = ProjectCategory
        fields = [
            "name",
            "slug",
            "description",
            "display_order",
        ]


class ProjectCategorySummarySerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)

    class Meta:
        model = ProjectCategory
        fields = [
            "name",
            "slug",
        ]


class ProjectImageSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(read_only=True, use_url=True)
    alt_text = serializers.CharField(read_only=True)
    caption = serializers.CharField(read_only=True)
    is_cover = serializers.BooleanField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = ProjectImage
        fields = [
            "image",
            "alt_text",
            "caption",
            "is_cover",
            "display_order",
        ]


class ProjectListSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    summary = serializers.CharField(read_only=True)
    category = ProjectCategorySummarySerializer(read_only=True)
    status = serializers.CharField(read_only=True)
    location = serializers.CharField(read_only=True)
    client = serializers.CharField(read_only=True)
    start_date = serializers.DateField(read_only=True)
    end_date = serializers.DateField(read_only=True)
    progress_percent = serializers.DecimalField(
        read_only=True,
        max_digits=5,
        decimal_places=2,
        coerce_to_string=True,
    )
    is_featured = serializers.BooleanField(read_only=True)
    published_at = serializers.DateTimeField(read_only=True)
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "title",
            "slug",
            "summary",
            "category",
            "status",
            "location",
            "client",
            "start_date",
            "end_date",
            "progress_percent",
            "is_featured",
            "published_at",
            "cover_image",
        ]

    def get_cover_image(self, obj):
        images = getattr(obj, "public_images", None)
        if images is None:
            images = list(obj.images.order_by("display_order", "pk"))

        cover = next((image for image in images if image.is_cover), None)
        if cover is None and images:
            cover = images[0]
        if cover is None:
            return None

        return ProjectImageSerializer(cover, context=self.context).data


class ProjectDetailSerializer(ProjectListSerializer):
    description = serializers.CharField(read_only=True)
    images = serializers.SerializerMethodField()

    class Meta(ProjectListSerializer.Meta):
        fields = ProjectListSerializer.Meta.fields + [
            "description",
            "images",
        ]

    def get_images(self, obj):
        images = getattr(obj, "public_images", None)
        if images is None:
            images = obj.images.order_by("display_order", "pk")
        return ProjectImageSerializer(images, many=True, context=self.context).data
