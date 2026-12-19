from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter

from core.cash import CashEntriesView, ExchangeRatesView, CashEntryDetailView, CashReceiptView, EmailTestView, EventRemindersView, FinancialReportView
from core.media import serve_media
from core.payment_claims import BankDetailsView, PaymentClaimReceiptView, PaymentClaimReviewView, PaymentClaimsView
from core.views import (
    RegisterView, CsrfTokenView, PasswordResetRequestView, PasswordResetConfirmView, LoginView, GoogleAuthView, LogoutView, MeView,
    PendingAccountsView, ApproveAccountView, AssignPresidentView, MembershipPaymentsView, RemovePresidentView, TreasuryView,
    MandateDetailView,
    MandateManagementView, TransferMemberToAlumniView, PassportAlertsView,
    CensusAdminViewSet, NotificationDetailView, NotificationListView
)

router = DefaultRouter()
router.register(r'census-admin', CensusAdminViewSet, basename='census-admin')

urlpatterns = [
    path('admin/', admin.site.urls),

    # Auth endpoints
    path('api/auth/csrf/', CsrfTokenView.as_view(), name='auth-csrf'),
    path('api/auth/register/', RegisterView.as_view(), name='auth-register'),
    path('api/auth/login/', LoginView.as_view(), name='auth-login'),
    path('api/auth/google/', GoogleAuthView.as_view(), name='auth-google'),
    path('api/auth/password-reset/', PasswordResetRequestView.as_view(), name='auth-password-reset'),
    path('api/auth/password-reset/confirm/', PasswordResetConfirmView.as_view(), name='auth-password-reset-confirm'),
    path('api/auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('api/auth/me/', MeView.as_view(), name='auth-me'),
    path('api/notifications/', NotificationListView.as_view(), name='notifications'),
    path('api/notifications/<int:pk>/', NotificationDetailView.as_view(), name='notification'),
    path('api/membership/payments/', MembershipPaymentsView.as_view(), name='membership-payments'),
    path('api/membership/bank/', BankDetailsView.as_view(), name='membership-bank'),
    path('api/membership/claims/', PaymentClaimsView.as_view(), name='membership-claims'),
    path('api/membership/claims/<int:claim_id>/review/', PaymentClaimReviewView.as_view(), name='membership-claim-review'),
    path('api/membership/claims/<int:claim_id>/receipt/', PaymentClaimReceiptView.as_view(), name='membership-claim-receipt'),

    path('api/membership/cash/', CashEntriesView.as_view(), name='membership-cash'),
    path('api/membership/cash/<int:entry_id>/', CashEntryDetailView.as_view(), name='membership-cash-entry'),
    path('api/membership/cash/<int:entry_id>/receipt/', CashReceiptView.as_view(), name='membership-cash-receipt'),
    path('api/membership/report/', FinancialReportView.as_view(), name='membership-report'),
    path('api/admin/email-test/', EmailTestView.as_view(), name='admin-email-test'),
    path('api/exchange-rates/', ExchangeRatesView.as_view(), name='exchange-rates'),
    path('api/admin/event-reminders/', EventRemindersView.as_view(), name='admin-event-reminders'),
    path('api/community/', include('community.urls')),

    # President & Admin endpoints
    path('api/admin/pending-accounts/', PendingAccountsView.as_view(), name='pending-accounts'),
    path('api/admin/approve-account/<int:user_id>/', ApproveAccountView.as_view(), name='approve-account'),
    path('api/admin/assign-president/', AssignPresidentView.as_view(), name='assign-president'),
    path('api/admin/remove-president/', RemovePresidentView.as_view(), name='remove-president'),
    path('api/membership/treasury/', TreasuryView.as_view(), name='membership-treasury'),
    path('api/admin/mandates/', MandateManagementView.as_view(), name='mandates-management'),
    path('api/admin/mandates/<int:mandate_id>/', MandateDetailView.as_view(), name='mandate-detail'),
    path('api/admin/members/<int:member_id>/transfer-alumni/', TransferMemberToAlumniView.as_view(), name='transfer-alumni'),
    path('api/admin/passport-alerts/', PassportAlertsView.as_view(), name='passport-alerts'),

    path('api/', include(router.urls)),
    path('api/marketplace/', include('marketplace.urls')),
    path('api/', include('communications.urls')),
    path('api/', include('census.urls')),
    path('api/gallery/', include('gallery.urls')),
    path('api/chatbot/', include('chatbot.urls')),
    path('api/', include('content.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# Uploaded media is served from the local MEDIA_ROOT folder (DEBUG only).
urlpatterns += static(settings.MEDIA_URL, view=serve_media, document_root=settings.MEDIA_ROOT)


# Protected presidency database explorer and management-command endpoints.
from core.database_console import DatabaseRecordsView, DatabaseSchemaView, PassportReminderCommandView

urlpatterns += [
    path('api/admin/database/', DatabaseSchemaView.as_view(), name='admin-database-schema'),
    path('api/admin/database/commands/passport-reminders/', PassportReminderCommandView.as_view(), name='admin-passport-reminders-command'),
    path('api/admin/database/<str:model_name>/', DatabaseRecordsView.as_view(), name='admin-database-records'),
    path('api/admin/database/<str:model_name>/<int:pk>/', DatabaseRecordsView.as_view(), name='admin-database-record-detail'),
]

from core.views import AuthProviderConfigView
urlpatterns += [
    path('api/auth/providers/', AuthProviderConfigView.as_view(), name='auth-providers'),
]

# React mirror of the Django admin site (same ModelAdmin behaviour, site design).
from core.admin_mirror import (
    AdminActionView, AdminChangeFormView, AdminChangeListView, AdminDeleteView,
    AdminHistoryView, AdminIndexView, AdminUserPasswordView,
)

urlpatterns += [
    path('api/admin-site/', AdminIndexView.as_view(), name='admin-site-index'),
    path('api/admin-site/auth/user/<str:pk>/password/', AdminUserPasswordView.as_view(), name='admin-site-user-password'),
    path('api/admin-site/<str:app_label>/<str:model_name>/', AdminChangeListView.as_view(), name='admin-site-changelist'),
    path('api/admin-site/<str:app_label>/<str:model_name>/action/', AdminActionView.as_view(), name='admin-site-action'),
    path('api/admin-site/<str:app_label>/<str:model_name>/add/', AdminChangeFormView.as_view(), name='admin-site-add'),
    path('api/admin-site/<str:app_label>/<str:model_name>/<str:pk>/change/', AdminChangeFormView.as_view(), name='admin-site-change'),
    path('api/admin-site/<str:app_label>/<str:model_name>/<str:pk>/delete/', AdminDeleteView.as_view(), name='admin-site-delete'),
    path('api/admin-site/<str:app_label>/<str:model_name>/<str:pk>/history/', AdminHistoryView.as_view(), name='admin-site-history'),
]
