from django.contrib import admin
from django import forms
from image_cropping import ImageCroppingMixin
from .models import Brand, Article

class ArticleInline(ImageCroppingMixin, admin.TabularInline):
    model = Article
    extra = 1

@admin.register(Brand)
class BrandAdmin(ImageCroppingMixin, admin.ModelAdmin):
    list_display = ('name', 'category', 'owner_name', 'whatsapp_number')
    list_filter = ('category',)
    search_fields = ('name', 'owner_name')
    inlines = [ArticleInline]
    
    fieldsets = (
        (None, {
            'fields': ('name', 'category', 'short_tagline', 'full_description')
        }),
        ('Owner Information', {
            'fields': ('owner_position', 'owner_name')
        }),
        ('Social & Contact Information', {
            'fields': ('whatsapp_number', 'instagram_link', 'tiktok_link')
        }),
        ('Media', {
            'fields': ('image', 'cropping')
        }),
    )

@admin.register(Article)
class ArticleAdmin(ImageCroppingMixin, admin.ModelAdmin):
    list_display = ('name', 'brand', 'price')
    list_filter = ('brand',)
