from django.db import models
from image_cropping import ImageRatioField

class GalleryHighlight(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    cover_image = models.ImageField(upload_to='gallery/covers/')
    cropping = ImageRatioField('cover_image', '400x400')
    created_at = models.DateTimeField(auto_now_add=True)
    # Day of the activity or post: albums are listed from the most recent to the oldest.
    event_date = models.DateField(null=True, blank=True)
    order = models.PositiveIntegerField(default=0)
    # A hidden album stays in the database but is not shown on the site.
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['order', models.F('event_date').desc(nulls_last=True), '-created_at']

    def __str__(self):
        return self.title

class GalleryImage(models.Model):
    highlight = models.ForeignKey(GalleryHighlight, related_name='images', on_delete=models.CASCADE)
    image = models.FileField(upload_to='gallery/images/')
    # Still picture shown before a video is played.
    poster = models.ImageField(upload_to='gallery/posters/', blank=True)
    caption = models.CharField(max_length=255, blank=True)
    likes_count = models.PositiveIntegerField(default=0)
    saves_count = models.PositiveIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f"Image in {self.highlight.title} - {self.id}"
