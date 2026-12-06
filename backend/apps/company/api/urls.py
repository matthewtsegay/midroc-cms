from django.urls import path

from .views import (
    AwardListView,
    CoreValueListView,
    SisterCompanyDetailView,
    SisterCompanyListView,
)

app_name = "company_api"

urlpatterns = [
    path(
        "core-values/",
        CoreValueListView.as_view(),
        name="core-values-list",
    ),
    path(
        "awards/",
        AwardListView.as_view(),
        name="award-list",
    ),
    path(
        "sister-companies/",
        SisterCompanyListView.as_view(),
        name="sister-company-list",
    ),
    path(
        "sister-companies/<slug:slug>/",
        SisterCompanyDetailView.as_view(),
        name="sister-company-detail",
    ),
]
