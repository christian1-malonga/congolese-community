from rest_framework.authentication import SessionAuthentication


class CsrfEnforcedSessionAuthentication(SessionAuthentication):
    """Require CSRF for every unsafe cookie-session request, including anonymous auth posts."""

    def authenticate(self, request):
        authenticated = super().authenticate(request)
        if authenticated is None and request.method not in ('GET', 'HEAD', 'OPTIONS', 'TRACE'):
            self.enforce_csrf(request)
        return authenticated
