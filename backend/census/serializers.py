from rest_framework import serializers
from .models import CensusData

class CensusDataSerializer(serializers.ModelSerializer):
    class Meta:
        model = CensusData
        fields = '__all__'
        read_only_fields = ('submitted_at',)
