from django.core.mail import send_mail # Import send_mail
from django.conf import settings # Import settings to access EMAIL_HOST_USER
from datetime import datetime, date # Added datetime and date import
from django.db.models import DateField, DateTimeField, Q # Explicitly import DateField, DateTimeField, and Q
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAuthenticatedOrReadOnly, IsAdminUser
from rest_framework import status
from .permissions import IsAdminUserOrReadOnly # Import custom permission
from .models import Business, GalleryImage, CensusData, Message, Comment, Like, ContentPage, BusinessImage, BusinessVideo
from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from .serializers import (
    BusinessSerializer, GalleryImageSerializer, CensusDataSerializer, 
    MessageSerializer, CommentSerializer, LikeSerializer, ContentPageSerializer,
    BusinessImageSerializer, BusinessVideoSerializer
)
from django.http import HttpResponse, JsonResponse
from openpyxl import Workbook

@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    return JsonResponse({"status": "ok"})

class BusinessViewSet(viewsets.ModelViewSet):
    queryset = Business.objects.all()
    serializer_class = BusinessSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def add_image(self, request, pk=None):
        business = self.get_object()
        serializer = BusinessImageSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(business=business)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def add_video(self, request, pk=None):
        business = self.get_object()
        serializer = BusinessVideoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(business=business)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class BusinessImageViewSet(viewsets.ModelViewSet):
    queryset = BusinessImage.objects.all()
    serializer_class = BusinessImageSerializer
    permission_classes = [IsAdminUser]

class BusinessVideoViewSet(viewsets.ModelViewSet):
    queryset = BusinessVideo.objects.all()
    serializer_class = BusinessVideoSerializer
    permission_classes = [IsAdminUser]

class GalleryImageViewSet(viewsets.ModelViewSet):
    queryset = GalleryImage.objects.all()
    serializer_class = GalleryImageSerializer
    permission_classes = [IsAdminUserOrReadOnly] # Apply custom permission

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated]) # Apply IsAuthenticated for like action
    def like(self, request, pk=None):
        image = self.get_object()
        user = request.user
        
        # Check if the user has already liked this image
        if Like.objects.filter(user=user, image=image).exists():
            return Response({'detail': 'You have already liked this image.'}, status=status.HTTP_400_BAD_REQUEST)

        Like.objects.create(user=user, image=image);
        serializer = self.get_serializer(image, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated]) # Apply IsAuthenticated for unlike action
    def unlike(self, request, pk=None):
        image = self.get_object()
        user = request.user

        try:
            like = Like.objects.get(user=user, image=image)
            like.delete()
            serializer = self.get_serializer(image, context={'request': request})
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Like.DoesNotExist:
            return Response({'detail': 'You have not liked this image.'}, status=status.HTTP_400_BAD_REQUEST)


class CensusDataViewSet(viewsets.ModelViewSet):
    queryset = CensusData.objects.all()
    serializer_class = CensusDataSerializer

    def get_queryset(self):
        queryset = self.queryset
        search_query = self.request.query_params.get('search', None)

        print(f"DEBUG: Search query received for CensusData: '{search_query}'") # ADD THIS LINE

        if search_query:
            queryset = queryset.filter(
                Q(nom__icontains=search_query) |
                Q(post_nom__icontains=search_query) |
                Q(prenom__icontains=search_query)
            )
        
        print(f"DEBUG: CensusData queryset count after filter: {queryset.count()}") # ADD THIS LINE
        return queryset

    @action(detail=False, methods=['get'], permission_classes=[IsAdminUser])
    def export(self, request):
        queryset = self.get_queryset()
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.title = 'Census Data'

        # Add header row
        model_fields = CensusData._meta.get_fields()
        header = [f.verbose_name.capitalize() for f in model_fields if not f.many_to_many and not f.one_to_many]
        worksheet.append(header)

        # Add data rows
        for data in queryset:
            row = []
            for f in model_fields:
                if f.many_to_many or f.one_to_many:
                    continue

                value = getattr(data, f.name)
                
                if isinstance(f, DateField) or isinstance(f, DateTimeField):
                    row.append(value.strftime('%Y-%m-%d %H:%M:%S') if isinstance(value, datetime) else (value.strftime('%Y-%m-%d') if isinstance(value, date) else ''))
                elif value is None:
                    row.append('')
                else:
                    row.append(str(value))
            worksheet.append(row)

        response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        response['Content-Disposition'] = 'attachment; filename=census_data.xlsx'
        workbook.save(response)
        return response

    @action(detail=True, methods=['get'], permission_classes=[IsAdminUser])
    def export_single_excel(self, request, pk=None):
        instance = self.get_object() # Get the single CensusData instance
        
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.title = f'Census Data - {instance.nom} {instance.post_nom}'

        # Add header row
        model_fields = CensusData._meta.get_fields()
        header = [f.verbose_name.capitalize() for f in model_fields if not f.many_to_many and not f.one_to_many]
        worksheet.append(header)

        # Add data row for the single instance
        row_data = []
        for f in model_fields:
            if f.many_to_many or f.one_to_many:
                continue
            
            value = getattr(instance, f.name)
            
            if isinstance(f, DateField) or isinstance(f, DateTimeField):
                row_data.append(value.strftime('%Y-%m-%d %H:%M:%S') if isinstance(value, datetime) else (value.strftime('%Y-%m-%d') if isinstance(value, date) else ''))
            elif value is None:
                row_data.append('')
            else:
                row_data.append(str(value))
        worksheet.append(row_data)

        response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        response['Content-Disposition'] = f'attachment; filename=census_data_{instance.nom}_{instance.post_nom}.xlsx'
        workbook.save(response)
        return response


class MessageViewSet(viewsets.ModelViewSet):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [AllowAny] # Keep AllowAny for now, but ideally IsAdminUser

    def get_queryset(self):
        queryset = self.queryset
        search_query = self.request.query_params.get('search', None)

        if search_query:
            queryset = queryset.filter(
                Q(sender_name__icontains=search_query) |
                Q(sender_email__icontains=search_query) |
                Q(subject__icontains=search_query)
            )
        return queryset

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def reply_message(self, request, pk=None):
        instance = self.get_object() # Get the specific message instance
        reply_text = request.data.get('reply_text', '')

        if not reply_text:
            return Response({'detail': 'Reply text is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Construct email
        subject = f"Re: {instance.subject}"
        message = f"Cher {instance.sender_name},\n\n{reply_text}\n\nCordialement,\nVotre équipe"
        from_email = settings.DEFAULT_FROM_EMAIL
        recipient_list = [instance.sender_email]

        try:
            send_mail(subject, message, from_email, recipient_list, fail_silently=False)
            return Response({'detail': 'Reply sent successfully.'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'detail': f'Failed to send reply: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CommentViewSet(viewsets.ModelViewSet):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticatedOrReadOnly] # Apply DRF's IsAuthenticatedOrReadOnly

    def perform_create(self, serializer):
        serializer.save(user=self.request.user) # User will always be authenticated due to permission_classes

class ContentPageViewSet(viewsets.ModelViewSet):
    queryset = ContentPage.objects.all()
    serializer_class = ContentPageSerializer
    permission_classes = [IsAdminUserOrReadOnly]