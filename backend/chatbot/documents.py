"""Reads the text of a file or a photo joined to a conversation. Nothing is stored on the server."""
import base64
import os
import zipfile
from io import BytesIO
from xml.etree import ElementTree

from PIL import Image, ImageOps
from pypdf import PdfReader

from . import llm

MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_UNPACKED_BYTES = 20 * 1024 * 1024
MAX_PDF_PAGES = 40
MAX_DOCUMENT_LENGTH = 12000
# The site's own documents (statutes, rules…) are read whole: they are short and trusted.
MAX_SITE_DOCUMENT_LENGTH = 80000
TEXT_EXTENSIONS = {'.txt', '.md', '.csv'}
PHOTO_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
PHOTO_SIDE = 1600  # Pixels: enough to read a page, and quick to send.
PRIVATE_PHOTO = 'PRIVATE'
READ_PHOTO = (
    'Copy all the text of this photo exactly, in its own language, line by line. Then add one or two sentences in French that say what the photo shows. '
    f'If it shows a passport, an identity card, a residence permit or a bank card, copy nothing and answer only {PRIVATE_PHOTO}.'
)
WORD = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


class UnreadableDocument(Exception):
    """The message is written for the visitor."""


def _read_pdf(data, limit=MAX_DOCUMENT_LENGTH):
    reader = PdfReader(BytesIO(data))
    if reader.is_encrypted and not reader.decrypt(''):
        raise UnreadableDocument('Ce PDF est protégé par un mot de passe.')
    parts, length = [], 0
    for page in reader.pages[:MAX_PDF_PAGES]:
        parts.append(page.extract_text() or '')
        length += len(parts[-1])
        if length > limit:
            break
    return '\n\n'.join(parts), len(reader.pages) > len(parts)


def _read_docx(data):
    with zipfile.ZipFile(BytesIO(data)) as archive:
        if archive.getinfo('word/document.xml').file_size > MAX_UNPACKED_BYTES:
            raise UnreadableDocument('Ce document est trop long.')
        content = archive.read('word/document.xml')
    if b'<!DOCTYPE' in content:
        raise UnreadableDocument('Ce document ne peut pas être lu.')
    lines = []
    for paragraph in ElementTree.fromstring(content).iter(f'{WORD}p'):
        pieces = []
        for node in paragraph.iter():
            if node.tag == f'{WORD}t':
                pieces.append(node.text or '')
            elif node.tag in (f'{WORD}tab', f'{WORD}br'):
                pieces.append(' ')
        lines.append(''.join(pieces))
    return '\n'.join(lines), False


def _read_text(data):
    try:
        return data.decode('utf-8-sig'), False
    except UnicodeDecodeError:
        return data.decode('cp1252', errors='replace'), False


def _read_photo(data):
    """What is written on a photo, and what it shows: a lesson on a board, a notice, a timetable."""
    with Image.open(BytesIO(data)) as original:
        photo = ImageOps.exif_transpose(original).convert('RGB')  # The place and date hidden in a photo are left out.
    photo.thumbnail((PHOTO_SIDE, PHOTO_SIDE))
    jpeg = BytesIO()
    photo.save(jpeg, 'JPEG', quality=85)
    address = f'data:image/jpeg;base64,{base64.b64encode(jpeg.getvalue()).decode()}'
    try:
        text = llm.complete(
            [{'role': 'user', 'content': [{'type': 'text', 'text': READ_PHOTO}, {'type': 'image_url', 'image_url': {'url': address}}]}],
            models=llm.PHOTO_MODELS, max_tokens=2500, temperature=0, timeout=25,
        )
    except llm.Busy:
        raise
    except Exception as error:
        raise UnreadableDocument('La photo n’a pas pu être lue. Réessayez dans un instant.') from error
    if text.strip(' .*') == PRIVATE_PHOTO:
        raise UnreadableDocument('Cette photo montre une pièce d’identité ou une carte. Ne la joignez pas ici : écrivez plutôt au bureau.')
    return text, False


def read_document(upload, limit=MAX_DOCUMENT_LENGTH, photos=False):
    """Returns the text of the file, and whether its end was left out. Photos are read only when a person joins one."""
    extension = os.path.splitext(upload.name)[1].lower()
    readers = {'.pdf': _read_pdf, '.docx': _read_docx, **dict.fromkeys(TEXT_EXTENSIONS, _read_text)}
    if photos:
        readers.update(dict.fromkeys(PHOTO_EXTENSIONS, _read_photo))
    if extension not in readers:
        raise UnreadableDocument('Choisissez une photo, un PDF, un fichier Word (.docx) ou texte.')
    if upload.size > MAX_FILE_BYTES:
        raise UnreadableDocument('Ce fichier dépasse 5 Mo.')
    try:
        data = upload.read()
        text, cut = readers[extension](data, limit) if extension == '.pdf' else readers[extension](data)
    except (UnreadableDocument, llm.Busy):
        raise
    except Exception as error:  # Damaged files fail in many ways, all meaning the same to the visitor.
        raise UnreadableDocument('Ce fichier est abîmé ou ne peut pas être lu.') from error
    text = text.replace('\x00', '').strip()
    if not text:
        raise UnreadableDocument('Aucun texte trouvé dans ce fichier. S’il est scanné, joignez plutôt une photo de la page.')
    return text[:limit], cut or len(text) > limit
