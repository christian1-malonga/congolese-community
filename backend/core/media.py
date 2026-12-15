import re

from django.http import FileResponse, HttpResponse
from django.views.static import serve


class _Part:
    """Read only `length` bytes of an open file."""

    def __init__(self, file, length):
        self.file, self.left = file, length

    def read(self, size=-1):
        size = self.left if size < 0 else min(size, self.left)
        data = self.file.read(size)
        self.left -= len(data)
        return data

    def close(self):
        self.file.close()


def serve_media(request, path, document_root=None):
    """Serve an uploaded file, with the byte ranges browsers need to move inside a video."""
    response = serve(request, path, document_root=document_root)
    if response.status_code != 200 or not isinstance(response, FileResponse):
        return response
    response['Accept-Ranges'] = 'bytes'
    asked = re.fullmatch(r'bytes=(\d*)-(\d*)', request.headers.get('Range', '').strip())
    if not asked or not any(asked.groups()):
        return response

    size = int(response['Content-Length'])
    first, last = asked.groups()
    if first:
        start, end = int(first), min(int(last), size - 1) if last else size - 1
    else:
        start, end = max(size - int(last), 0), size - 1
    if start > end or start >= size:
        response.close()
        return HttpResponse(status=416, headers={'Content-Range': f'bytes */{size}'})

    file = response.file_to_stream
    file.seek(start)
    part = FileResponse(_Part(file, end - start + 1), status=206, content_type=response['Content-Type'])
    part['Accept-Ranges'] = 'bytes'
    part['Content-Range'] = f'bytes {start}-{end}/{size}'
    part['Content-Length'] = str(end - start + 1)
    part['Last-Modified'] = response['Last-Modified']
    return part
