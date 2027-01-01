from rest_framework import generics, permissions
from .models import CensusData
from .serializers import CensusDataSerializer

class CensusDataCreateView(generics.CreateAPIView):
    queryset = CensusData.objects.all()
    serializer_class = CensusDataSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'census'
    throttle_person = 'email'

    def perform_create(self, serializer):
        # Imported here because core.views already depends on this app.
        from core.views import save_census_for

        save_census_for(serializer, self.request.user)
