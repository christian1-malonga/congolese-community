"""The guide for new students leaves the site; the bureau keeps a copy of its text."""

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [('community', '0012_longer_testimonials')]

    operations = [migrations.DeleteModel(name='GuideStep')]
