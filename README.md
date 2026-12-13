![Dental Booking — Laravel 13 · Sanctum · React · Vite](readme-cover.svg)

# Dental Booking

Un patient choisit un soin, consulte les créneaux disponibles et réserve en ligne. Au cabinet, le secrétariat et le dentiste suivent le calendrier et la salle d’attente.

![Page de réservation du cabinet dentaire](readme-preview.jpeg)

## Du choix du soin à la consultation

| Parcours | Route | Accès |
| --- | --- | --- |
| Choisir un soin | `GET /api/services` | Public |
| Consulter les disponibilités | `GET /api/available-slots` | Public |
| Réserver puis retrouver un rendez-vous | `POST /api/appointments` et `POST /api/appointments/lookup` | Public, débit limité |
| Suivre la journée | `GET /api/admin/calendar` et `GET /api/admin/waiting-room` | Personnel authentifié |

Une demande de report ou d’annulation passe par un traitement distinct. Voir les [routes Laravel](backend/routes/api.php) et le [client Axios](frontend/src/services/api.js).

## Démarrage local

Prévoir PHP 8.3 ou supérieur, Composer, MySQL et une version récente de Node.js avec npm. Utiliser deux terminaux à la racine du dépôt.

**1 · API Laravel**

```sh
cd backend
composer install
php -r "if (!file_exists('.env')) copy('.env.example', '.env');"
php artisan key:generate
```

Créer une base locale vide dédiée au projet. Dans `backend/.env`, renseigner `DB_CONNECTION=mysql`, `DB_DATABASE`, `DB_USERNAME` et `DB_PASSWORD` puis lancer

```sh
php artisan migrate
php artisan db:seed --class=DentalCareSeeder
php artisan serve --host=127.0.0.1 --port=8000
```

**2 · Interface React**

```sh
cd frontend
npm ci
npm run dev
```

Ouvrir [l’application](http://127.0.0.1:5173/). Le proxy Vite relaie `/api` et `/sanctum` vers Laravel. Conserver `VITE_API_URL=/api`.

## Vérifier le parcours

Consulter [la liste des soins](http://127.0.0.1:8000/api/services) avant de tester la réservation. Si les soins apparaissent sans créneaux, vérifier les horaires d’ouverture et les exceptions configurées pour la date choisie.

Utiliser uniquement des patients fictifs pour les essais. Ne pas versionner les fichiers `.env`.

---

[Consulter le document de départ · CONCEPTION.md](CONCEPTION.md)
