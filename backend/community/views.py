"""API of the community pages.  Public: guide, emergency numbers, testimonials, support.
Approved members only: classifieds and votes."""

import os

from django.conf import settings
from django.core.mail import send_mail

from django.db import IntegrityError, transaction
from django.db.models import F, Q
from django.utils import timezone
from PIL import Image, UnidentifiedImageError
from rest_framework import permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from content.views import ApprovedMemberPermission
from core.currency import clean_currency, symbol
from core.models import BankDetails, Notification, person_name
from core.payment_claims import _bank_data, _managers
from core.views import is_community_manager

from .moderation import respect_error
from .models import (
    AcademicDate, Classified, EmergencyContact, GuideStep, Poll, PollOption, PollParticipation, StudyResource,
    Suggestion, Testimonial,
)

IMAGE_MAX_BYTES = 5 * 1024 * 1024
IMAGE_FORMATS = {'JPEG', 'PNG', 'WEBP', 'MPO'}


def _media(request, field):
    if not field:
        return None
    try:
        return request.build_absolute_uri(field.url)
    except ValueError:
        return None


def _check_image(upload):
    """None when the picture is fine, else the reason in French."""
    if upload.size > IMAGE_MAX_BYTES:
        return 'La photo dépasse 5 Mo.'
    if os.path.splitext(upload.name)[1].lower() not in {'.jpg', '.jpeg', '.png', '.webp'}:
        return 'Envoyez une photo en JPG, PNG ou WEBP.'
    try:
        with Image.open(upload) as picture:
            picture.verify()
            if picture.format not in IMAGE_FORMATS:
                return 'Envoyez une photo en JPG, PNG ou WEBP.'
    except (UnidentifiedImageError, OSError, SyntaxError):
        return 'Cette photo est illisible.'
    finally:
        upload.seek(0)
    return None


def _text(data, key, limit):
    return str(data.get(key) or '').strip()[:limit]


def _notify_managers(title, body):
    Notification.objects.bulk_create([
        Notification(user=manager, kind='community', title=title, body=body) for manager in _managers()
    ])


# ── public pages ───────────────────────────────────────────────────────────

class GuideView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        steps = GuideStep.objects.filter(is_active=True)
        return Response([
            {'id': s.id, 'phase': s.phase, 'phase_label': s.get_phase_display(), 'title': s.title,
             'description': s.description, 'link_url': s.link_url, 'link_label': s.link_label}
            for s in steps
        ])


class EmergencyContactsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        contacts = EmergencyContact.objects.filter(is_active=True)
        return Response([
            {'id': c.id, 'category': c.category, 'category_label': c.get_category_display(), 'name': c.name, 'phone': c.phone, 'note': c.note}
            for c in contacts
        ])


