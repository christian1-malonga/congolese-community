import datetime
import tempfile

from django.test import RequestFactory, TestCase

from core.media import serve_media

from .models import GalleryHighlight, GalleryImage


class AlbumOrderTests(TestCase):
    def test_albums_go_from_the_latest_activity_to_the_oldest(self):
        # bulk_create: no thumbnail is made, so no real picture is needed.
        GalleryHighlight.objects.bulk_create(GalleryHighlight(title=title, description='', cover_image='x.jpg', event_date=day) for title, day in (('Ancien', datetime.date(2023, 12, 5)), ('Récent', datetime.date(2026, 8, 7)), ('Sans date', None), ('Milieu', datetime.date(2025, 5, 16))))
        answer = self.client.get('/api/gallery/highlights/').json()
        albums = answer if isinstance(answer, list) else answer['results']
        self.assertEqual([album['title'] for album in albums], ['Récent', 'Milieu', 'Ancien', 'Sans date'])

    def test_hidden_album_is_not_on_the_site(self):
        album, = GalleryHighlight.objects.bulk_create([GalleryHighlight(title='Album', cover_image='x.jpg', is_active=False)])
        answer = self.client.get('/api/gallery/highlights/').json()
        self.assertEqual(answer if isinstance(answer, list) else answer['results'], [])
        self.assertEqual(self.client.get(f'/api/gallery/highlights/{album.pk}/').status_code, 404)

    def test_video_gives_its_type_and_poster(self):
        album, = GalleryHighlight.objects.bulk_create([GalleryHighlight(title='Album', description='', cover_image='x.jpg')])
        GalleryImage.objects.create(highlight=album, image='gallery/images/a.mp4', poster='gallery/posters/a.jpg')
        GalleryImage.objects.create(highlight=album, image='gallery/images/b.jpg')
        video, photo = self.client.get(f'/api/gallery/highlights/{album.pk}/').json()['images']
        self.assertEqual((video['media_type'], video['poster_url']), ('video', '/media/gallery/posters/a.jpg'))
        self.assertEqual((photo['media_type'], photo['poster_url']), ('image', None))


class MediaRangeTests(TestCase):
    def ask(self, header=None):
        with tempfile.TemporaryDirectory() as folder:
            with open(f'{folder}/clip.mp4', 'wb') as file:
                file.write(b'0123456789')
            headers = {'Range': header} if header else {}
            response = serve_media(RequestFactory().get('/media/clip.mp4', headers=headers), 'clip.mp4', document_root=folder)
            body = b''.join(response.streaming_content) if response.streaming else response.content
            response.close()
            return response, body

    def test_whole_file(self):
        response, body = self.ask()
        self.assertEqual((response.status_code, body, response['Accept-Ranges']), (200, b'0123456789', 'bytes'))

    def test_parts(self):
        for header, body, where in (('bytes=2-5', b'2345', '2-5/10'), ('bytes=7-', b'789', '7-9/10'), ('bytes=-3', b'789', '7-9/10'), ('bytes=8-50', b'89', '8-9/10')):
            with self.subTest(header):
                response, got = self.ask(header)
                self.assertEqual((response.status_code, got, response['Content-Range']), (206, body, f'bytes {where}'))
                self.assertEqual(response['Content-Length'], str(len(body)))

    def test_part_outside_the_file(self):
        response, _ = self.ask('bytes=10-')
        self.assertEqual((response.status_code, response['Content-Range']), (416, 'bytes */10'))
