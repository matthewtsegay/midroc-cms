from django.urls import path

from .views import NewsArticleDetailView, NewsArticleListView, VideoListView

app_name = "news_api"

urlpatterns = [
    path(
        "news/",
        NewsArticleListView.as_view(),
        name="news-list",
    ),
    path(
        "news/<slug:slug>/",
        NewsArticleDetailView.as_view(),
        name="news-detail",
    ),
    path(
        "videos/",
        VideoListView.as_view(),
        name="video-list",
    ),
]
