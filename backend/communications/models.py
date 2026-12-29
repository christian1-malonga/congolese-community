from django.db import models

class Message(models.Model):
    sender_name = models.CharField('Nom', max_length=200)
    sender_email = models.EmailField('E-mail')
    phone_number = models.CharField('Téléphone', max_length=20, blank=True, null=True)
    whatsapp_number = models.CharField('WhatsApp', max_length=20, blank=True, null=True)
    subject = models.CharField('Sujet', max_length=255)
    message_body = models.TextField('Message')
    created_at = models.DateTimeField('Reçu le', auto_now_add=True)
    is_read = models.BooleanField('Lu', default=False)

    def __str__(self):
        return f"{self.subject} - from {self.sender_name}"

    class Meta:
        verbose_name = 'Message reçu'
        verbose_name_plural = 'Messages reçus'
        ordering = ['-created_at']
