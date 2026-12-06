from django.urls import path

from .views import ProjectCategoryListView, ProjectDetailView, ProjectListView

app_name = "projects_api"

urlpatterns = [
    path(
        "project-categories/",
        ProjectCategoryListView.as_view(),
        name="project-category-list",
    ),
    path(
        "projects/",
        ProjectListView.as_view(),
        name="project-list",
    ),
    path(
        "projects/<slug:slug>/",
        ProjectDetailView.as_view(),
        name="project-detail",
    ),
]
