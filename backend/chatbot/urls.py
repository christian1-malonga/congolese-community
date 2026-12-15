from django.urls import path
from .views import ChatbotView, ChatDocumentView

urlpatterns = [
    path('', ChatbotView.as_view(), name='chatbot'),
    path('document/', ChatDocumentView.as_view(), name='chatbot-document'),
]
