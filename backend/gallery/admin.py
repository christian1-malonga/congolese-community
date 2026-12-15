from django.contrib import admin
from image_cropping import ImageCroppingMixin
from .models import GalleryHighlight, GalleryImage

class GalleryImageInline(admin.TabularInline):
    model = GalleryImage
    extra = 1

@admin.register(GalleryHighlight)
class GalleryHighlightAdmin(ImageCroppingMixin, admin.ModelAdmin):
    list_display = ('title', 'event_date', 'is_active', 'created_at', 'order')
    inlines = [GalleryImageInline]
    list_editable = ('event_date', 'is_active', 'order')

@admin.register(GalleryImage)
class GalleryImageAdmin(admin.ModelAdmin):
    list_display = ('id', 'highlight', 'likes_count', 'saves_count', 'uploaded_at')
    list_filter = ('highlight',)
