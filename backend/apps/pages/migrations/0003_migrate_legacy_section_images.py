from django.db import migrations


def copy_legacy_images(apps, schema_editor):
    ContentSection = apps.get_model("pages", "ContentSection")
    ContentSectionImage = apps.get_model("pages", "ContentSectionImage")

    for section in ContentSection.objects.exclude(image="").exclude(image__isnull=True):
        image_name = getattr(section.image, "name", "") or ""
        if not image_name:
            continue
        exists = ContentSectionImage.objects.filter(
            section_id=section.pk,
            image=image_name,
        ).exists()
        if exists:
            continue
        ContentSectionImage.objects.create(
            section_id=section.pk,
            image=image_name,
            image_alt=section.image_alt or "",
            caption="",
            display_order=0,
        )


def noop_reverse(apps, schema_editor):
    # Non-destructive: keep copied image records (and legacy fields remain).
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("pages", "0002_contentsection_images_and_richtext"),
    ]

    operations = [
        migrations.RunPython(copy_legacy_images, noop_reverse),
    ]
