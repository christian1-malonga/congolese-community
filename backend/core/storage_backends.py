"""Durable Django storage using the platform's signed object upload/download API."""

import json
import mimetypes
import os
import re
import uuid
from urllib.parse import quote
from urllib.request import Request, urlopen

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured, SuspiciousFileOperation
from django.core.files.base import ContentFile
from django.core.files.storage import Storage


class ManusObjectStorage(Storage):
    max_upload_bytes = 20 * 1024 * 1024

    def _credentials(self):
        api_url = os.environ.get('MANUS_API_URL', '').rstrip('/')
        api_key = os.environ.get('MANUS_API_KEY', '')
        if not api_url or not api_key:
            raise ImproperlyConfigured('Durable upload storage requires the platform runtime API credentials.')
        return api_url, api_key

    def _presigned_url(self, operation, key):
        api_url, api_key = self._credentials()
        endpoint = f'{api_url}/v1/storage/presign/{operation}?path={quote(key, safe="")}'
        request = Request(endpoint, headers={'Authorization': f'Bearer {api_key}'}, method='GET')
        with urlopen(request, timeout=20) as response:
            payload = json.loads(response.read().decode('utf-8'))
        if not isinstance(payload, dict) or not payload.get('url'):
            raise OSError('The platform storage service did not return a signed URL.')
        return payload['url']

    @staticmethod
    def _safe_name(name):
        basename = str(name).replace('\\', '/').rsplit('/', 1)[-1]
        ascii_name = basename.encode('ascii', 'ignore').decode('ascii')
        safe_name = re.sub(r'[^A-Za-z0-9._-]+', '-', ascii_name).strip('.-')
        return safe_name[:120] or 'upload'

    def _save(self, name, content):
        declared_size = getattr(content, 'size', None)
        if declared_size is not None and declared_size > self.max_upload_bytes:
            raise SuspiciousFileOperation('Uploaded file exceeds the 20 MiB project storage limit.')

        chunks = []
        size = 0
        for chunk in content.chunks():
            size += len(chunk)
            if size > self.max_upload_bytes:
                raise SuspiciousFileOperation('Uploaded file exceeds the 20 MiB project storage limit.')
            chunks.append(chunk)
        payload = b''.join(chunks)

        safe_name = self._safe_name(name)
        key = f'congose/media/{uuid.uuid4().hex}/{safe_name}'
        content_type = getattr(content, 'content_type', None) or mimetypes.guess_type(safe_name)[0] or 'application/octet-stream'
        signed_url = self._presigned_url('put', key)
        upload = Request(signed_url, data=payload, headers={'Content-Type': content_type}, method='PUT')
        with urlopen(upload, timeout=45) as response:
            if response.status < 200 or response.status >= 300:
                raise OSError('The platform storage upload failed.')
        return key

    def _open(self, name, mode='rb'):
        if mode not in {'rb', 'r'}:
            raise ValueError('Project object storage only supports read access.')
        signed_url = self._presigned_url('get', name)
        with urlopen(Request(signed_url, method='GET'), timeout=30) as response:
            payload = response.read(self.max_upload_bytes + 1)
        if len(payload) > self.max_upload_bytes:
            raise SuspiciousFileOperation('Stored file exceeds the 20 MiB application read limit.')
        return ContentFile(payload, name=self._safe_name(name))

    def _delete(self, name):
        # The platform runtime storage API has no delete operation. DB rows can be archived,
        # but deleting a model cannot physically remove the referenced object.
        return None

    def exists(self, name):
        # Every key includes a UUID; a HEAD/list API is intentionally unavailable here.
        return False

    def url(self, name):
        return '/manus-storage/' + quote(str(name).lstrip('/'), safe='/')

    def get_available_name(self, name, max_length=None):
        return f'congose/media/{uuid.uuid4().hex}/{self._safe_name(name)}'
