from django.contrib import admin
from .models import Business, GalleryImage, CensusData, Message, BusinessImage, BusinessVideo, Category

class BusinessImageInline(admin.TabularInline):
    model = BusinessImage
    extra = 1  # Number of extra forms to display

class BusinessVideoInline(admin.TabularInline):
    model = BusinessVideo
    extra = 1  # Number of extra forms to display

@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'contact_person', 'email', 'created_at')
    search_fields = ('name', 'full_description', 'category__name', 'contact_person')
    inlines = [BusinessImageInline, BusinessVideoInline]

@admin.register(GalleryImage)
class GalleryImageAdmin(admin.ModelAdmin):
    list_display = ('title', 'uploaded_at')
    search_fields = ('title', 'description')

@admin.register(CensusData)
class CensusDataAdmin(admin.ModelAdmin):
    list_display = (
        'first_name', 'last_name', 'surname', 'date_of_birth', 'place_of_birth',
        'province_of_residence', 'department', 'semester', 'degree', 'status',
        'student_number', 'other_status', 'passport_number',
        'passport_expiration_date', 'diseases', 'other_disease',
        'father_name', 'mother_name', 'father_phone_number',
        'mother_phone_number', 'phone_number', 'whatsapp_number', 'submitted_at'
    )
    search_fields = (
        'first_name', 'last_name', 'surname', 'place_of_birth', 'province_of_residence',
        'department', 'status', 'passport_number', 'diseases',
        'father_name', 'mother_name', 'phone_number', 'whatsapp_number'
    )
    list_filter = (
        'province_of_residence', 'department', 'semester', 'degree', 'status',
        'diseases', 'submitted_at'
    )
    readonly_fields = ('id', 'submitted_at')
    
    fieldsets = (
        ('Personal Information', {
            'fields': (
                'first_name', 'last_name', 'surname', 'date_of_birth', 'place_of_birth',
                'province_of_residence', 'phone_number', 'whatsapp_number'
            )
        }),
        ('Academic / Professional Information', {
            'fields': (
                'department', 'semester', 'degree', 'status', 'student_number',
                'other_status'
            )
        }),
        ('Documents', {
            'fields': (
                'passport_number', 'passport_expiration_date'
            )
        }),
        ('Health', {
            'fields': (
                'diseases', 'other_disease'
            )
        }),
        ('Parents', {
            'fields': (
                'father_name', 'mother_name', 'father_phone_number',
                'mother_phone_number'
            )
        }),
        ('Administration', {
            'fields': (
                'id', 'submitted_at'
            ),
            'classes': ('collapse',),
        }),
    )

    actions = ['export_as_csv']

    def export_as_csv(self, request, queryset):
        import csv
        from django.http import HttpResponse
        from django.utils.encoding import smart_str

        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="census_data.csv"'
        writer = csv.writer(response)

        field_names = [field.name for field in CensusData._meta.fields]
        writer.writerow(field_names)
        for obj in queryset:
            writer.writerow([smart_str(getattr(obj, field)) for field in field_names])
        return response
    export_as_csv.short_description = "Export selected census data as CSV"

@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('sender_name', 'sender_email', 'subject', 'is_read', 'sent_at')
    search_fields = ('sender_name', 'sender_email', 'subject', 'message_body')
    list_filter = ('is_read',)

    actions = ['mark_messages_as_read']

    def mark_messages_as_read(self, request, queryset):
        queryset.update(is_read=True)
        self.message_user(request, "Selected messages have been marked as read.")
    mark_messages_as_read.short_description = "Mark selected messages as read"

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)
