from django.urls import path
from .views import CensusDataCreateView

urlpatterns = [
    path('censusdata/', CensusDataCreateView.as_view(), name='census-create'),
]
