from django.db import models
from image_cropping import ImageRatioField

class Brand(models.Model):
    CATEGORY_CHOICES = [
        ('food', 'Cuisine et traiteur'),
        ('fashion', 'Mode et accessoires'),
        ('beauty', 'Beauté et coiffure'),
        ('services', 'Services'),
        ('tech', 'Technologie'),
        ('events', 'Événements et photo'),
        ('other', 'Autre'),
    ]

    name = models.CharField(max_length=200, verbose_name='Nom du business')
    category = models.CharField('Catégorie', max_length=20, choices=CATEGORY_CHOICES, default='other')
    
    short_tagline = models.CharField(max_length=255, verbose_name='Phrase courte', default="")
    full_description = models.TextField(verbose_name='Description', default="")
    
    owner_position = models.CharField(max_length=100, verbose_name='Fonction du responsable', default="")
    owner_name = models.CharField(max_length=200, verbose_name='Nom du responsable', default="")
    
    whatsapp_number = models.CharField(max_length=20, verbose_name='WhatsApp', default="")
    instagram_link = models.URLField(blank=True, null=True, verbose_name='Lien Instagram')
    tiktok_link = models.URLField(blank=True, null=True, verbose_name='Lien TikTok')
    
    image = models.ImageField(upload_to='brands/', verbose_name='Image')
    cropping = ImageRatioField('image', '400x400', verbose_name='Cadrage') 

    class Meta:
        verbose_name = 'Business'
        verbose_name_plural = 'Business'

    def __str__(self):
        return self.name

class Article(models.Model):
    brand = models.ForeignKey(Brand, on_delete=models.CASCADE, related_name='articles', verbose_name='Business')
    name = models.CharField(max_length=200, verbose_name='Nom de l’article')
    price = models.CharField(max_length=50, verbose_name='Prix', help_text='Le nombre seulement, par exemple 1 200. La monnaie se choisit à côté.')
    currency = models.CharField('Monnaie', max_length=3, choices=[('TRY', 'Livre turque (TL)'), ('USD', 'Dollar ($)'), ('EUR', 'Euro (€)'), ('GBP', 'Livre sterling (£)')], default='TRY')
    short_description = models.TextField(blank=True, verbose_name='Description courte', default="")
    image = models.ImageField(upload_to='articles/', verbose_name='Image')
    cropping = ImageRatioField('image', '400x400', verbose_name='Cadrage')

    class Meta:
        verbose_name = 'Article'
        verbose_name_plural = 'Articles'

    def __str__(self):
        return f"{self.name} ({self.brand.name})"
