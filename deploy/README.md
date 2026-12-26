# Mettre le site en ligne

Ce dossier installe tout le site sur un seul serveur Linux, chez n'importe quel hébergeur.

```mermaid
flowchart TD
    V[Visiteur] -->|HTTPS| C[site : Caddy]
    C -->|pages React| R[fichiers du site]
    C -->|photos et vidéos| M[(media)]
    C -->|/api et /admin| D[web : Django]
    D --> P[(db : PostgreSQL)]
    D --> F[(private_media : reçus et cours)]
    S[sauvegarde : une fois par jour] --> P
```

| Fichier | Rôle |
|---|---|
| `compose.yaml` | La liste des programmes du site et leurs liens |
| `Caddyfile` | L'entrée du site : HTTPS, pages, photos |
| `exemple.env` | Le modèle des réglages |
| `installer.sh` | Installe le site, ou le met à jour |
| `restaurer.sh` | Remet une sauvegarde en place |

## Ce qu'il faut

- Un serveur Ubuntu avec 2 Go de mémoire ou plus, et [Docker](https://docs.docker.com/engine/install/ubuntu/)
- Un nom de domaine, avec un enregistrement DNS `A` qui donne l'adresse IP du serveur
- Les ports 80 et 443 ouverts, et le port 22 pour l'administration. Aucun autre.

## Première installation

Sur le serveur :

```
git clone https://github.com/christian1-malonga/congolese-community.git
cd congolese-community/deploy
./installer.sh neuca.org
```

Le script crée `deploy/.env` avec des mots de passe tirés au hasard. Complétez les clés
(Nika, Google, e-mails) dans ce fichier, puis lancez l'installation :

```
nano .env
./installer.sh
```

Caddy demande le certificat HTTPS tout seul et le renouvelle.

## Apporter les données de l'ordinateur

1. Sur l'ordinateur, dans `backend`, enregistrer la base et les fichiers :

   ```
   ../.venv/Scripts/python manage.py backup_database --with-files
   ```

2. Copier les deux fichiers de `backend/sauvegardes/` vers `deploy/sauvegardes/` sur le serveur :

   ```
   scp sauvegardes/neuca-DATE.dump sauvegardes/neuca-DATE.tar utilisateur@ADRESSE:congolese-community/deploy/sauvegardes/
   ```

3. Sur le serveur, dans `deploy` :

   ```
   ./restaurer.sh sauvegardes/neuca-DATE.dump sauvegardes/neuca-DATE.tar
   ```

## Connexion avec Google

Dans la [console Google Cloud](https://console.cloud.google.com/apis/credentials), ouvrir le client OAuth
du site et ajouter `https://neuca.org` aux origines JavaScript autorisées.

## Mettre le site à jour

```
git pull
./installer.sh
```

Les données ne sont pas touchées. Les nouvelles tables sont créées au démarrage.

## Sauvegardes

La base est enregistrée une fois par jour dans `deploy/sauvegardes/`, pendant 14 jours.

Ces copies restent sur le même serveur : activez aussi les sauvegardes de l'hébergeur, et gardez une copie
complète sur un ordinateur de temps en temps :

```
docker compose exec sauvegarde python manage.py backup_database --with-files
```

## Quand quelque chose ne va pas

```
docker compose ps              # quel programme est arrêté ?
docker compose logs web        # messages de Django
docker compose logs site       # messages de Caddy et du certificat HTTPS
```

Ne lancez jamais `docker compose down --volumes` : cette commande efface la base et les photos.