class SupportView(APIView):
    """The bank account for donations: the same account as the dues."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        bank = _bank_data(BankDetails.current())
        if not bank['configured']:
            return Response({'configured': False})
        return Response({key: bank[key] for key in ('account_holder', 'bank_name', 'iban', 'iban_display', 'configured')})


def _testimonial_data(request, item, review=False):
    data = {'id': item.id, 'name': item.name, 'role': item.role, 'quote': item.quote, 'photo': _media(request, item.photo)}
    if review:
        data.update({'status': item.status, 'status_label': item.get_status_display(), 'reason': item.reason, 'created_at': item.created_at})
    return data


class TestimonialsView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    throttle_scope = 'community_post'

    def get_permissions(self):
        return [permissions.AllowAny()] if self.request.method == 'GET' else [ApprovedMemberPermission()]

    def get_throttles(self):
        if self.request.method == 'GET':
            return []
        return super().get_throttles()

    def get(self, request):
        # ?mine=1: the member's own testimonials, with where they stand.
        if request.query_params.get('mine') and request.user.is_authenticated:
            return Response([_testimonial_data(request, t, review=True) for t in Testimonial.objects.filter(user=request.user).order_by('-created_at')])
        # ?review=1&status=…: the bureau's list.
        if request.query_params.get('review') and request.user.is_authenticated and is_community_manager(request.user):
            wanted = request.query_params.get('status') or 'pending'
            items = Testimonial.objects.filter(status=wanted)
            if wanted == 'pending':
                items = items.order_by('created_at')
            return Response([_testimonial_data(request, t, review=True) for t in items])
        return Response([_testimonial_data(request, t) for t in Testimonial.objects.filter(status='approved')])

    def post(self, request):
        quote = _text(request.data, 'quote', 1200)
        if len(quote) < 30:
            return Response({'error': 'Écrivez au moins quelques phrases (30 caractères).'}, status=status.HTTP_400_BAD_REQUEST)
        insult = respect_error(quote, _text(request.data, 'name', 160), _text(request.data, 'role', 160))
        if insult:
            return Response({'error': insult}, status=status.HTTP_400_BAD_REQUEST)
        photo = request.FILES.get('photo')
        if photo:
            problem = _check_image(photo)
            if problem:
                return Response({'error': problem}, status=status.HTTP_400_BAD_REQUEST)
        manager = is_community_manager(request.user)
        testimonial = Testimonial.objects.create(
            status='approved' if manager else 'pending',
            reviewed_by=request.user if manager else None, reviewed_at=timezone.now() if manager else None,
            user=request.user,
            name=_text(request.data, 'name', 160) or person_name(request.user),
            role=_text(request.data, 'role', 160),
            quote=quote,
            photo=photo,
        )
        if not manager:
            _notify_managers('Témoignage à valider', f'{testimonial.name} a envoyé un témoignage. Validez-le ou refusez-le depuis l’espace président, onglet « Témoignages ».')
        return Response(_testimonial_data(request, testimonial, review=True), status=status.HTTP_201_CREATED)


# ── classifieds ────────────────────────────────────────────────────────────

def _classified_data(request, item):
    return {
        'id': item.id, 'category': item.category, 'category_label': item.get_category_display(),
        'title': item.title, 'description': item.description, 'price': item.price, 'currency': item.currency, 'symbol': symbol(item.currency), 'contact': item.contact,
        'image': _media(request, item.image), 'author_name': item.author_name, 'is_closed': item.is_closed,
        'created_at': item.created_at, 'expires_on': item.expires_on,
        'status': item.status, 'status_label': item.get_status_display(), 'reason': item.reason,
        'is_mine': item.author_id == request.user.id,
        'can_remove': item.author_id == request.user.id or is_community_manager(request.user),
    }


class ClassifiedsView(APIView):
    permission_classes = [ApprovedMemberPermission]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    throttle_scope = 'community_post'

    def get_throttles(self):
        if self.request.method == 'GET':
            return []
        return super().get_throttles()

    def get(self, request):
        if request.query_params.get('review') and is_community_manager(request.user):
            wanted = request.query_params.get('status') or 'pending'
            items = Classified.objects.filter(status=wanted).select_related('author')
            if wanted == 'pending':
                items = items.order_by('created_at')
            return Response([_classified_data(request, item) for item in items])
        today = timezone.localdate()
        items = Classified.objects.filter(Q(status='approved', is_closed=False, expires_on__gte=today) | Q(author=request.user))
        return Response([_classified_data(request, item) for item in items])

    def post(self, request):
        data = request.data
        title = _text(data, 'title', 120)
        description = _text(data, 'description', 2000)
        contact = _text(data, 'contact', 120)
        category = _text(data, 'category', 20)
        errors = {}
        if len(title) < 3:
            errors['title'] = 'Donnez un titre.'
        if len(description) < 10:
            errors['description'] = 'Décrivez votre annonce en une ou deux phrases.'
        if not contact:
            errors['contact'] = 'Indiquez comment vous joindre.'
        if category not in dict(Classified.CATEGORY_CHOICES):
            errors['category'] = 'Choisissez une catégorie.'
        insult = respect_error(title, description, contact)
        if insult:
            errors['description'] = insult
        price = None
        raw_price = _text(data, 'price', 20).replace(',', '.')
        if raw_price:
            try:
                price = round(float(raw_price), 2)
                if price < 0 or price > 10_000_000:
                    raise ValueError
            except ValueError:
                errors['price'] = 'Le prix doit être un nombre.'
        image = request.FILES.get('image')
        if image:
            problem = _check_image(image)
            if problem:
                errors['image'] = problem
        if errors:
            return Response({'error': next(iter(errors.values())), 'fields': errors}, status=status.HTTP_400_BAD_REQUEST)
        if Classified.objects.filter(author=request.user, is_closed=False, expires_on__gte=timezone.localdate()).count() >= 10:
            return Response({'error': 'Vous avez déjà 10 annonces en ligne. Terminez-en une avant d’en publier une autre.'}, status=status.HTTP_400_BAD_REQUEST)
        manager = is_community_manager(request.user)
        item = Classified.objects.create(
            author=request.user, category=category, title=title, description=description,
            price=price, currency=clean_currency(data.get('currency')), contact=contact, image=image,
            # The bureau's own ads need no review.
            status='approved' if manager else 'pending',
            reviewed_by=request.user if manager else None, reviewed_at=timezone.now() if manager else None,
        )
        if not manager:
            _notify_managers('Petite annonce à valider', f'{item.author_name} a envoyé l’annonce « {item.title} ». Validez-la ou refusez-la depuis l’espace président, onglet « Petites annonces ».')
        return Response(_classified_data(request, item), status=status.HTTP_201_CREATED)


class ClassifiedDetailView(APIView):
    permission_classes = [ApprovedMemberPermission]

    def _get(self, request, pk):
        item = Classified.objects.filter(pk=pk).first()
        if not item or not (item.author_id == request.user.id or is_community_manager(request.user)):
            return None
        return item

    def patch(self, request, pk):
        item = self._get(request, pk)
        if not item:
            return Response({'error': 'Annonce introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if 'is_closed' in request.data and item.status == 'approved':
            item.is_closed = str(request.data['is_closed']).lower() in {'true', '1'}
            if not item.is_closed and item.expires_on < timezone.localdate():
                from .models import _default_expiry
                item.expires_on = _default_expiry()
            item.save(update_fields=['is_closed', 'expires_on'])
        return Response(_classified_data(request, item))

    def delete(self, request, pk):
        item = self._get(request, pk)
        if not item:
            return Response({'error': 'Annonce introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if item.image:
            item.image.delete(save=False)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── votes ──────────────────────────────────────────────────────────────────

def _poll_data(poll, user, voted_ids, manager):
    state = poll.state
    options = list(poll.options.all())
    total = sum(option.votes for option in options)
    show = state == 'closed' or poll.show_results_live or manager
    return {
        'id': poll.id, 'kind': poll.kind, 'kind_label': poll.get_kind_display(), 'title': poll.title,
        'description': poll.description, 'opens_at': poll.opens_at, 'closes_at': poll.closes_at, 'state': state,
        'has_voted': poll.id in voted_ids, 'participants': poll.participations.count(),
        'results_visible': show, 'total_votes': total if show else None,
        'options': [
            {'id': option.id, 'label': option.label, 'description': option.description, 'votes': option.votes if show else None}
            for option in options
        ],
    }


class PollsView(APIView):
    permission_classes = [ApprovedMemberPermission]

    def get(self, request):
        polls = Poll.objects.filter(is_published=True).prefetch_related('options')
        voted = set(PollParticipation.objects.filter(user=request.user).values_list('poll_id', flat=True))
        manager = is_community_manager(request.user)
        return Response([_poll_data(poll, request.user, voted, manager) for poll in polls])


class PollVoteView(APIView):
    permission_classes = [ApprovedMemberPermission]

    def post(self, request, pk):
        poll = Poll.objects.filter(pk=pk, is_published=True).first()
        if not poll:
            return Response({'error': 'Ce vote n’existe pas.'}, status=status.HTTP_404_NOT_FOUND)
        if poll.state != 'open':
            return Response({'error': 'Ce vote n’est pas ouvert.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            option_id = int(request.data.get('option'))
        except (TypeError, ValueError):
            return Response({'error': 'Choisissez une réponse.'}, status=status.HTTP_400_BAD_REQUEST)
        if not poll.options.filter(pk=option_id).exists():
            return Response({'error': 'Choisissez une réponse.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            with transaction.atomic():
                PollParticipation.objects.create(poll=poll, user=request.user)
                PollOption.objects.filter(pk=option_id).update(votes=F('votes') + 1)
        except IntegrityError:
            return Response({'error': 'Vous avez déjà voté.'}, status=status.HTTP_409_CONFLICT)
        poll.refresh_from_db()
        return Response(_poll_data(poll, request.user, {poll.id}, is_community_manager(request.user)))


class ClassifiedReviewView(APIView):
    """The president or an admin publishes an ad, or refuses it with a reason."""
    permission_classes = [ApprovedMemberPermission]

    def post(self, request, pk):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        action = request.data.get('action')
        reason = _text(request.data, 'reason', 255)
        if action not in {'approve', 'reject'}:
            return Response({'error': 'Choisissez « valider » ou « refuser ».'}, status=status.HTTP_400_BAD_REQUEST)
        if action == 'reject' and len(reason) < 3:
            return Response({'error': 'Expliquez en quelques mots pourquoi l’annonce est refusée.'}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            item = Classified.objects.select_for_update().filter(pk=pk).first()
            if not item:
                return Response({'error': 'Annonce introuvable.'}, status=status.HTTP_404_NOT_FOUND)
            if item.status != 'pending':
                return Response({'error': 'Cette annonce a déjà été traitée.'}, status=status.HTTP_409_CONFLICT)
            item.status = 'approved' if action == 'approve' else 'rejected'
            item.reason = '' if action == 'approve' else reason
            item.reviewed_by = request.user
            item.reviewed_at = timezone.now()
            if action == 'approve':
                from .models import _default_expiry
                item.expires_on = _default_expiry()
            item.save()
        if action == 'approve':
            title, body = 'Votre annonce est publiée', f'Le bureau a validé « {item.title} ». Les membres la voient maintenant dans les petites annonces.'
        else:
            title, body = 'Votre annonce a été refusée', f'Le bureau a refusé « {item.title} ». Raison : {item.reason}'
        Notification.objects.create(user=item.author, kind='community', title=title, body=body)
        if item.author.email:
            send_mail(title, body, settings.DEFAULT_FROM_EMAIL, [item.author.email], fail_silently=True)
        return Response(_classified_data(request, item))


# ── shared review (testimonials and course bank) ───────────────────────────

def _review(request, model, pk, allowed_from, describe):
    """Approve or refuse an item.  `describe(item, action)` gives the author's notification (title, body)."""
    if not is_community_manager(request.user):
        return None, Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
    action = request.data.get('action')
    reason = _text(request.data, 'reason', 255)
    if action not in {'approve', 'reject'}:
        return None, Response({'error': 'Choisissez « valider » ou « refuser ».'}, status=status.HTTP_400_BAD_REQUEST)
    if action == 'reject' and len(reason) < 3:
        return None, Response({'error': 'Expliquez en quelques mots pourquoi c’est refusé.'}, status=status.HTTP_400_BAD_REQUEST)
    with transaction.atomic():
        item = model.objects.select_for_update().filter(pk=pk).first()
        if not item:
            return None, Response({'error': 'Introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        target = 'approved' if action == 'approve' else 'rejected'
        if item.status == target or item.status not in allowed_from[action]:
            return None, Response({'error': 'Cet élément a déjà été traité.'}, status=status.HTTP_409_CONFLICT)
        item.status = target
        item.reason = '' if action == 'approve' else reason
        item.reviewed_by = request.user
        item.reviewed_at = timezone.now()
        item.save()
    author = getattr(item, 'user', None) if hasattr(item, 'user') else getattr(item, 'author', None)
    if author:
        title, body = describe(item, action)
        Notification.objects.create(user=author, kind='community', title=title, body=body)
        if author.email:
            send_mail(title, body, settings.DEFAULT_FROM_EMAIL, [author.email], fail_silently=True)
    return item, None


class TestimonialReviewView(APIView):
    """Publish a testimonial, refuse it, or take a published one off the site."""
    permission_classes = [ApprovedMemberPermission]

    def post(self, request, pk):
        def describe(item, action):
            if action == 'approve':
                return 'Votre témoignage est publié', 'Merci ! Le bureau a publié votre témoignage sur la page « Témoignages » du site.'
            return 'Votre témoignage n’a pas été publié', f'Le bureau n’a pas publié votre témoignage. Raison : {item.reason}'

        item, error = _review(request, Testimonial, pk, {'approve': {'pending', 'rejected'}, 'reject': {'pending', 'approved'}}, describe)
        return error or Response(_testimonial_data(request, item, review=True))


class TestimonialDetailView(APIView):
    permission_classes = [ApprovedMemberPermission]

    def delete(self, request, pk):
        item = Testimonial.objects.filter(pk=pk).first()
        if not item or not (item.user_id == request.user.id or is_community_manager(request.user)):
            return Response({'error': 'Témoignage introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if item.photo:
            item.photo.delete(save=False)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── course bank ────────────────────────────────────────────────────────────

STUDY_MAX_BYTES = 20 * 1024 * 1024
# Extension → what the first bytes of the file must be.
STUDY_SIGNATURES = {
    '.pdf': (b'%PDF',),
    '.docx': (b'PK\x03\x04',), '.pptx': (b'PK\x03\x04',), '.xlsx': (b'PK\x03\x04',),
    '.doc': (b'\xd0\xcf\x11\xe0',), '.ppt': (b'\xd0\xcf\x11\xe0',), '.xls': (b'\xd0\xcf\x11\xe0',),
    '.jpg': (b'\xff\xd8\xff',), '.jpeg': (b'\xff\xd8\xff',), '.png': (b'\x89PNG',),
}
STUDY_INLINE = {'.pdf', '.jpg', '.jpeg', '.png'}


def _check_study_file(upload):
    if upload.size > STUDY_MAX_BYTES:
        return 'Le fichier dépasse 20 Mo.'
    extension = os.path.splitext(upload.name)[1].lower()
    if extension not in STUDY_SIGNATURES:
        return 'Envoyez un PDF, un Word, un PowerPoint, un Excel ou une photo (JPG, PNG).'
    head = upload.read(8)
    upload.seek(0)
    if not any(head.startswith(signature) for signature in STUDY_SIGNATURES[extension]):
        return 'Ce fichier semble abîmé ou ne correspond pas à son extension.'
    return None


def _study_data(request, item):
    manager = is_community_manager(request.user)
    return {
        'id': item.id, 'kind': item.kind, 'kind_label': item.get_kind_display(), 'title': item.title,
        'course': item.course, 'course_code': item.course_code, 'description': item.description,
        'academic_year': item.academic_year, 'faculty_id': item.faculty_id, 'faculty': item.faculty.name if item.faculty else '',
        'file_name': item.file_name, 'file_size': item.file_size, 'file_type': os.path.splitext(item.file.name)[1].lstrip('.').lower(),
        'download_url': f'/api/community/study/{item.id}/file/',
        'author_name': item.author_name, 'created_at': item.created_at, 'downloads': item.downloads,
        'status': item.status, 'status_label': item.get_status_display(), 'reason': item.reason,
        'is_mine': item.author_id == request.user.id,
        'can_remove': item.author_id == request.user.id or manager,
    }


class StudyResourcesView(APIView):
    permission_classes = [ApprovedMemberPermission]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    throttle_scope = 'community_post'

    def get_throttles(self):
        return [] if self.request.method == 'GET' else super().get_throttles()

    def get(self, request):
        items = StudyResource.objects.select_related('faculty')
        if request.query_params.get('review') and is_community_manager(request.user):
            wanted = request.query_params.get('status') or 'pending'
            items = items.filter(status=wanted)
            if wanted == 'pending':
                items = items.order_by('created_at')
        else:
            items = items.filter(Q(status='approved') | Q(author=request.user))
        return Response([_study_data(request, item) for item in items])

    def post(self, request):
        data = request.data
        title = _text(data, 'title', 160)
        course = _text(data, 'course', 160)
        kind = _text(data, 'kind', 20)
        errors = {}
        if len(title) < 3:
            errors['title'] = 'Donnez un titre.'
        if len(course) < 2:
            errors['course'] = 'Indiquez la matière.'
        if kind not in dict(StudyResource.KIND_CHOICES):
            errors['kind'] = 'Choisissez le type de document.'
        faculty = None
        raw_faculty = _text(data, 'faculty', 10)
        if raw_faculty:
            from content.models import Faculty
            faculty = Faculty.objects.filter(pk=raw_faculty if raw_faculty.isdigit() else 0).first()
            if not faculty:
                errors['faculty'] = 'Choisissez une faculté de la liste.'
        upload = request.FILES.get('file')
        if not upload:
            errors['file'] = 'Ajoutez le fichier.'
        else:
            problem = _check_study_file(upload)
            if problem:
                errors['file'] = problem
        insult = respect_error(title, course, _text(data, 'description', 1000))
        if insult:
            errors['description'] = insult
        if errors:
            return Response({'error': next(iter(errors.values())), 'fields': errors}, status=status.HTTP_400_BAD_REQUEST)
        if StudyResource.objects.filter(author=request.user, status='pending').count() >= 20:
            return Response({'error': 'Vous avez déjà 20 documents en attente. Attendez que le bureau les relise.'}, status=status.HTTP_400_BAD_REQUEST)
        manager = is_community_manager(request.user)
        item = StudyResource.objects.create(
            faculty=faculty, course=course, course_code=_text(data, 'course_code', 30).upper(), kind=kind, title=title,
            description=_text(data, 'description', 1000), academic_year=_text(data, 'academic_year', 20),
            file=upload, file_name=os.path.basename(upload.name)[:200], file_size=upload.size, author=request.user,
            status='approved' if manager else 'pending',
            reviewed_by=request.user if manager else None, reviewed_at=timezone.now() if manager else None,
        )
        if not manager:
            _notify_managers('Cours à valider', f'{item.author_name} a partagé « {item.title} » ({item.course}). Validez-le ou refusez-le depuis l’espace président, onglet « Cours et examens ».')
        return Response(_study_data(request, item), status=status.HTTP_201_CREATED)


class StudyResourceDetailView(APIView):
    permission_classes = [ApprovedMemberPermission]

    def delete(self, request, pk):
        item = StudyResource.objects.filter(pk=pk).first()
        if not item or not (item.author_id == request.user.id or is_community_manager(request.user)):
            return Response({'error': 'Document introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        item.file.delete(save=False)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StudyResourceFileView(APIView):
    """The file itself, only for members.  A document waiting for review is open to its author and the bureau."""
    permission_classes = [ApprovedMemberPermission]

    def get(self, request, pk):
        from django.http import FileResponse

        item = StudyResource.objects.filter(pk=pk).first()
        allowed = item and (item.status == 'approved' or item.author_id == request.user.id or is_community_manager(request.user))
        if not allowed:
            return Response({'error': 'Document introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            file = item.file.open('rb')
        except (FileNotFoundError, ValueError):
            return Response({'error': 'Document introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if item.status == 'approved' and request.query_params.get('count') != '0':
            StudyResource.objects.filter(pk=pk).update(downloads=F('downloads') + 1)
        extension = os.path.splitext(item.file.name)[1].lower()
        import mimetypes
        from urllib.parse import quote
        name = item.file_name or f'document-{item.id}{extension}'
        if not name.lower().endswith(extension):
            name += extension
        response = FileResponse(file, content_type=mimetypes.guess_type(item.file.name)[0] or 'application/octet-stream')
        disposition = 'inline' if extension in STUDY_INLINE else 'attachment'
        response['Content-Disposition'] = f"{disposition}; filename*=UTF-8''{quote(name)}"
        response['X-Content-Type-Options'] = 'nosniff'
        if extension != '.pdf':
            response['Content-Security-Policy'] = "default-src 'none'; img-src 'self'"
        response['Cache-Control'] = 'private, no-store'
        return response


class StudyResourceReviewView(APIView):
    permission_classes = [ApprovedMemberPermission]

    def post(self, request, pk):
        def describe(item, action):
            if action == 'approve':
                return 'Votre document est en ligne', f'Merci ! « {item.title} » est maintenant dans la banque de cours, pour tous les membres.'
            return 'Votre document a été refusé', f'Le bureau a refusé « {item.title} ». Raison : {item.reason}'

        item, error = _review(request, StudyResource, pk, {'approve': {'pending', 'rejected'}, 'reject': {'pending', 'approved'}}, describe)
        return error or Response(_study_data(request, item))


# ── academic calendar ──────────────────────────────────────────────────────

class AcademicCalendarView(APIView):
    """Public: the dates of the university year, from two months ago on."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        import datetime
        since = timezone.localdate() - datetime.timedelta(days=60)
        dates = AcademicDate.objects.filter(is_active=True).filter(Q(end_date__gte=since) | Q(end_date__isnull=True, start_date__gte=since))
        return Response([
            {'id': d.id, 'title': d.title, 'kind': d.kind, 'kind_label': d.get_kind_display(), 'start_date': d.start_date,
             'end_date': d.end_date, 'note': d.note, 'link_url': d.link_url}
            for d in dates
        ])


# ── suggestion box ─────────────────────────────────────────────────────────

class SuggestionsView(APIView):
    """Members write without their name.  They see the messages the bureau chose to answer publicly."""
    permission_classes = [ApprovedMemberPermission]
    throttle_scope = 'community_post'

    def get_throttles(self):
        return [] if self.request.method == 'GET' else super().get_throttles()

    def get(self, request):
        items = Suggestion.objects.filter(is_public=True).exclude(answer='')
        return Response([
            {'id': s.id, 'category': s.category, 'category_label': s.get_category_display(), 'message': s.message,
             'answer': s.answer, 'created_on': s.created_on, 'status': s.status, 'status_label': s.get_status_display()}
            for s in items
        ])

    def post(self, request):
        message = _text(request.data, 'message', 2000)
        category = _text(request.data, 'category', 20)
        if len(message) < 10:
            return Response({'error': 'Écrivez au moins une phrase (10 caractères).'}, status=status.HTTP_400_BAD_REQUEST)
        insult = respect_error(message)
        if insult:
            return Response({'error': insult}, status=status.HTTP_400_BAD_REQUEST)
        if category not in dict(Suggestion.CATEGORY_CHOICES):
            category = 'other'
        # Nothing about the sender is kept: no account, no name, no hour.
        Suggestion.objects.create(category=category, message=message)
        _notify_managers('Nouveau message dans la boîte à idées', 'Un membre a écrit dans la boîte à idées (anonyme). Lisez-le depuis l’espace président, onglet « Boîte à idées ».')
        return Response({'ok': True}, status=status.HTTP_201_CREATED)


# ── birthdays ──────────────────────────────────────────────────────────────

class BirthdaysView(APIView):
    """The next 30 days of birthdays: for the bureau only (members never see the others' birthdays)."""
    permission_classes = [ApprovedMemberPermission]

    def get(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        from .daily import upcoming_birthdays
        return Response({'people': [
            {'name': p['name'], 'day': p['date'].day, 'month': p['date'].month, 'in_days': p['in_days'], 'wished': p['wished']}
            for p in upcoming_birthdays()
        ]})


# ── messages: written by the bureau, and the history of everything the site sent ──

def _message_data(item):
    from .messaging import whatsapp_link

    return {
        'id': item.id, 'kind': item.kind, 'kind_label': item.get_kind_display(), 'recipient': item.recipient_name,
        'subject': item.subject, 'body': item.body,
        'site': item.site_status, 'email': item.email_status, 'whatsapp': item.whatsapp_status,
        'whatsapp_link': whatsapp_link(item.whatsapp_number, f'*{item.subject}*\n\n{item.body}') if item.whatsapp_status != 'sent' else '',
        'sent_by': person_name(item.sent_by) if item.sent_by_id else '', 'created_at': item.created_at,
    }


class MessagesView(APIView):
    """GET: what the site sent (automatic and written).  POST: the bureau writes to members."""
    permission_classes = [ApprovedMemberPermission]

    def get(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        from .daily import approved_members
        from .messaging import contact_of, email_configured, whatsapp_mode
        from .models import SentMessage

        items = SentMessage.objects.select_related('sent_by')
        kind = request.query_params.get('kind')
        if kind in dict(SentMessage.KIND_CHOICES):
            items = items.filter(kind=kind)
        members = []
        for user in approved_members():
            name, email, phone = contact_of(user)
            members.append({'id': user.id, 'name': name, 'has_email': bool(email), 'has_whatsapp': bool(phone)})
        members.sort(key=lambda member: member['name'].lower())
        return Response({
            'channels': {'site': True, 'email': email_configured(), 'whatsapp': whatsapp_mode() is not None},
            'members': members,
            'messages': [_message_data(item) for item in items[:200]],
        })

    def post(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        from .daily import approved_members
        from .messaging import CHANNELS, deliver

        subject = str(request.data.get('subject') or '').strip()
        body = str(request.data.get('body') or '').strip()
        channels = [channel for channel in (request.data.get('channels') or []) if channel in CHANNELS]
        if len(subject) < 3 or len(subject) > 200:
            return Response({'error': 'Écrivez un objet (3 à 200 caractères).'}, status=status.HTTP_400_BAD_REQUEST)
        if len(body) < 10 or len(body) > 5000:
            return Response({'error': 'Écrivez un message (10 à 5 000 caractères).'}, status=status.HTTP_400_BAD_REQUEST)
        if not channels:
            return Response({'error': 'Choisissez au moins un moyen d’envoi.'}, status=status.HTTP_400_BAD_REQUEST)
        members = approved_members()
        recipients = request.data.get('recipients')
        if recipients != 'all':
            try:
                ids = {int(value) for value in recipients or []}
            except (TypeError, ValueError):
                return Response({'error': 'Destinataires invalides.'}, status=status.HTTP_400_BAD_REQUEST)
            members = members.filter(id__in=ids)
        members = list(members)
        if not members:
            return Response({'error': 'Choisissez au moins un membre.'}, status=status.HTTP_400_BAD_REQUEST)
        sent = [deliver(kind='manual', subject=subject, body=body, user=user, channels=channels, sent_by=request.user) for user in members]
        summary = {channel: sum(1 for item in sent if getattr(item, f'{channel}_status') == 'sent') for channel in CHANNELS}
        return Response({'count': len(sent), 'sent': summary}, status=status.HTTP_201_CREATED)


# ── daily jobs, run by hand from the presidency ────────────────────────────

class DailyTasksView(APIView):
    """What the daily alarm clock will send, when it last ran, and a button to send now."""
    permission_classes = [ApprovedMemberPermission]

    def get(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        from django.conf import settings as django_settings

        from .daily import JOB_LABELS, preview_daily_jobs
        from .models import DailyJobRun
        last = DailyJobRun.objects.exclude(finished_at=None).first()
        return Response({
            'autorun': django_settings.DAILY_JOBS_AUTORUN,
            'hour_utc': django_settings.DAILY_JOBS_HOUR,
            'labels': JOB_LABELS,
            'pending': preview_daily_jobs(),
            'last_run': {'day': last.day, 'finished_at': last.finished_at, 'results': last.results} if last else None,
        })

    def post(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        from .daily import run_daily_jobs
        return Response({'sent': run_daily_jobs(force=True)})
