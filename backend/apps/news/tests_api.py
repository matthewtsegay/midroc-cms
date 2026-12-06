from datetime import datetime, timedelta, timezone

from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import resolve, reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework.throttling import SimpleRateThrottle

from apps.news.api.serializers import NewsArticleListSerializer
from apps.news.models import NewsArticle, NewsMedia

LIST_PUBLIC_FIELDS = {
    "title",
    "slug",
    "content_type",
    "summary",
    "published_at",
}

DETAIL_PUBLIC_FIELDS = LIST_PUBLIC_FIELDS | {"body", "media"}

MEDIA_PUBLIC_FIELDS = {
    "media_type",
    "file",
    "external_url",
    "caption",
    "display_order",
}

VIDEO_PUBLIC_FIELDS = {
    "external_url",
    "caption",
    "display_order",
    "article_title",
    "article_slug",
    "published_at",
}

EXCLUDED_FIELDS = {
    "id",
    "status",
    "created_by",
    "updated_by",
    "created_at",
    "updated_at",
    "article",
    "media_type",
    "file",
}


def aware_datetime(year, month, day, hour=12, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)


def create_article(
    title,
    slug,
    *,
    status_value=NewsArticle.Status.PUBLISHED,
    content_type=NewsArticle.ContentType.NEWS,
    published_at=None,
    created_at=None,
):
    if published_at is None and status_value in {
        NewsArticle.Status.PUBLISHED,
        NewsArticle.Status.ARCHIVED,
    }:
        published_at = aware_datetime(2026, 11, 30)

    article = NewsArticle.objects.create(
        title=title,
        slug=slug,
        content_type=content_type,
        summary=f"{title} summary",
        body=f"{title} body",
        status=status_value,
        published_at=published_at,
    )
    if created_at is not None:
        NewsArticle.objects.filter(pk=article.pk).update(created_at=created_at)
    return article


def create_video(article, caption, display_order=0, external_url=None):
    return NewsMedia.objects.create(
        article=article,
        media_type=NewsMedia.MediaType.VIDEO,
        external_url=external_url or f"https://example.com/{article.slug}/{display_order}",
        caption=caption,
        display_order=display_order,
    )


def create_image(article, caption, display_order=0):
    return NewsMedia.objects.create(
        article=article,
        media_type=NewsMedia.MediaType.IMAGE,
        file=f"news/media/{article.slug}-{display_order}.png",
        caption=caption,
        display_order=display_order,
    )


class NewsApiTestCase(APITestCase):
    def setUp(self):
        super().setUp()
        SimpleRateThrottle.cache.clear()


