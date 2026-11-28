from django.db import models

class Message(models.Model):
    sender_name = models.CharField(max_length=200)
    sender_email = models.EmailField()
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    whatsapp_number = models.CharField(max_length=20, blank=True, null=True)
    subject = models.CharField(max_length=255)
    message_body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.subject} - from {self.sender_name}"

    class Meta:
        ordering = ['-created_at']
