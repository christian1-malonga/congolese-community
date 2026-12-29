from django.db import models
from image_cropping import ImageRatioField

class GalleryHighlight(models.Model):
    title = models.CharField('Titre', max_length=200)
    description = models.TextField('Description', blank=True)
    cover_image = models.ImageField('Photo de couverture', upload_to='gallery/covers/')
    cropping = ImageRatioField('cover_image', '400x400', verbose_name='Cadrage')
    created_at = models.DateTimeField('Créé le', auto_now_add=True)
    # Day of the activity or post: albums are listed from the most recent to the oldest.
    event_date = models.DateField('Date de l’activité', null=True, blank=True)
    order = models.PositiveIntegerField('Ordre', default=0)
    # A hidden album stays in the database but is not shown on the site.
    is_active = models.BooleanField('Visible sur le site', default=True)

    class Meta:
        verbose_name = 'Album photo'
        verbose_name_plural = 'Albums photo'
        ordering = ['order', models.F('event_date').desc(nulls_last=True), '-created_at']

    def __str__(self):
        return self.title

class GalleryImage(models.Model):
    highlight = models.ForeignKey(GalleryHighlight, related_name='images', on_delete=models.CASCADE, verbose_name='Album')
    image = models.FileField('Photo ou vidéo', upload_to='gallery/images/')
    # Still picture shown before a video is played.
    poster = models.ImageField('Image avant lecture', upload_to='gallery/posters/', blank=True)
    caption = models.CharField('Légende', max_length=255, blank=True)
    likes_count = models.PositiveIntegerField('J’aime', default=0)
    saves_count = models.PositiveIntegerField('Enregistrements', default=0)
    uploaded_at = models.DateTimeField('Ajoutée le', auto_now_add=True)

    class Meta:
        verbose_name = 'Photo ou vidéo'
        verbose_name_plural = 'Photos et vidéos'
        ordering = ['id']

    def __str__(self):
        return f"Image in {self.highlight.title} - {self.id}"
