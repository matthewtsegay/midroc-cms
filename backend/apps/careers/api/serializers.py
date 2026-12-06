from rest_framework import serializers

from apps.careers.models import JobOpening


class JobOpeningListSerializer(serializers.ModelSerializer):
    title = serializers.CharField(read_only=True)
    slug = serializers.SlugField(read_only=True)
    department = serializers.CharField(read_only=True)
    employment_type = serializers.CharField(read_only=True)
    location = serializers.CharField(read_only=True)
    closing_date = serializers.DateField(read_only=True)
    published_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = JobOpening
        fields = [
            "title",
            "slug",
            "department",
            "employment_type",
            "location",
            "closing_date",
            "published_at",
        ]


class JobOpeningDetailSerializer(JobOpeningListSerializer):
    description = serializers.CharField(read_only=True)
    requirements = serializers.CharField(read_only=True)

    class Meta(JobOpeningListSerializer.Meta):
        fields = JobOpeningListSerializer.Meta.fields + [
            "description",
            "requirements",
        ]
