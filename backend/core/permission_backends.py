"""Grant the community presidency the Django model permissions it needs.

Superusers keep every permission (Django default).  Users whose profile role is
``president`` or ``admin`` receive view/add/change/delete on the community apps,
so both /admin/ (if staff) and the React admin mirror show them the same tables.
Account models (auth.User / auth.Group) remain superuser-only.
"""

PRESIDENCY_APP_LABELS = {'census', 'communications', 'community', 'content', 'gallery', 'marketplace', 'core'}


def _is_presidency(user):
    if not user or not user.is_active or not user.is_authenticated:
        return False
    profile = getattr(user, 'profile', None)
    return bool(profile and profile.role in {'president', 'admin'} and profile.approval_status == 'approved')


class PresidencyPermissionBackend:
    def authenticate(self, request, **credentials):
        return None

    def has_perm(self, user_obj, perm, obj=None):
        if not _is_presidency(user_obj):
            return False
        app_label = perm.split('.', 1)[0]
        return app_label in PRESIDENCY_APP_LABELS

    def has_module_perms(self, user_obj, app_label):
        return _is_presidency(user_obj) and app_label in PRESIDENCY_APP_LABELS
