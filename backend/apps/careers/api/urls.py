from django.urls import path

from .views import JobOpeningDetailView, JobOpeningListView

app_name = "careers_api"

urlpatterns = [
    path(
        "careers/",
        JobOpeningListView.as_view(),
        name="job-opening-list",
    ),
    path(
        "careers/<slug:slug>/",
        JobOpeningDetailView.as_view(),
        name="job-opening-detail",
    ),
]
