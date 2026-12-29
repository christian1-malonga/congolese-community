import re
from datetime import date

from rest_framework import serializers
from .models import CensusData
from .passport import check_passport

PASSPORT_NUMBER = re.compile(r'[A-Z]{0,3}\d{5,10}')

class CensusDataSerializer(serializers.ModelSerializer):
    # Never sent back: the file is only read through /api/census-admin/<id>/passport/.
    passport_file = serializers.FileField(write_only=True, required=False)
    has_passport_file = serializers.SerializerMethodField()

    def get_has_passport_file(self, record):
        return bool(record.passport_file)

    def validate_passport_file(self, upload):
        extension, problem = check_passport(upload)
        if problem:
            raise serializers.ValidationError(problem)
        upload.name = f'passeport{extension}'
        return upload

    def validate(self, attrs):
        status_value = attrs.get('status', getattr(self.instance, 'status', None))
        faculty = attrs.get('faculty', getattr(self.instance, 'faculty', None))
        department = attrs.get('department', getattr(self.instance, 'department', None))
        level_of_study = attrs.get('level_of_study', getattr(self.instance, 'level_of_study', None))
        profession = attrs.get('profession', getattr(self.instance, 'profession', None))

        required_fields = (
            'first_name', 'last_name', 'post_name', 'gender', 'place_of_birth',
            'date_of_birth', 'home_country_residence', 'street_name', 'building_name',
            'door_number', 'city_of_residence',
            'email', 'phone_number', 'whatsapp_number',
            'year_of_arrival', 'passport_number', 'passport_expiration_date', 'is_ill', 'father_name',
            'father_phone', 'mother_name', 'mother_phone',
        )
        missing_fields = [field for field in required_fields if attrs.get(field, getattr(self.instance, field, None)) in (None, '')]
        if self.instance is None:
            if not attrs.get('passport_file'):
                missing_fields.append('passport_file')
        else:
            # Replaced at its own address, which also removes the old file.
            attrs.pop('passport_file', None)
        if missing_fields:
            raise serializers.ValidationError({field: 'Ce champ est obligatoire.' for field in missing_fields})

        if status_value == 'student':
            student_number = attrs.get('student_number', getattr(self.instance, 'student_number', None))
            if not student_number or not faculty or not department or not level_of_study:
                raise serializers.ValidationError({
                    'status': 'Les étudiants doivent renseigner le numéro étudiant, la faculté, le département et le niveau d’études.'
                })
        elif status_value == 'worker':
            if not profession:
                raise serializers.ValidationError({'profession': 'La profession est obligatoire pour un travailleur.'})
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

        number = attrs.get('passport_number')
        if number and number != getattr(self.instance, 'passport_number', None):
            number = re.sub(r'[\s-]', '', number).upper()
            if not PASSPORT_NUMBER.fullmatch(number):
                raise serializers.ValidationError({'passport_number': 'Ce numéro n’est pas complet. Exemple : OB1234567.'})
            attrs['passport_number'] = number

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
