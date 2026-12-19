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

    name = models.CharField(max_length=200, verbose_name="Brand Name")
    category = models.CharField('Catégorie', max_length=20, choices=CATEGORY_CHOICES, default='other')
    
    short_tagline = models.CharField(max_length=255, verbose_name="Short Tagline", default="")
    full_description = models.TextField(verbose_name="Full Description", default="")
    
    owner_position = models.CharField(max_length=100, verbose_name="Owner Position (Post)", default="")
    owner_name = models.CharField(max_length=200, verbose_name="Owner Name", default="")
    
    whatsapp_number = models.CharField(max_length=20, verbose_name="WhatsApp Number", default="")
    instagram_link = models.URLField(blank=True, null=True, verbose_name="Instagram Link")
    tiktok_link = models.URLField(blank=True, null=True, verbose_name="TikTok Link")
    
    image = models.ImageField(upload_to='brands/', verbose_name="Brand Image")
    cropping = ImageRatioField('image', '400x400') 

    def __str__(self):
        return self.name

class Article(models.Model):
    brand = models.ForeignKey(Brand, on_delete=models.CASCADE, related_name='articles')
    name = models.CharField(max_length=200, verbose_name="Article Name")
    price = models.CharField(max_length=50, verbose_name="Price", help_text='Le nombre seulement, par exemple 1 200. La monnaie se choisit à côté.')
    currency = models.CharField('Monnaie', max_length=3, choices=[('TRY', 'Livre turque (TL)'), ('USD', 'Dollar ($)'), ('EUR', 'Euro (€)'), ('GBP', 'Livre sterling (£)')], default='TRY')
    short_description = models.TextField(blank=True, verbose_name="Short Description", default="")
    image = models.ImageField(upload_to='articles/', verbose_name="Article Image")
    cropping = ImageRatioField('image', '400x400')

    def __str__(self):
        return f"{self.name} ({self.brand.name})"