class NewsListApiTests(NewsApiTestCase):
    def test_published_article_appears_with_public_fields(self):
        create_article("Published News", "published-news")

        response = self.client.get("/api/v1/news/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(set(response.data["results"][0].keys()), LIST_PUBLIC_FIELDS)
        self.assertEqual(response.data["results"][0]["slug"], "published-news")
        for field in EXCLUDED_FIELDS:
            self.assertNotIn(field, response.data["results"][0])

    def test_draft_and_archived_articles_are_hidden(self):
        create_article("Draft News", "draft-news", status_value=NewsArticle.Status.DRAFT)
        create_article(
            "Archived News", "archived-news", status_value=NewsArticle.Status.ARCHIVED
        )

        plain = self.client.get("/api/v1/news/")
        requested_draft = self.client.get("/api/v1/news/?status=DRAFT")
        requested_archived = self.client.get("/api/v1/news/?status=ARCHIVED")

        self.assertEqual(plain.data["count"], 0)
        self.assertEqual(requested_draft.data["count"], 0)
        self.assertEqual(requested_archived.data["count"], 0)

    def test_pagination_works(self):
        for index in range(13):
            create_article(
                f"News {index}",
                f"news-{index}",
                published_at=aware_datetime(2026, 1, 1) + timedelta(days=index),
            )

        first_page = self.client.get("/api/v1/news/")
        second_page = self.client.get("/api/v1/news/?page=2")
        sized_page = self.client.get("/api/v1/news/?page_size=2")

        self.assertEqual(
            set(first_page.data.keys()),
            {"count", "next", "previous", "results"},
        )
        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertEqual(len(sized_page.data["results"]), 2)

    def test_content_type_filter(self):
        create_article("News Item", "news-item", content_type=NewsArticle.ContentType.NEWS)
        create_article("Event Item", "event-item", content_type=NewsArticle.ContentType.EVENT)

        news = self.client.get("/api/v1/news/?content_type=NEWS")
        events = self.client.get("/api/v1/news/?content_type=EVENT")

        self.assertEqual([item["slug"] for item in news.data["results"]], ["news-item"])
        self.assertEqual([item["slug"] for item in events.data["results"]], ["event-item"])

    def test_date_and_year_filters(self):
        create_article(
            "Start Of Day", "start-of-day", published_at=aware_datetime(2026, 1, 1, 0, 0)
        )
        create_article(
            "End Of Day", "end-of-day", published_at=aware_datetime(2026, 1, 1, 23, 59)
        )
        create_article(
            "Next Day", "next-day", published_at=aware_datetime(2026, 1, 2, 0, 0)
        )
        create_article("Previous Year", "previous-year", published_at=aware_datetime(2025, 6, 1))

        from_response = self.client.get("/api/v1/news/?published_from=2026-01-01")
        to_response = self.client.get("/api/v1/news/?published_to=2026-01-01")
        year_response = self.client.get("/api/v1/news/?year=2026")

        self.assertEqual(
            {item["slug"] for item in from_response.data["results"]},
            {"start-of-day", "end-of-day", "next-day"},
        )
        self.assertEqual(
            {item["slug"] for item in to_response.data["results"]},
            {"start-of-day", "end-of-day", "previous-year"},
        )
        self.assertEqual(
            {item["slug"] for item in year_response.data["results"]},
            {"start-of-day", "end-of-day", "next-day"},
        )

    def test_invalid_known_parameters_return_400(self):
        cases = {
            "content_type": "UNKNOWN",
            "published_from": "2026-13-40",
            "published_to": "not-a-date",
            "year": "20x6",
            "ordering": "-title",
        }

        for field, value in cases.items():
            with self.subTest(field=field, value=value):
                response = self.client.get(f"/api/v1/news/?{field}={value}")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)

    def test_unknown_parameters_are_ignored(self):
        create_article("Published News", "published-news")

        response = self.client.get("/api/v1/news/?utm_source=newsletter")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_default_and_alternate_ordering(self):
        first = create_article(
            "Alpha", "alpha", published_at=aware_datetime(2026, 1, 1)
        )
        second = create_article(
            "Beta", "beta", published_at=aware_datetime(2026, 2, 1)
        )
        undated = create_article(
            "Zeta", "zeta", published_at=aware_datetime(2026, 3, 1)
        )
        NewsArticle.objects.filter(pk=undated.pk).update(published_at=None)

        default = self.client.get("/api/v1/news/")
        ascending = self.client.get("/api/v1/news/?ordering=published_at")
        descending = self.client.get("/api/v1/news/?ordering=-published_at")
        title = self.client.get("/api/v1/news/?ordering=title")

        self.assertEqual(
            [item["slug"] for item in default.data["results"]],
            [second.slug, first.slug, undated.slug],
        )
        self.assertEqual(
            [item["slug"] for item in ascending.data["results"]],
            [first.slug, second.slug, undated.slug],
        )
        self.assertEqual(
            [item["slug"] for item in descending.data["results"]],
            [second.slug, first.slug, undated.slug],
        )
        self.assertEqual(
            [item["slug"] for item in title.data["results"]],
            [first.slug, second.slug, undated.slug],
        )

    def test_read_only_methods(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/news/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

        self.assertEqual(self.client.head("/api/v1/news/").status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.options("/api/v1/news/").status_code, status.HTTP_200_OK
        )

    def test_list_query_count_does_not_grow_with_articles(self):
        create_article("First", "first")

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/news/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 8):
            create_article(f"News {index}", f"news-{index}")

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/news/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)


