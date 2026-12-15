"""Reads the text of a file joined to a conversation. Nothing is stored on the server."""
import os
import zipfile
from io import BytesIO
from xml.etree import ElementTree

from pypdf import PdfReader

MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_UNPACKED_BYTES = 20 * 1024 * 1024
MAX_PDF_PAGES = 40
MAX_DOCUMENT_LENGTH = 12000
# The site's own documents (statutes, rules…) are read whole: they are short and trusted.
MAX_SITE_DOCUMENT_LENGTH = 80000
TEXT_EXTENSIONS = {'.txt', '.md', '.csv'}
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


def read_document(upload, limit=MAX_DOCUMENT_LENGTH):
    """Returns the text of the file, and whether its end was left out."""
    extension = os.path.splitext(upload.name)[1].lower()
    readers = {'.pdf': _read_pdf, '.docx': _read_docx, **dict.fromkeys(TEXT_EXTENSIONS, _read_text)}
    if extension not in readers:
        raise UnreadableDocument('Choisissez un fichier PDF, Word (.docx) ou texte.')
    if upload.size > MAX_FILE_BYTES:
        raise UnreadableDocument('Ce fichier dépasse 5 Mo.')
    try:
        data = upload.read()
        text, cut = readers[extension](data, limit) if extension == '.pdf' else readers[extension](data)
    except UnreadableDocument:
        raise
    except Exception as error:  # Damaged files fail in many ways, all meaning the same to the visitor.
        raise UnreadableDocument('Ce fichier est abîmé ou ne peut pas être lu.') from error
    text = text.replace('\x00', '').strip()
    if not text:
        raise UnreadableDocument('Aucun texte trouvé. Les documents scannés ou en photo ne peuvent pas être lus.')
    return text[:limit], cut or len(text) > limit
