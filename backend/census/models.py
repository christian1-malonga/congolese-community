from django.db import models

class CensusData(models.Model):
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
    ]
    
    STATUS_CHOICES = [
        ('student', 'Student'),
        ('worker', 'Worker'),
        ('pupil', 'Pupil'),
        ('parent', 'Parent'),
        ('child', 'Child'),
        ('other', 'Other'),
    ]

    # Personal Identity
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    place_of_birth = models.CharField(max_length=200)
    date_of_birth = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    other_status = models.CharField(max_length=100, blank=True, null=True)
    student_number = models.CharField(max_length=50, blank=True, null=True)

    # Residence & Contact
    home_country_residence = models.TextField(verbose_name="Address in DRC")
    street_name = models.CharField(max_length=200, blank=True, null=True)
    building_name = models.CharField(max_length=200, blank=True, null=True)
    apartment_number = models.CharField(max_length=50, blank=True, null=True)
    city_of_residence = models.CharField(max_length=100)
    email = models.EmailField()
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    whatsapp_number = models.CharField(max_length=20, blank=True, null=True)

    # Occupation & Travel
    field_of_study = models.CharField(max_length=200, verbose_name="Field of Study / Profession")
    level_of_study = models.CharField(max_length=200, verbose_name="Level of Study / Company", blank=True, null=True)
    year_of_arrival = models.DateField(blank=True, null=True)
    passport_number = models.CharField(max_length=50, blank=True, null=True)
    passport_expiration_date = models.DateField(blank=True, null=True)

    # Health & Emergency
    is_ill = models.BooleanField(default=False)
    illness_type = models.CharField(max_length=100, blank=True, null=True)
    other_illness = models.CharField(max_length=200, blank=True, null=True)
    father_name = models.CharField(max_length=200)
    father_phone = models.CharField(max_length=20)
    mother_name = models.CharField(max_length=200)
    mother_phone = models.CharField(max_length=20)

    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.city_of_residence})"

    class Meta:
        verbose_name_plural = "Census Data"
        ordering = ['-submitted_at']
