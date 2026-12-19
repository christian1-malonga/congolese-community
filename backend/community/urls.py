from django.urls import path

from .views import (
    ClassifiedDetailView, ClassifiedReviewView, ClassifiedsView, EmergencyContactsView, GuideView,
    PollsView, PollVoteView, SupportView, TestimonialsView,
    AcademicCalendarView, BirthdaysView, DailyTasksView, MessagesView, StudyResourceDetailView, StudyResourceFileView, StudyResourceReviewView,
    StudyResourcesView, SuggestionsView, TestimonialDetailView, TestimonialReviewView,
)

urlpatterns = [
    path('guide/', GuideView.as_view(), name='community-guide'),
    path('emergency/', EmergencyContactsView.as_view(), name='community-emergency'),
    path('support/', SupportView.as_view(), name='community-support'),
    path('testimonials/', TestimonialsView.as_view(), name='community-testimonials'),
    path('testimonials/<int:pk>/', TestimonialDetailView.as_view(), name='community-testimonial'),
    path('testimonials/<int:pk>/review/', TestimonialReviewView.as_view(), name='community-testimonial-review'),
    path('study/', StudyResourcesView.as_view(), name='community-study'),
    path('study/<int:pk>/', StudyResourceDetailView.as_view(), name='community-study-item'),
    path('study/<int:pk>/file/', StudyResourceFileView.as_view(), name='community-study-file'),
    path('study/<int:pk>/review/', StudyResourceReviewView.as_view(), name='community-study-review'),
    path('calendar/', AcademicCalendarView.as_view(), name='community-calendar'),
    path('suggestions/', SuggestionsView.as_view(), name='community-suggestions'),
    path('birthdays/', BirthdaysView.as_view(), name='community-birthdays'),
    path('daily/', DailyTasksView.as_view(), name='community-daily'),
    path('messages/', MessagesView.as_view(), name='community-messages'),
    path('classifieds/', ClassifiedsView.as_view(), name='community-classifieds'),
    path('classifieds/<int:pk>/', ClassifiedDetailView.as_view(), name='community-classified'),
    path('classifieds/<int:pk>/review/', ClassifiedReviewView.as_view(), name='community-classified-review'),
    path('polls/', PollsView.as_view(), name='community-polls'),
    path('polls/<int:pk>/vote/', PollVoteView.as_view(), name='community-poll-vote'),
]
