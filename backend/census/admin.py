from django.contrib import admin
from .models import CensusData

@admin.register(CensusData)
class CensusDataAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'city_of_residence', 'status', 'submitted_at')
    list_filter = ('status', 'gender', 'city_of_residence', 'submitted_at')
    search_fields = ('first_name', 'last_name', 'email', 'phone_number', 'student_number')
    readonly_fields = ('submitted_at',)
    
    fieldsets = (
        ('Personal Identity', {
            'fields': ('first_name', 'last_name', 'post_name', 'gender', 'place_of_birth', 'date_of_birth', 'status', 'other_status', 'student_number', 'faculty', 'department', 'profession')
        }),
        ('Residence & Contact', {
            'fields': ('home_country_residence', 'street_name', 'building_name', 'apartment_number', 'door_number', 'city_of_residence', 'latitude', 'longitude', 'email', 'phone_number', 'whatsapp_number')
        }),
        ('Occupation & Travel', {
            'fields': ('field_of_study', 'level_of_study', 'year_of_arrival', 'passport_number', 'passport_expiration_date')
        }),
        ('Health & Emergency', {
            'fields': ('is_ill', 'illness_type', 'other_illness', 'father_name', 'father_phone', 'mother_name', 'mother_phone')
        }),
        ('System Info', {
            'fields': ('submitted_at',)
        }),
    )
