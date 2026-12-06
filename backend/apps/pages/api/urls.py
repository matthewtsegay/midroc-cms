from django.urls import path

from .views import ContentPageDetailView

app_name = "pages_api"

urlpatterns = [
    path(
        "pages/<slug:slug>/",
        ContentPageDetailView.as_view(),
        name="page-detail",
    ),
]
