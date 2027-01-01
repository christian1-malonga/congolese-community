"""How many requests one person, and one Internet address, may make in a given time.

On the campus Wi-Fi everybody has the same address: counting by address alone would block the whole campus after a
few sign-ins. So each person has a limit, and the address they share has a much higher one. The rates are in
settings.py: « auth » for one person, « auth_address » for everybody behind one address.
"""

import hashlib
import math
from types import SimpleNamespace

from django.conf import settings
from django.contrib import admin
from django.http import HttpResponse
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle, UserRateThrottle


def _signed_in(request):
    return bool(request.user and request.user.is_authenticated)


def _person(request, view):
    """Who is asking: what the view names in `throttle_person` (the email typed in the form), or else the browser."""
    field = getattr(view, 'throttle_person', None)
    typed = request.data.get(field) if field and hasattr(request.data, 'get') else None
    if isinstance(typed, str) and typed.strip():
        return typed.strip().casefold()
    return request.COOKIES.get(settings.CSRF_COOKIE_NAME, '')


class MemberRateThrottle(UserRateThrottle):
    """Visitors are left to AnonRateThrottle: the original class counts them here too, by address."""

    def get_cache_key(self, request, view):
        return super().get_cache_key(request, view) if _signed_in(request) else None


class PersonRateThrottle(ScopedRateThrottle):
    """The limit of one person for the `throttle_scope` of a view."""

    def get_cache_key(self, request, view):
        if _signed_in(request):
            return super().get_cache_key(request, view)
        # Hashed: an email has no place in the cache, and may hold characters that a key cannot.
        who = hashlib.sha256(f'{self.get_ident(request)}|{_person(request, view)}'.encode()).hexdigest()
        return self.cache_format % {'scope': self.scope, 'ident': who}


class AddressRateThrottle(SimpleRateThrottle):
    """The limit of all the visitors behind one address, for somebody who would change name at each attempt."""

    def __init__(self):
        pass  # The rate depends on the view: see allow_request.

    def allow_request(self, request, view):
        scope = getattr(view, 'throttle_scope', None)
        if not scope or _signed_in(request):
            return True
        self.scope = f'{scope}_address'
        self.rate = self.get_rate()
        self.num_requests, self.duration = self.parse_rate(self.rate)
        return super().allow_request(request, view)

    def get_cache_key(self, request, view):
        return self.cache_format % {'scope': self.scope, 'ident': self.get_ident(request)}


def admin_login(request):
    """The sign-in page of /admin/, with the same limit as the site: attempts on both count together."""
    if request.method == 'POST':
        request.data = request.POST
        door = SimpleNamespace(throttle_scope='auth', throttle_person='username')
        refused = [t for t in (PersonRateThrottle(), AddressRateThrottle()) if not t.allow_request(request, door)]
        if refused:
            seconds = math.ceil(max(t.wait() or 0 for t in refused))
            return HttpResponse(
                f'Trop d’essais de connexion. Réessayez dans {math.ceil(seconds / 60)} min.',
                status=429, content_type='text/plain; charset=utf-8', headers={'Retry-After': str(seconds)},
            )
    return admin.site.login(request)
