"""Respect on the site: a message that insults someone is refused before it is saved.

Complaints are welcome, insults are not.  The list covers common insults in French, Lingala and English.
It catches the usual tricks: capitals, accents, repeated letters (« connnard »), dots or stars inside
the word (« c.o.n.n.a.r.d », « m*rde ») and numbers used as letters (« c0nnard »)."""

import re
import unicodedata

# Whole words (or the start of a word when it ends with *).
INSULTS = [
    # French
    'con', 'conne', 'connes', 'connard*', 'connasse*', 'conasse*', 'salaud*', 'salop*', 'pute', 'putes', 'putain*',
    'merde*', 'merdique*', 'encul*', 'enkul*', 'batard*', 'fdp', 'ntm', 'nique*', 'niquer', 'pd', 'pede', 'pedes',
    'abruti*', 'imbecile*', 'cretin*', 'debile*', 'raclure*', 'bouffon*', 'chienne*', 'ta gueule', 'ferme ta gueule',
    'sale noir*', 'sale race', 'mongol', 'mongols', 'mongole', 'mongoles', 'attarde', 'attardee', 'attardes', 'attardees',
    'tocard*', 'trou du cul', 'cul', 'couille*', 'branleur*', 'petasse*', 'garce*', 'grosse vache', 'sous merde',
    # Lingala
    'zoba', 'bazoba', 'liboma', 'baliboma', 'ndoki', 'bandoki', 'mwana ya mbwa', 'mbwa yo', 'soni na yo', 'nyoko',
    'kanga monoko', 'ndumba*',
    # English
    'fuck*', 'shit*', 'bitch*', 'bastard*', 'asshole*', 'dickhead*', 'moron*', 'slut*', 'whore*', 'motherfucker*',
    'stfu', 'cunt*', 'dumbass*',
    # with a letter hidden by a star: m*rde, f*ck
    'mrde*', 'fck*', 'cnnard*', 'salpe*',
]

_LEET = str.maketrans({'0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '€': 'e'})


def _plain(text):
    """lower case, no accents, numbers as letters, no dots or stars inside words, repeated letters once."""
    text = unicodedata.normalize('NFKD', text.lower())
    text = ''.join(char for char in text if not unicodedata.combining(char)).translate(_LEET)
    text = re.sub(r'(?<=\w)[.*_\-](?=\w)', '', text)  # c.o.n.n.a.r.d, m*rde
    text = re.sub(r'(\w)\1{2,}', r'\1\1', text)  # connnnard -> connard
    return re.sub(r'\s+', ' ', text)


def _pattern(word):
    word = _plain(word)
    stem = word.endswith('*')
    word = word.rstrip('*')
    body = r'\s+'.join(re.escape(part) for part in word.split(' '))
    # The same letter written several times still matches: « coon », « merdde ».
    body = re.sub(r'([a-z])', r'\1+', body)
    return rf'\b{body}' + (r'\w*' if stem else r'\b')


_INSULT_RE = re.compile('|'.join(_pattern(word) for word in INSULTS))

def find_insult(*texts):
    """The first insulting word found in the texts, or ''."""
    for text in texts:
        if not text:
            continue
        match = _INSULT_RE.search(_plain(str(text)))
        if match:
            return match.group(0)
    return ''


RESPECT_ERROR = (
    'Votre message contient un mot injurieux (« {word} »). Les plaintes et les critiques sont les bienvenues, '
    'mais toujours avec respect : décrivez le problème calmement, sans insulte, et le bureau pourra y répondre.'
)


def respect_error(*texts):
    """The message to show when a text insults someone, or ''."""
    word = find_insult(*texts)
    return RESPECT_ERROR.format(word=word) if word else ''
