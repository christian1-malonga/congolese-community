import os

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible


# The path keeps the name written in the first migrations.
@deconstructible(path='core.models.PrivateStorage')
class PrivateStorage(FileSystemStorage):
    """Receipts and passports are kept outside the public media folder, in PRIVATE_MEDIA_ROOT (read at each use)."""

    @property
    def base_location(self):
        return settings.PRIVATE_MEDIA_ROOT

    @property
    def location(self):
        return os.path.abspath(self.base_location)
