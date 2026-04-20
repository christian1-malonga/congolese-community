from rest_framework import generics, permissions
from .models import CensusData
from .serializers import CensusDataSerializer

class CensusDataCreateView(generics.CreateAPIView):
    queryset = CensusData.objects.all()
    serializer_class = CensusDataSerializer
    permission_classes = [permissions.AllowAny]
