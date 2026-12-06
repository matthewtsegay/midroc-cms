from rest_framework import serializers

from apps.contact.models import ContactChannel, ContactInquiry, OfficeLocation


class ContactChannelSerializer(serializers.ModelSerializer):
    channel_type = serializers.CharField(read_only=True)
    label = serializers.CharField(read_only=True)
    value = serializers.CharField(read_only=True)
    display_order = serializers.IntegerField(read_only=True)

    class Meta:
        model = ContactChannel
        fields = [
            "channel_type",
            "label",
            "value",
            "display_order",
        ]


class OfficeLocationSerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)
    address = serializers.CharField(read_only=True)
    city = serializers.CharField(read_only=True)
    country = serializers.CharField(read_only=True)
    map_embed_url = serializers.URLField(read_only=True)
    latitude = serializers.DecimalField(
        max_digits=9,
        decimal_places=6,
        read_only=True,
    )
    longitude = serializers.DecimalField(
        max_digits=9,
        decimal_places=6,
        read_only=True,
    )
    is_primary = serializers.BooleanField(read_only=True)
    channels = serializers.SerializerMethodField()

    class Meta:
        model = OfficeLocation
        fields = [
            "name",
            "address",
            "city",
            "country",
            "map_embed_url",
            "latitude",
            "longitude",
            "is_primary",
            "channels",
        ]

    def get_channels(self, obj):
        channels = getattr(obj, "public_channels", None)
        if channels is None:
            channels = obj.channels.filter(is_public=True).order_by(
                "display_order", "pk"
            )
        return ContactChannelSerializer(
            channels, many=True, context=self.context
        ).data


class ContactInquiryCreateSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(
        max_length=150,
        allow_blank=False,
        trim_whitespace=True,
    )
    email = serializers.EmailField(max_length=254)
    phone = serializers.CharField(
        max_length=30,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    subject = serializers.CharField(
        max_length=200,
        allow_blank=False,
        trim_whitespace=True,
    )
    message = serializers.CharField(
        allow_blank=False,
        trim_whitespace=True,
    )

    class Meta:
        model = ContactInquiry
        fields = [
            "full_name",
            "email",
            "phone",
            "subject",
            "message",
        ]

    def create(self, validated_data):
        validated_data["status"] = ContactInquiry.Status.NEW
        return ContactInquiry.objects.create(**validated_data)


class ContactInquiryCreatedSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(read_only=True)
    status = serializers.CharField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = ContactInquiry
        fields = [
            "id",
            "status",
            "created_at",
        ]
