from datetime import date

from rest_framework import serializers
from .models import CensusData

class CensusDataSerializer(serializers.ModelSerializer):
    def validate(self, attrs):
        status_value = attrs.get('status', getattr(self.instance, 'status', None))
        faculty = attrs.get('faculty', getattr(self.instance, 'faculty', None))
        department = attrs.get('department', getattr(self.instance, 'department', None))
        level_of_study = attrs.get('level_of_study', getattr(self.instance, 'level_of_study', None))
        profession = attrs.get('profession', getattr(self.instance, 'profession', None))
        year_of_arrival = attrs.get('year_of_arrival', getattr(self.instance, 'year_of_arrival', None))

        required_fields = (
            'first_name', 'last_name', 'post_name', 'gender', 'place_of_birth',
            'date_of_birth', 'home_country_residence', 'street_name', 'building_name',
            'apartment_number', 'door_number', 'city_of_residence', 'latitude',
            'longitude', 'email', 'phone_number', 'whatsapp_number', 'field_of_study',
            'passport_number', 'passport_expiration_date', 'is_ill', 'father_name',
            'father_phone', 'mother_name', 'mother_phone',
        )
        missing_fields = [field for field in required_fields if attrs.get(field, getattr(self.instance, field, None)) in (None, '')]
        if missing_fields:
            raise serializers.ValidationError({field: 'Ce champ est obligatoire.' for field in missing_fields})

        if status_value == 'student':
            student_number = attrs.get('student_number', getattr(self.instance, 'student_number', None))
            if not student_number or not faculty or not department or not level_of_study or not year_of_arrival:
                raise serializers.ValidationError({
                    'status': 'Les étudiants doivent renseigner le numéro étudiant, la faculté, le département, le niveau d’études et la date d’arrivée.'
                })
        elif status_value == 'worker':
            if not profession:
                raise serializers.ValidationError({'profession': 'La profession est obligatoire pour un travailleur.'})
            if not year_of_arrival:
                raise serializers.ValidationError({'year_of_arrival': 'La date d’arrivée à Chypre du Nord est obligatoire pour un travailleur.'})
            attrs['student_number'] = None
            attrs['faculty'] = None
            attrs['department'] = None
            attrs['level_of_study'] = None

        is_ill = attrs.get('is_ill', getattr(self.instance, 'is_ill', False))
        illness_type = attrs.get('illness_type', getattr(self.instance, 'illness_type', None))
        other_illness = attrs.get('other_illness', getattr(self.instance, 'other_illness', None))
        if is_ill and not illness_type:
            raise serializers.ValidationError({'illness_type': 'La catégorie de santé est obligatoire.'})
        if is_ill and illness_type == 'other' and not other_illness:
            raise serializers.ValidationError({'other_illness': 'Veuillez préciser votre condition de santé.'})
        if not is_ill:
            attrs['illness_type'] = None
            attrs['other_illness'] = None

        birth_date = attrs.get('date_of_birth')
        if birth_date and birth_date > date.today():
            raise serializers.ValidationError({'date_of_birth': 'La date de naissance ne peut pas être dans le futur.'})

        city = attrs.get('city_of_residence', getattr(self.instance, 'city_of_residence', None))
        if city and city not in dict(CensusData.CITY_CHOICES):
            raise serializers.ValidationError({'city_of_residence': 'Sélectionnez une ville autorisée de Chypre du Nord.'})
        return attrs

    class Meta:
        model = CensusData
        fields = '__all__'
        read_only_fields = (
            'user', 'submitted_at', 'passport_reminder_sent_at',
            'passport_whatsapp_reminder_sent_at', 'president_designated_at',
        )
