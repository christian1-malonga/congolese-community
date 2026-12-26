# NEUCA — Communauté congolaise de Near East University

Site de la communauté congolaise de Near East University (Chypre du Nord) : pages publiques,
espace membre, espace président et assistant Nika.

## Dossiers

- `frontend/` : le site (React, Vite, TypeScript, Tailwind)
- `backend/` : le serveur et la base de données (Django, Django REST Framework)
- `deploy/` : la mise en ligne sur un serveur ([guide](deploy/README.md))

## Lancer le site sur l'ordinateur

```
cd backend
python -m venv ../.venv
../.venv/Scripts/pip install -r requirements.txt
../.venv/Scripts/python manage.py migrate
../.venv/Scripts/python manage.py runserver
```

Dans une autre fenêtre :

```
cd frontend
npm install
npm run dev
```

Le site s'ouvre sur http://localhost:5173.

## Base de données

Le site utilise PostgreSQL quand `DATABASE_URL` est présent dans `backend/.env` :

```
DATABASE_URL=postgresql://utilisateur:mot-de-passe@127.0.0.1:5432/neuca
```

Sans cette ligne, il utilise SQLite (`backend/db.sqlite3`), sans rien à installer.

Sauvegarder la base PostgreSQL dans `backend/sauvegardes/` :

```
cd backend
../.venv/Scripts/python manage.py backup_database
```

Avec `--with-files`, la commande enregistre aussi les photos, les vidéos, les reçus et les passeports.

## Mots de passe

Les mots de passe et clés se mettent dans `backend/.env`, qui n'est jamais envoyé sur GitHub.
