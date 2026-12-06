from rest_framework import serializers

from apps.news.models import NewsArticle, NewsMedia


class NewsMediaSerializer(serializers.ModelSerializer):
    media_type = serializers.CharField(read_only=True)
    file = serializers.SerializerMethodField()
    external_url = serializers.URLField(read_only=True)
    caption = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = NewsMedia
        fields = [
            "media_type",
            "file",
            "external_url",
            "caption",
            "display_order",
        ]

    def get_file(self, obj):
        request = self.context.get("request")
        if not request or not obj.file:
            return None
        return request.build_absolute_uri(obj.file.url)


class NewsArticleListSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    content_type = serializers.CharField(read_only=True)
    summary = serializers.CharField(read_only=True)
    published_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = NewsArticle
        fields = [
            "title",
            "slug",
            "content_type",
            "summary",
            "published_at",
        ]


class NewsArticleDetailSerializer(NewsArticleListSerializer):
    body = serializers.CharField(read_only=True)
    media = serializers.SerializerMethodField()

    class Meta(NewsArticleListSerializer.Meta):
        fields = NewsArticleListSerializer.Meta.fields + [
            "body",
            "media",
        ]

    def get_media(self, obj):
        media = getattr(obj, "public_media", None)
        if media is None:
            media = obj.media.order_by("display_order", "pk")
        return NewsMediaSerializer(media, many=True, context=self.context).data


class VideoSerializer(serializers.ModelSerializer):
    external_url = serializers.URLField(read_only=True)
    caption = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)
    article_title = serializers.CharField(source="article.title", read_only=True)
    article_slug = serializers.SlugField(source="article.slug", read_only=True)
    published_at = serializers.DateTimeField(source="article.published_at", read_only=True)

    class Meta:
        model = NewsMedia
        fields = [
            "external_url",
            "caption",
            "display_order",
            "article_title",
            "article_slug",
            "published_at",
        ]
