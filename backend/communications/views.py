from rest_framework import generics, permissions, status
from rest_framework.response import Response
import logging

from .models import Message
from .serializers import MessageSerializer, notification_email

logger = logging.getLogger(__name__)

class MessageCreateView(generics.CreateAPIView):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'contact'
    throttle_person = 'sender_email'

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message_obj = serializer.save()

        # The message is already saved, so the committee will see it in the
        # administration even when the email cannot leave.
        email_sent = False
        try:
            # 0 when there is nobody to send it to: the visitor must not read that the email left.
            email_sent = bool(notification_email(message_obj).send(fail_silently=False))
        except Exception:
            logger.exception("Contact message %s saved, but its email could not be sent.", message_obj.pk)

        headers = self.get_success_headers(serializer.data)
        return Response({
            "message": (
                "Votre message a été envoyé avec succès à l'administration de la communauté."
                if email_sent else
                "Votre message a bien été reçu. Le comité le lira dans son espace d'administration."
            ),
            "data": serializer.data,
            "email_sent": email_sent
        }, status=status.HTTP_201_CREATED, headers=headers)
