from django.core.exceptions import ValidationError
from django.test import TestCase

from apps.news.models import NewsArticle, NewsMedia


class NewsArticleTests(TestCase):
    def test_published_requires_published_at(self):
        a = NewsArticle(
            title="T",
            slug="t",
            content_type=NewsArticle.ContentType.NEWS,
            body="b",
            status=NewsArticle.Status.PUBLISHED,
        )
        with self.assertRaises(ValidationError):
            a.full_clean()


class NewsMediaTests(TestCase):
    def test_image_requires_file(self):
        art = NewsArticle.objects.create(
            title="T",
            slug="t",
            content_type=NewsArticle.ContentType.NEWS,
            body="b",
            status=NewsArticle.Status.DRAFT,
        )
        m = NewsMedia(article=art, media_type=NewsMedia.MediaType.IMAGE)
        with self.assertRaises(ValidationError):
            m.full_clean()