class NewsDetailApiTests(NewsApiTestCase):
    def test_published_article_can_be_retrieved_by_slug(self):
        create_article("Visible News", "visible-news")

        response = self.client.get("/api/v1/news/visible-news/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(set(response.data.keys()), DETAIL_PUBLIC_FIELDS)
        self.assertEqual(response.data["title"], "Visible News")
        self.assertEqual(response.data["body"], "Visible News body")
        for field in EXCLUDED_FIELDS:
            self.assertNotIn(field, response.data)

    def test_hidden_and_unknown_articles_return_404(self):
        create_article("Draft News", "draft-news", status_value=NewsArticle.Status.DRAFT)
        create_article(
            "Archived News", "archived-news", status_value=NewsArticle.Status.ARCHIVED
        )

        for slug in ("draft-news", "archived-news", "missing-news"):
            with self.subTest(slug=slug):
                response = self.client.get(f"/api/v1/news/{slug}/")
                self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_related_media_is_public_and_ordered(self):
        article = create_article("Media News", "media-news")
        create_image(article, "Second image", display_order=2)
        create_image(article, "First image", display_order=1)
        create_video(article, "First video", display_order=3)

        response = self.client.get("/api/v1/news/media-news/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["media"]), 3)
        self.assertEqual(
            [item["display_order"] for item in response.data["media"]], [1, 2, 3]
        )
        for item in response.data["media"]:
            self.assertEqual(set(item.keys()), MEDIA_PUBLIC_FIELDS)
        self.assertTrue(response.data["media"][0]["file"].startswith("http://testserver"))
        self.assertEqual(response.data["media"][2]["media_type"], "VIDEO")
        self.assertEqual(response.data["media"][2]["file"], None)
        self.assertNotIn("id", response.data["media"][0])
        self.assertNotIn("article", response.data["media"][0])

    def test_detail_query_count_does_not_grow_with_media(self):
        article = create_article("Media News", "media-news")
        create_video(article, "First video", display_order=1)

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/news/media-news/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 12):
            create_video(article, f"Video {index}", display_order=index)

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/news/media-news/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)
        self.assertEqual(len(second_response.data["media"]), 11)

    def test_read_only_methods(self):
        create_article("Visible News", "visible-news")

        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/news/visible-news/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

        self.assertEqual(
            self.client.head("/api/v1/news/visible-news/").status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.options("/api/v1/news/visible-news/").status_code,
            status.HTTP_200_OK,
        )


