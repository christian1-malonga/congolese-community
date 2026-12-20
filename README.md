# NEUCA — Communauté congolaise de Near East University

Site de la communauté congolaise de Near East University (Chypre du Nord) : pages publiques,
espace membre, espace président et assistant Nika.

## Dossiers

- `frontend/` : le site (React, Vite, TypeScript, Tailwind)
- `backend/` : le serveur et la base de données (Django, Django REST Framework)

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

Les mots de passe et clés se mettent dans `backend/.env`, qui n'est jamais envoyé sur GitHub.
