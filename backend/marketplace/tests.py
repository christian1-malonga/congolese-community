from django.test import TestCase
from rest_framework.test import APIClient

from .models import Brand


class BrandCategoryTests(TestCase):
    def test_brand_lists_its_category(self):
        # bulk_create skips save(), which would open the picture files.
        Brand.objects.bulk_create([Brand(name='Saveurs', category='food', image='brands/a.jpg'), Brand(name='Autre', image='brands/b.jpg')])
        body = APIClient().get('/api/marketplace/brands/').json()
        brands = body if isinstance(body, list) else body['results']
        self.assertEqual({brand['name']: brand['category'] for brand in brands}, {'Autre': 'other', 'Saveurs': 'food'})

    def test_visitors_cannot_create_a_brand(self):
        res = APIClient().post('/api/marketplace/brands/', {'name': 'X', 'category': 'food'})
        self.assertIn(res.status_code, (401, 403))
