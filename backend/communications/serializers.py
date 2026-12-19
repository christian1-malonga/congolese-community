from rest_framework import serializers
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.utils.html import escape
from .models import Message

class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = '__all__'
        read_only_fields = ('created_at', 'is_read')

    def validate(self, attrs):
        from community.moderation import respect_error

        insult = respect_error(attrs.get('subject'), attrs.get('message_body'), attrs.get('sender_name'))
        if insult:
            raise serializers.ValidationError({'message_body': insult})
        return attrs


def notification_email(message):
    """Build the email that tells the committee a contact message has arrived."""
    name = escape(message.sender_name or '')
    sender_email = escape(message.sender_email or '')
    phone = escape(message.phone_number or '')
    whatsapp = escape(message.whatsapp_number or '')
    subject = escape(message.subject or '')
    body = escape(message.message_body or '')

    def row(label, value):
        if not value:
            return ''
        return (
            '<tr>'
            f'<td style="padding:8px 16px;background:#f4f4f7;font-weight:600;width:180px;">{label}</td>'
            f'<td style="padding:8px 16px;">{value}</td>'
            '</tr>'
        )

    html = (
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e2ea;border-radius:12px;overflow:hidden;">'
        '<div style="background:#0a3d62;color:#ffffff;padding:20px 24px;">'
        '<h2 style="margin:0;font-size:18px;">Nouveau message depuis le site web</h2>'
        f'<p style="margin:4px 0 0;opacity:.85;font-size:13px;">{subject}</p>'
        '</div>'
        '<table style="width:100%;border-collapse:collapse;background:#ffffff;">'
        + row('Nom complet', name)
        + row('Email', sender_email)
        + row('Téléphone', phone)
        + row('WhatsApp', whatsapp)
        + row('Objet', subject)
        + row('Message', body)
        + '</table>'
        f'<div style="padding:16px 24px;background:#f8f8fc;color:#6b7280;font-size:12px;">'
        f'Reçu le {message.created_at:%d/%m/%Y à %H:%M}'
        '</div>'
        '</div>'
    )

    text = (
        f"Nom complet : {message.sender_name or ''}\n"
        f"Email : {message.sender_email or ''}\n"
        f"Téléphone : {message.phone_number or ''}\n"
        f"WhatsApp : {message.whatsapp_number or ''}\n"
        f"Objet : {message.subject or ''}\n\n"
        f"Message :\n{message.message_body or ''}"
    )

    email = EmailMultiAlternatives(
        subject=f"[NEUCA Contact] {message.subject}",
        body=text,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[settings.CONTACT_RECIPIENT_EMAIL],
        reply_to=[message.sender_email],
    )
    email.attach_alternative(html, 'text/html')
    return email