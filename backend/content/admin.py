from django import forms
from django.contrib import admin
from .models import (
    AboutPage,
    ContentMedia,
    Event,
    EventRegistration,
    NewsArticle,
    Opportunity,
    Document,
    Mandate,
    Member,
    Partner,
    Alumni,
    FAQ,
    Service,
    ServiceStep,
    ShuttleLine,
    Faculty,
    Department,
)


class MemberAdminForm(forms.ModelForm):
    whatsapp = forms.URLField(required=False, label='WhatsApp Link')
    facebook = forms.URLField(required=False, label='Facebook Link')
    instagram = forms.URLField(required=False, label='Instagram Link')
    linkedin = forms.URLField(required=False, label='LinkedIn Link')

    class Meta:
        model = Member
        fields = '__all__'
        exclude = ['social']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        social = self.instance.social or {}
        for key in ('whatsapp', 'facebook', 'instagram', 'linkedin'):
            self.fields[key].initial = social.get(key, '')

    def save(self, commit=True):
        member = super().save(commit=False)
        member.social = {
            'whatsapp': self.cleaned_data.get('whatsapp', ''),
            'facebook': self.cleaned_data.get('facebook', ''),
            'instagram': self.cleaned_data.get('instagram', ''),
            'linkedin': self.cleaned_data.get('linkedin', ''),
        }
        if commit:
            member.save()
        return member


class EventRegistrationInline(admin.TabularInline):
    model = EventRegistration
    extra = 0
    fields = ('name', 'email', 'phone', 'user', 'created_at')
    readonly_fields = ('user', 'created_at')


class ContentMediaInline(admin.TabularInline):
    model = ContentMedia
    extra = 0
    fields = ('file', 'poster', 'order')


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'date', 'location', 'capacity', 'participants', 'is_active')
    list_filter = ('category', 'is_active')
    search_fields = ('title', 'description', 'location')
    date_hierarchy = 'date'
    list_editable = ('is_active',)
    inlines = (ContentMediaInline, EventRegistrationInline)

    @admin.display(description='Inscrits')
    def participants(self, obj):
        return obj.registrations.count()


@admin.register(EventRegistration)
class EventRegistrationAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'phone', 'event', 'user', 'created_at')
    list_filter = ('event',)
    search_fields = ('name', 'email', 'phone', 'event__title')
    date_hierarchy = 'created_at'


@admin.register(NewsArticle)
class NewsArticleAdmin(admin.ModelAdmin):
    list_display = ('title', 'date', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('title', 'content')
    date_hierarchy = 'date'
    list_editable = ('is_active',)
    inlines = (ContentMediaInline,)


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ('title', 'company', 'opportunity_type', 'deadline', 'is_active')
    list_filter = ('opportunity_type', 'is_active')
    search_fields = ('title', 'company', 'description')
    list_editable = ('is_active',)


class CommitteeMemberInline(admin.TabularInline):
    model = Member
    extra = 0
    fields = ('name', 'role', 'position', 'academic_year', 'is_current', 'is_active', 'order')
    ordering = ('order', 'name')


@admin.register(Mandate)
class MandateAdmin(admin.ModelAdmin):
    list_display = ('academic_year', 'title', 'start_date', 'end_date', 'president_name', 'is_current')
    list_filter = ('is_current',)
    search_fields = ('academic_year', 'title', 'president_name')
    list_editable = ('start_date', 'end_date', 'is_current')
    date_hierarchy = 'start_date'
    inlines = (CommitteeMemberInline,)


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'uploaded_at')
    list_filter = ('category',)
    search_fields = ('title', 'description')


@admin.register(Member)
class MemberAdmin(admin.ModelAdmin):
    form = MemberAdminForm
    list_display = ('name', 'role', 'position', 'mandate', 'academic_year', 'is_current', 'is_active', 'order')
    list_filter = ('position', 'mandate', 'is_current', 'is_active', 'academic_year')
    search_fields = ('name', 'role', 'mandate__academic_year', 'mandate__title')
    list_editable = ('is_current', 'is_active', 'order')


@admin.register(Partner)
class PartnerAdmin(admin.ModelAdmin):
    list_display = ('name', 'partner_type', 'website', 'is_active', 'order')
    list_filter = ('is_active',)
    search_fields = ('name', 'description')
    list_editable = ('is_active', 'order')


@admin.register(Alumni)
class AlumniAdmin(admin.ModelAdmin):
    list_display = ('name', 'role', 'academic_year', 'is_active', 'order')
    list_filter = ('is_active',)
    search_fields = ('name', 'role')
    list_editable = ('is_active', 'order')


@admin.register(FAQ)
class FAQAdmin(admin.ModelAdmin):
    list_display = ('question', 'is_active', 'order')
    list_filter = ('is_active',)
    search_fields = ('question', 'answer')
    list_editable = ('is_active', 'order')


class ServiceStepInline(admin.StackedInline):
    model = ServiceStep
    extra = 0
    fields = ('order', 'kind', 'title', 'points')


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ('title', 'icon', 'is_active', 'order', 'updated_at')
    list_editable = ('is_active', 'order')
    search_fields = ('title', 'summary')
    fields = ('title', 'summary', 'icon', 'documents', 'notes', 'order', 'is_active')
    inlines = [ServiceStepInline]


@admin.register(ShuttleLine)
class ShuttleLineAdmin(admin.ModelAdmin):
    list_display = ('name', 'area', 'kind', 'is_active', 'order')
    list_editable = ('is_active', 'order')
    list_filter = ('kind', 'is_active')
    search_fields = ('name', 'area', 'stops')
    fields = ('name', 'area', 'kind', 'stops', 'weekday', 'saturday', 'sunday', 'city_to_campus', 'order', 'is_active')


class DepartmentInline(admin.TabularInline):
    model = Department
    extra = 0
    fields = ('order', 'name', 'teaching_language', 'duration', 'head', 'official_url', 'is_active')


@admin.register(Faculty)
class FacultyAdmin(admin.ModelAdmin):
    list_display = ('name', 'area', 'dean', 'is_active', 'order')
    list_editable = ('is_active', 'order')
    list_filter = ('area', 'is_active')
    search_fields = ('name', 'departments__name', 'dean')
    fields = ('name', 'area', 'icon', 'description', 'teaching_language', 'duration', 'dean', 'official_url', 'order', 'is_active')
    inlines = [DepartmentInline]


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ('name', 'faculty', 'head', 'is_active')
    list_filter = ('faculty', 'is_active')
    search_fields = ('name', 'faculty__name', 'head')
    fields = ('faculty', 'name', 'description', 'teaching_language', 'duration', 'head', 'official_url', 'order', 'is_active')


@admin.register(AboutPage)
class AboutPageAdmin(admin.ModelAdmin):
    """The About page has a single row: it can be edited, never added twice nor deleted."""

    readonly_fields = ('updated_at',)

    def has_add_permission(self, request):
        return not AboutPage.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
