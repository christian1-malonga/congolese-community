from django.db import models
from image_cropping import ImageRatioField

class GalleryHighlight(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField()
    cover_image = models.ImageField(upload_to='gallery/covers/')
    cropping = ImageRatioField('cover_image', '400x400')
    created_at = models.DateTimeField(auto_now_add=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self):
        return self.title

class GalleryImage(models.Model):
    highlight = models.ForeignKey(GalleryHighlight, related_name='images', on_delete=models.CASCADE)
    image = models.ImageField(upload_to='gallery/images/')
    caption = models.CharField(max_length=255, blank=True)
    likes_count = models.PositiveIntegerField(default=0)
    saves_count = models.PositiveIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Image in {self.highlight.title} - {self.id}"
