from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError

class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)

    class Meta:
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name

class Business(models.Model):
    name = models.CharField(max_length=200)
    short_description = models.CharField(max_length=300)
    full_description = models.TextField()
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='businesses')
    contact_person = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)
    whatsapp_number = models.CharField(max_length=20, blank=True)
    instagram_link = models.URLField(blank=True)
    image = models.ImageField(upload_to='business_images/', blank=True, null=True) # New field
    created_at = models.DateTimeField(auto_now_add=True)

    def clean(self):
        super().clean()
        word_count = len(self.short_description.split())
        if word_count > 43:
            raise ValidationError({'short_description': 'La description courte ne peut pas dépasser 43 mots.'})

    def __str__(self):
        return self.name

class BusinessImage(models.Model):
    business = models.ForeignKey(Business, related_name='images', on_delete=models.CASCADE)
    image = models.ImageField(upload_to='business_gallery/')

    def __str__(self):
        return f"Image for {self.business.name}"

class BusinessVideo(models.Model):
    business = models.ForeignKey(Business, related_name='videos', on_delete=models.CASCADE)
    video_url = models.URLField()

    def __str__(self):
        return f"Video for {self.business.name}"

class GalleryImage(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to='gallery_images/')
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='gallery_images') # New category field
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class Like(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    image = models.ForeignKey(GalleryImage, on_delete=models.CASCADE, related_name='likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'image') # Ensure a user can like an image only once

    def __str__(self):
        return f"{self.user.username} likes {self.image.title}"

class CensusData(models.Model):
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    surname = models.CharField(max_length=100)
    date_of_birth = models.DateField(null=True, blank=True)
    place_of_birth = models.CharField(max_length=100, null=True, blank=True)
    province_of_residence = models.CharField(max_length=100, null=True, blank=True)
    department = models.CharField(max_length=100, null=True, blank=True)
    semester = models.CharField(max_length=50, null=True, blank=True)
    degree = models.CharField(max_length=50, null=True, blank=True)
    status = models.CharField(max_length=50, null=True, blank=True)
    student_number = models.CharField(max_length=100, blank=True)
    other_status = models.CharField(max_length=100, blank=True)
    passport_number = models.CharField(max_length=100, null=True, blank=True)
    passport_expiration_date = models.DateField(null=True, blank=True)
    diseases = models.TextField(null=True, blank=True)
    other_disease = models.CharField(max_length=100, blank=True)
    father_name = models.CharField(max_length=100, null=True, blank=True)
    mother_name = models.CharField(max_length=100, null=True, blank=True)
    father_phone_number = models.CharField(max_length=20, null=True, blank=True)
    mother_phone_number = models.CharField(max_length=20, null=True, blank=True)
    phone_number = models.CharField(max_length=20, null=True, blank=True)
    whatsapp_number = models.CharField(max_length=20, null=True, blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.first_name} {self.last_name}'

class Message(models.Model):
    sender_name = models.CharField(max_length=255)
    sender_email = models.EmailField()
    phone_number = models.CharField(max_length=20, null=True, blank=True) # New field
    whatsapp_number = models.CharField(max_length=20, null=True, blank=True)
    subject = models.CharField(max_length=255)
    message_body = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f"From: {self.sender_name} - Subject: {self.subject}"

class Comment(models.Model):
    image = models.ForeignKey(GalleryImage, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    author_name = models.CharField(max_length=100, blank=True)
    author_email = models.EmailField(blank=True)
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Comment by {self.author_name or self.user.username if self.user else 'Anonymous'} on {self.image.title}"

class ContentPage(models.Model):
    title = models.CharField(max_length=255, unique=True)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title
