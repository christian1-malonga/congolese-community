from django.apps import AppConfig


class CommunityConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'community'
    verbose_name = 'Vie de la communauté'

    def ready(self):
        from django.db.models.signals import post_save

        from .announcements import announce_soon
        from .scheduler import start

        post_save.connect(lambda **kwargs: announce_soon(), sender='community.Poll', dispatch_uid='announce-polls', weak=False)
        start()
