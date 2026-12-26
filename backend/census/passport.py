"""The copy of the passport: which files are accepted, and how it is sent back to the people allowed to see it."""

import os
import zipfile

from django.http import FileResponse
from PIL import Image

PASSPORT_MAX_BYTES = 10 * 1024 * 1024
PASSPORT_TYPES = {
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}
PICTURES = {'JPEG': '.jpg', 'MPO': '.jpg', 'PNG': '.png'}
MACROS_MESSAGE = 'Ce document Word contient des macros. Enregistrez-le en PDF puis envoyez-le.'


def _kind(upload):
    """The extension that matches the content, whatever the file is called; None when it is not accepted."""
    head = upload.read(8)
    upload.seek(0)
    if head.startswith(b'%PDF-'):
        return '.pdf'
    if head == b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1':  # Word 97-2003, but also Excel and installers
        content = upload.read()
        if 'WordDocument'.encode('utf-16-le') not in content:
            return None
        if '_VBA_PROJECT'.encode('utf-16-le') in content:
            raise ValueError(MACROS_MESSAGE)
        return '.doc'
    if head.startswith(b'PK\x03\x04'):
        try:
            with zipfile.ZipFile(upload) as archive:
                names = archive.namelist()
        except zipfile.BadZipFile:
            return None
        if any(name.lower().endswith('vbaproject.bin') for name in names):
            raise ValueError(MACROS_MESSAGE)
        return '.docx' if 'word/document.xml' in names else None
    try:
        with Image.open(upload) as picture:
            kind = PICTURES.get(picture.format)
            picture.verify()
    except Exception:  # Pillow raises many different errors on a damaged or hostile picture.
        return None
    return kind


def check_passport(upload):
    """Return (extension, error). The content decides, not the name of the file."""
    if upload.size > PASSPORT_MAX_BYTES:
        return None, 'Le fichier du passeport est trop lourd (10 Mo au maximum).'
    try:
        extension = _kind(upload)
    except ValueError as problem:
        return None, str(problem)
    finally:
        upload.seek(0)
    if not extension:
        return None, 'Envoyez votre passeport en JPEG, PNG, PDF ou Word.'
    return extension, None


def passport_response(record):
    """The file, or None when it is missing. The caller has already checked who is asking."""
    try:
        file = record.passport_file.open('rb')
    except (FileNotFoundError, ValueError):
        return None
    extension = os.path.splitext(record.passport_file.name)[1].lower()
    response = FileResponse(file, content_type=PASSPORT_TYPES.get(extension, 'application/octet-stream'))
    disposition = 'attachment' if extension in {'.doc', '.docx'} else 'inline'
    response['Content-Disposition'] = f'{disposition}; filename="passeport-{record.pk}{extension}"'
    response['X-Content-Type-Options'] = 'nosniff'
    if extension != '.pdf':
        response['Content-Security-Policy'] = "default-src 'none'; img-src 'self'"
    response['Cache-Control'] = 'private, no-store'
    return response
