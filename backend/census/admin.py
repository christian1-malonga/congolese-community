from django.contrib import admin
from django.urls import reverse
from django.utils.html import format_html
from .models import CensusData

@admin.register(CensusData)
class CensusDataAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'city_of_residence', 'status', 'submitted_at')
    list_filter = ('status', 'gender', 'city_of_residence', 'submitted_at')
    search_fields = ('first_name', 'last_name', 'email', 'phone_number', 'student_number')
    readonly_fields = ('submitted_at', 'passport_copy')
    
    fieldsets = (
        ('Personal Identity', {
            'fields': ('first_name', 'last_name', 'post_name', 'gender', 'place_of_birth', 'date_of_birth', 'status', 'other_status', 'student_number', 'faculty', 'department', 'level_of_study', 'profession')
        }),
        ('Residence & Contact', {
            'fields': ('home_country_residence', 'street_name', 'building_name', 'door_number', 'city_of_residence', 'latitude', 'longitude', 'email', 'phone_number', 'whatsapp_number')
        }),
        ('Travel & Passport', {
            'fields': ('year_of_arrival', 'passport_number', 'passport_expiration_date', 'passport_copy')
        }),
        ('Health & Emergency', {
            'fields': ('is_ill', 'illness_type', 'other_illness', 'father_name', 'father_phone', 'mother_name', 'mother_phone')
        }),
        ('System Info', {
            'fields': ('submitted_at',)
        }),
    )

    @admin.display(description='Copie du passeport')
    def passport_copy(self, record):
        if not record.passport_file:
            return 'Pas encore envoyée'
        return format_html('<a href="{}" target="_blank" rel="noreferrer">Envoyée</a>', reverse('census-admin-passport', args=[record.pk]))
