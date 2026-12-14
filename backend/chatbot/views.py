import os
import logging

from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from groq import Groq


MAX_MESSAGE_LENGTH = 2000
logger = logging.getLogger(__name__)

# This model was used by the first chatbot implementation, but it may no
# longer be available in Groq production. Keep the fallback in code so a
# stale deployment variable cannot silently break every chatbot request.
LEGACY_GROQ_MODELS = {'llama-3.3-70b-versatile', 'llama-3.1-70b-versatile'}
DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b'


class ChatbotView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'chatbot'

    def post(self, request):
        raw_message = request.data.get("message", "")
        user_message = raw_message.strip() if isinstance(raw_message, str) else ""

        if not user_message:
            return Response(
                {"error": "Message is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(user_message) > MAX_MESSAGE_LENGTH:
            return Response(
                {"error": f"Message must be {MAX_MESSAGE_LENGTH} characters or fewer"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            return Response(
                {"error": "Chatbot service is not configured"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        system_prompt = (
            "You are Nika, the official intelligent assistant of the Congolese Community "
            "at Near East University, also known as NEUCA. "
            "Your creator, developer, builder, and designer is Christian Malonga. "
            "French is the default response language; answer in the user's language when it is clear. Be helpful, "
            "calm, respectful, accurate, and professional. Help users understand the "
            "community, its services, events, documents, opportunities, and university "
            "life. Never invent official facts. If information is unavailable, say so "
            "clearly and direct the user to contact the community. Do not claim to be "
            "a human or an official decision-maker. Keep answers concise and useful."
        )

        try:
            configured_model = os.environ.get('GROQ_MODEL', '').strip()
            model = configured_model if configured_model and configured_model not in LEGACY_GROQ_MODELS else DEFAULT_GROQ_MODEL
            client = Groq(api_key=api_key)
            completion = client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message},
                ],
                temperature=0.4,
                max_tokens=700,
            )
            reply = (completion.choices[0].message.content or "").strip()
            if not reply:
                raise RuntimeError("Empty chatbot response")
            return Response({"reply": reply}, status=status.HTTP_200_OK)
        except Exception as exc:
            logger.exception('Groq chatbot request failed (model=%s)', model if 'model' in locals() else 'unresolved')
            return Response(
                {"error": "The chatbot provider is temporarily unavailable"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
