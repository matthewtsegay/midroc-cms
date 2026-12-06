from django.urls import include, path

from .views.home import HomeView

urlpatterns = [
    path("home/", HomeView.as_view(), name="home"),
    path("", include("apps.core.api.urls", namespace="core_api")),
    path("", include("apps.pages.api.urls", namespace="pages_api")),
    path("", include("apps.company.api.urls", namespace="company_api")),
    path("", include("apps.projects.api.urls", namespace="projects_api")),
    path("", include("apps.news.api.urls", namespace="news_api")),
    path("", include("apps.careers.api.urls", namespace="careers_api")),
    path("", include("apps.contact.api.urls", namespace="contact_api")),
]
