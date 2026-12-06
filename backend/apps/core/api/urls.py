from django.urls import path

from .views import NavigationView, SiteProfileView

app_name = "core_api"

urlpatterns = [
    path("site-profile/", SiteProfileView.as_view(), name="site-profile"),
    path("navigation/<slug:code>/", NavigationView.as_view(), name="navigation"),
]