class VideoApiTests(NewsApiTestCase):
    def test_published_article_video_appears_with_public_fields(self):
        article = create_article("Published News", "published-news")
        create_video(article, "Project overview", display_order=0)

        response = self.client.get("/api/v1/videos/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        video = response.data["results"][0]
        self.assertEqual(set(video.keys()), VIDEO_PUBLIC_FIELDS)
        self.assertEqual(video["article_title"], "Published News")
        self.assertEqual(video["article_slug"], "published-news")
        self.assertEqual(video["caption"], "Project overview")
        self.assertEqual(
            video["published_at"],
            NewsArticle.objects.get(pk=article.pk).published_at.isoformat().replace("+00:00", "Z"),
        )
        for field in EXCLUDED_FIELDS:
            self.assertNotIn(field, video)

    def test_unpublished_article_videos_and_images_are_hidden(self):
        published = create_article("Published News", "published-news")
        draft = create_article(
            "Draft News", "draft-news", status_value=NewsArticle.Status.DRAFT
        )
        archived = create_article(
            "Archived News", "archived-news", status_value=NewsArticle.Status.ARCHIVED
        )
        create_video(published, "Visible video")
        create_video(draft, "Draft video")
        create_video(archived, "Archived video")
        create_image(published, "Published image")

        response = self.client.get("/api/v1/videos/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["caption"], "Visible video")

    def test_article_date_and_ordering_filters(self):
        earlier = create_article(
            "Earlier", "earlier", published_at=aware_datetime(2026, 1, 1)
        )
        later = create_article(
            "Later", "later", published_at=aware_datetime(2026, 2, 1)
        )
        create_video(earlier, "Earlier second", display_order=2)
        create_video(earlier, "Earlier first", display_order=1)
        create_video(later, "Later video", display_order=0)

        article_filter = self.client.get("/api/v1/videos/?article=earlier")
        from_filter = self.client.get("/api/v1/videos/?published_from=2026-02-01")
        to_filter = self.client.get("/api/v1/videos/?published_to=2026-01-01")
        display_order = self.client.get("/api/v1/videos/?ordering=display_order")
        article_title = self.client.get("/api/v1/videos/?ordering=article_title")

        self.assertEqual(
            [item["caption"] for item in article_filter.data["results"]],
            ["Earlier first", "Earlier second"],
        )
        self.assertEqual(
            [item["caption"] for item in from_filter.data["results"]], ["Later video"]
        )
        self.assertEqual(
            {item["caption"] for item in to_filter.data["results"]},
            {"Earlier second", "Earlier first"},
        )
        self.assertEqual(
            [item["caption"] for item in display_order.data["results"]],
            ["Later video", "Earlier first", "Earlier second"],
        )
        self.assertEqual(
            [item["caption"] for item in article_title.data["results"]],
            ["Earlier second", "Earlier first", "Later video"],
        )

    def test_invalid_known_parameters_return_400(self):
        cases = {
            "published_from": "2026-13-40",
            "published_to": "not-a-date",
            "ordering": "random",
        }

        for field, value in cases.items():
            with self.subTest(field=field, value=value):
                response = self.client.get(f"/api/v1/videos/?{field}={value}")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)

    def test_unknown_parameters_are_ignored(self):
        article = create_article("Published News", "published-news")
        create_video(article, "Visible video")

        response = self.client.get("/api/v1/videos/?utm_source=newsletter")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_pagination_works(self):
        article = create_article("Published News", "published-news")
        for index in range(13):
            create_video(article, f"Video {index}", display_order=index)

        first_page = self.client.get("/api/v1/videos/")
        second_page = self.client.get("/api/v1/videos/?page=2")
        sized_page = self.client.get("/api/v1/videos/?page_size=2")

        self.assertEqual(
            set(first_page.data.keys()),
            {"count", "next", "previous", "results"},
        )
        self.assertEqual(first_page.data["count"], 13)
        self.assertEqual(len(first_page.data["results"]), 12)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertEqual(len(sized_page.data["results"]), 2)

    def test_read_only_methods(self):
        for method in ("post", "put", "patch", "delete"):
            response = getattr(self.client, method)("/api/v1/videos/", {})
            self.assertEqual(
                response.status_code,
                status.HTTP_405_METHOD_NOT_ALLOWED,
                msg=f"{method.upper()} should be rejected",
            )

        self.assertEqual(self.client.head("/api/v1/videos/").status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.options("/api/v1/videos/").status_code, status.HTTP_200_OK
        )

    def test_video_query_count_does_not_grow_with_videos(self):
        article = create_article("Published News", "published-news")
        create_video(article, "First video", display_order=1)

        with CaptureQueriesContext(connection) as first_context:
            first_response = self.client.get("/api/v1/videos/")
        self.assertEqual(first_response.status_code, status.HTTP_200_OK)

        for index in range(2, 12):
            create_video(article, f"Video {index}", display_order=index)

        with CaptureQueriesContext(connection) as second_context:
            second_response = self.client.get("/api/v1/videos/")
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)

        self.assertLessEqual(len(second_context) - len(first_context), 1)


class NewsHomepageReuseTests(NewsApiTestCase):
    def test_list_serializer_fields_match_documented_homepage_contract(self):
        article = create_article("Latest News", "latest-news")

        serializer_data = dict(NewsArticleListSerializer(article).data)
        response = self.client.get("/api/v1/news/")

        self.assertEqual(set(serializer_data.keys()), LIST_PUBLIC_FIELDS)
        self.assertNotIn("body", serializer_data)
        self.assertNotIn("media", serializer_data)
        self.assertEqual(dict(response.data["results"][0]), serializer_data)


class NewsApiUrlTests(NewsApiTestCase):
    def test_news_routes_reverse_to_expected_paths(self):
        self.assertEqual(reverse("news_api:news-list"), "/api/v1/news/")
        self.assertEqual(
            reverse("news_api:news-detail", kwargs={"slug": "latest-news"}),
            "/api/v1/news/latest-news/",
        )
        self.assertEqual(reverse("news_api:video-list"), "/api/v1/videos/")

    def test_existing_and_news_routes_resolve(self):
        paths = [
            "/api/health/",
            "/api/v1/site-profile/",
            "/api/v1/navigation/main/",
            "/api/v1/pages/about-us/",
            "/api/v1/core-values/",
            "/api/v1/awards/",
            "/api/v1/sister-companies/",
            "/api/v1/project-categories/",
            "/api/v1/projects/",
            "/api/v1/news/",
            "/api/v1/news/latest-news/",
            "/api/v1/videos/",
        ]

        for path in paths:
            with self.subTest(path=path):
                self.assertIsNotNone(resolve(path).func)
