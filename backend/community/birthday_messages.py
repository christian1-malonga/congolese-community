"""Birthday wishes in a noble, old-fashioned voice: formal, warm, always « vous ».

Four parts are drawn for each person and each year (8 × 8 × 7 × 6 = 2 688 letters), so two members
rarely receive the same words, and the same member hears something new every year.
{p} is the first name; {e} is « e » for a woman, empty for a man.  The words are written for NEUCA."""

import random

OPENINGS = [
    '{p}, en ce jour qui vous vit naître, la Communauté congolaise de la Near East University se lève pour vous saluer.',
    'Que la lumière de ce jour vous trouve en paix, {p}, car il marque l’heure de votre naissance, et nous ne l’avons point oubliée.',
    '{p}, les saisons ont tourné une fois encore, et voici revenu le jour où vous êtes venu{e} au monde.',
    'À vous, {p}, qui marchez parmi nous loin de la terre de vos pères, nous adressons ce message en ce jour de fête.',
    'Écoutez, {p} : il est juste qu’en ce jour l’on se souvienne de vous, et que l’on vous honore comme il convient.',
    '{p}, il est des jours qui méritent d’être chantés, et celui de votre naissance est assurément de ceux-là.',
    'En ce matin de votre anniversaire, {p}, recevez le salut fraternel de toute la maison NEUCA.',
    '{p}, que ce jour vous soit doux entre tous : il est le vôtre, et notre communauté tout entière s’en réjouit avec vous.',
]

PRAISES = [
    'Votre présence parmi nous est un bien précieux, semblable à une lampe que l’on garde allumée au cœur de la nuit.',
    'Loin du grand fleuve Congo, vous portez avec dignité le nom et l’honneur de notre peuple, et nous en sommes fiers.',
    'Le chemin des études, loin des siens, est long et parfois rude ; vous le parcourez avec courage, et ce courage ne passe pas inaperçu.',
    'Chaque année qui s’ajoute à votre vie ajoute aussi à la sagesse que vous portez, et à la force de notre communauté.',
    'Vous êtes de ceux dont la fidélité ne se dément pas, et votre place à notre table demeure toujours préparée.',
    'Ce que vous semez aujourd’hui par votre travail et votre patience, vous le récolterez en des jours plus lumineux encore.',
    'Sachez que vous n’êtes jamais seul{e} sur cette île : une famille veille sur vous, et se réjouit de chacun de vos pas.',
    'Le temps passe comme le vent sur les collines, mais l’amitié qui nous lie demeure, plus solide que la pierre.',
]

WISHES = [
    'Puisse cette année nouvelle vous apporter la santé du corps, la paix de l’esprit et la réussite dans toutes vos entreprises.',
    'Que vos études portent leurs fruits, que vos projets trouvent leur accomplissement, et que la joie ne quitte jamais votre demeure.',
    'Nous formons le vœu que vos pas soient guidés, que vos efforts soient récompensés, et que vos proches, près ou lointains, soient bénis.',
    'Que l’année qui s’ouvre devant vous soit vaste et belle, riche de rencontres heureuses et de victoires méritées.',
    'Puissiez-vous trouver, en cette année nouvelle, la force dans l’épreuve, la lumière dans le doute et la paix au soir de chaque jour.',
    'Que l’espérance vous accompagne comme une étoile fidèle, et que chaque saison vous rapproche de vos plus nobles rêves.',
    'Recevez nos vœux de santé, de prospérité et de longue vie, et que la terre de nos ancêtres se réjouisse de ce que vous devenez.',
]

CLOSINGS = [
    'Joyeux anniversaire.\n\nAvec notre fraternelle affection,\nLe Bureau de la Communauté Congolaise NEUCA',
    'En ce jour, la communauté tout entière vous souhaite un très joyeux anniversaire.\n\nAvec respect et amitié,\nLe Comité de la NEUCA',
    'Joyeux anniversaire, et que cette journée vous soit douce.\n\nFraternellement,\nLe Bureau de la NEUCA',
    'Que la fête soit belle, et que vos jours soient longs et heureux.\n\nAvec toute notre estime,\nLe Comité de la Communauté Congolaise NEUCA',
    'Bon et joyeux anniversaire.\n\nAu nom de tous les vôtres,\nLe Bureau de la NEUCA',
    'Joyeux anniversaire : que ce jour soit le premier d’une année bénie.\n\nAvec nos sentiments les plus chaleureux,\nLe Comité de la NEUCA',
]


def birthday_message(first_name, is_woman, seed):
    """(subject, body) for one person.  The same seed always gives the same letter."""
    pick = random.Random(seed)
    values = {'p': first_name or 'Cher membre', 'e': 'e' if is_woman else ''}
    opening, praise, wish, closing = (pick.choice(OPENINGS), pick.choice(PRAISES), pick.choice(WISHES), pick.choice(CLOSINGS))
    body = f'{opening}\n\n{praise} {wish}\n\n{closing}'.format(**values)
    return f'Joyeux anniversaire, {values["p"]}', body
