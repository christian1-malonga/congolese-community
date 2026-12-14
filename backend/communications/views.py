from django.core.mail import send_mail
from django.conf import settings
from rest_framework import generics, permissions, status
from rest_framework.response import Response
import logging

from .models import Message
from .serializers import MessageSerializer

logger = logging.getLogger(__name__)

class MessageCreateView(generics.CreateAPIView):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'contact'

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message_obj = serializer.save()

        # Send email notification to official community email address
        recipient_email = getattr(settings, 'CONTACT_RECIPIENT_EMAIL', 'neucongoleseassociation@gmail.com')
        subject = f"[NEUCA Contact] {message_obj.subject}"
        body = (
            f"Nouveau message reçu depuis le formulaire de contact NEUCA:\n\n"
            f"Nom: {message_obj.sender_name}\n"
            f"Email: {message_obj.sender_email}\n"
            f"Téléphone: {message_obj.phone_number or 'Non renseigné'}\n"
            f"WhatsApp: {message_obj.whatsapp_number or 'Non renseigné'}\n\n"
            f"Sujet: {message_obj.subject}\n\n"
            f"Message:\n{message_obj.message_body}\n"
        )

        email_sent = False
        try:
            send_mail(
                subject=subject,
                message=body,
                from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', recipient_email),
                recipient_list=[recipient_email],
                fail_silently=False
            )
            email_sent = True
        except Exception as e:
            logger.error(f"Erreur d'envoi d'email contact: {e}")

        headers = self.get_success_headers(serializer.data)
        return Response({
            "message": (
                "Votre message a été envoyé avec succès à l'administration de la communauté."
                if email_sent else
                "Votre message a été enregistré, mais l'envoi email a échoué. L'administration doit vérifier la configuration email."
            ),
            "data": serializer.data,
            "email_sent": email_sent
        }, status=status.HTTP_201_CREATED, headers=headers)
