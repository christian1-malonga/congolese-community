from rest_framework import generics, permissions
from .models import CensusData
from .serializers import CensusDataSerializer

class CensusDataCreateView(generics.CreateAPIView):
    queryset = CensusData.objects.all()
    serializer_class = CensusDataSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'census'

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(user=user)
