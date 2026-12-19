from django.contrib import admin

from .models import (
    AcademicDate, Classified, EmergencyContact, GuideStep, Poll, PollOption, StudyResource, Suggestion,
    SentMessage, DailyJobRun, Testimonial,
)


@admin.register(GuideStep)
class GuideStepAdmin(admin.ModelAdmin):
    list_display = ('title', 'phase', 'order', 'is_active')
    list_editable = ('order', 'is_active')
    list_filter = ('phase', 'is_active')
    search_fields = ('title', 'description')


@admin.register(EmergencyContact)
class EmergencyContactAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'category', 'order', 'is_active')
    list_editable = ('order', 'is_active')
    list_filter = ('category', 'is_active')
    search_fields = ('name', 'phone', 'note')


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ('name', 'role', 'status', 'order', 'created_at')
    list_editable = ('order',)
    list_filter = ('status',)
    search_fields = ('name', 'role', 'quote')
    readonly_fields = ('user', 'created_at', 'reviewed_by', 'reviewed_at')


@admin.register(Classified)
class ClassifiedAdmin(admin.ModelAdmin):
    list_display = ('title', 'status', 'category', 'author_name', 'price', 'is_closed', 'expires_on', 'created_at')
    list_filter = ('status', 'category', 'is_closed')
    search_fields = ('title', 'description', 'author_name')
    readonly_fields = ('author', 'author_name', 'created_at', 'reviewed_by', 'reviewed_at')


class PollOptionInline(admin.TabularInline):
    model = PollOption
    extra = 2
    fields = ('label', 'description', 'order', 'votes')
    readonly_fields = ('votes',)


@admin.register(Poll)
class PollAdmin(admin.ModelAdmin):
    list_display = ('title', 'kind', 'opens_at', 'closes_at', 'is_published', 'participants', 'results')
    list_filter = ('kind', 'is_published')
    search_fields = ('title',)
    inlines = [PollOptionInline]

    @admin.display(description='Votants')
    def participants(self, obj):
        return obj.participations.count()

    @admin.display(description='Résultats')
    def results(self, obj):
        return ' · '.join(f'{option.label} : {option.votes}' for option in obj.options.all()) or '-'


@admin.register(StudyResource)
class StudyResourceAdmin(admin.ModelAdmin):
    list_display = ('title', 'course', 'kind', 'faculty', 'status', 'author_name', 'downloads', 'created_at')
    list_filter = ('status', 'kind', 'faculty')
    search_fields = ('title', 'course', 'course_code', 'description', 'author_name')
    readonly_fields = ('author', 'author_name', 'file_name', 'file_size', 'downloads', 'created_at', 'reviewed_by', 'reviewed_at')


@admin.register(AcademicDate)
class AcademicDateAdmin(admin.ModelAdmin):
    list_display = ('title', 'kind', 'start_date', 'end_date', 'remind_days_before', 'reminder_sent_at', 'is_active')
    list_editable = ('is_active',)
    list_filter = ('kind', 'is_active')
    search_fields = ('title', 'note')
    readonly_fields = ('reminder_sent_at',)
    date_hierarchy = 'start_date'


@admin.register(Suggestion)
class SuggestionAdmin(admin.ModelAdmin):
    list_display = ('short_message', 'category', 'status', 'is_public', 'created_on')
    list_editable = ('status',)
    list_filter = ('status', 'category', 'is_public')
    search_fields = ('message', 'answer')
    fields = ('category', 'message', 'created_on', 'status', 'answer', 'is_public')
    readonly_fields = ('category', 'message', 'created_on')

    def has_add_permission(self, request):
        # Only members write in the box, from their portal.
        return False

    @admin.display(description='Message')
    def short_message(self, obj):
        return obj.message if len(obj.message) <= 90 else obj.message[:90] + '…'


@admin.register(SentMessage)
class SentMessageAdmin(admin.ModelAdmin):
    list_display = ('created_at', 'kind', 'recipient_name', 'subject', 'site_status', 'email_status', 'whatsapp_status', 'sent_by')
    list_filter = ('kind', 'email_status', 'whatsapp_status')
    search_fields = ('recipient_name', 'subject', 'body')
    readonly_fields = [field.name for field in SentMessage._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(DailyJobRun)
class DailyJobRunAdmin(admin.ModelAdmin):
    list_display = ('day', 'finished_at', 'results')
    readonly_fields = ('day', 'started_at', 'finished_at', 'results')

    def has_add_permission(self, request):
        return False
