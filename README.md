![Dental Booking — Laravel 13 · Sanctum · React · Vite](readme-cover.svg)

# Dental Booking

Application de gestion des rendez-vous d’un cabinet dentaire à Casablanca. Les patients peuvent consulter les soins, réserver un créneau et retrouver leurs rendez-vous. L’équipe du cabinet gère le planning, les demandes de modification et les consultations.

![React](https://img.shields.io/badge/React-19-149ECA) ![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20) ![PHP](https://img.shields.io/badge/PHP-8.5-777BB4) ![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1)

## Fonctionnalités

| Espace | Fonctionnalités disponibles |
| --- | --- |
| Public | Catalogue, disponibilités, réservation, suivi par référence et téléphone, demandes de report et d’annulation |
| Patient | Inscription, connexion, réinitialisation du mot de passe, rendez-vous du compte et demandes de modification |
| Dentiste | Tableau de bord, planning et dossiers limités aux rendez-vous attribués, consultations, paramètres des soins et des horaires |
| Secrétariat | Gestion des patients, réservations manuelles, accueil et traitement des demandes |
| Administration | Indicateurs du cabinet, gestion des soins, des horaires, des rendez-vous et de l’accès aux comptes |

La réservation permet de choisir un dentiste. Les heures et fermetures restent communes au cabinet, avec un seul créneau réservable à la fois. Les horaires propres à chaque praticien font partie des étapes restantes de la [refonte](docs/rebuild-plan.md).

## Architecture

```mermaid
flowchart LR
  Browser["Navigateur"] --> Web["React · Vite · Bootstrap"]
  Web --> Proxy["Proxy Vite ou Netlify"]
  Proxy --> API["Laravel · Sanctum"]
  API --> Database[("MySQL")]
```

```mermaid
erDiagram
  USERS o|--o| PATIENTS : compte
  PATIENTS ||--o{ APPOINTMENTS : reserve
  SERVICES ||--o{ APPOINTMENTS : concerne
  USERS o|--o{ APPOINTMENTS : cree
  USERS o|--o{ APPOINTMENTS : prend_en_charge
  APPOINTMENTS ||--o{ APPOINTMENT_STATUS_HISTORY : historise
  APPOINTMENTS ||--o{ APPOINTMENT_REQUESTS : recoit
  WORKING_HOURS ||--o{ BREAKS : comporte
```

| Répertoire | Contenu |
| --- | --- |
| [frontend](frontend/) | Pages React, composants, navigation et clients Axios |
| [backend](backend/) | API Laravel, services de réservation, modèles et migrations |
| [frontend/e2e](frontend/e2e/) | Parcours navigateur Playwright |
| [docs](docs/) | Plan de refonte, contrat API et déploiement |
| [.github/workflows](.github/workflows/) | Contrôles GitHub Actions |

## Installation locale

Installez PHP 8.5 avec PDO MySQL et PDO SQLite, Composer 2, Node.js 24 et MySQL 8.4. Créez une base locale vide et un utilisateur MySQL avec des droits limités à cette base.

```sh
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Dans `backend/.env`, configurez `DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` et `DB_PASSWORD`. Conservez `APP_URL=http://127.0.0.1:8000` et `FRONTEND_URL=http://127.0.0.1:5173` pour les ports locaux par défaut.

```sh
php artisan migrate
php artisan db:seed --class=DentalCareSeeder
php artisan db:seed --class=StaffSeeder
php artisan serve --host=127.0.0.1 --port=8000
```

Les seeders de démonstration sont destinés au développement. `StaffSeeder` demande les mots de passe au terminal. Définissez les horaires depuis l’espace dentiste pour ouvrir la réservation.

Pour provisionner un administrateur depuis un terminal de confiance, utilisez `php artisan dental:create-admin admin@example.test "Nom du responsable"` et saisissez le mot de passe à l’invite. Remplacez l’adresse de démonstration par l’adresse autorisée.

Les rendez-vous historiques ne sont pas réattribués automatiquement. L’administration et le secrétariat continuent à les voir. Une fois le praticien vérifié, attribuez le rendez-vous depuis une console de confiance avec `php artisan dental:assign-legacy-appointment ID_RDV ID_DENTISTE`.

Dans un second terminal depuis la racine du dépôt :

```sh
cd frontend
npm ci
npm run dev
```

Pour remplacer l’origine locale Laravel, définissez `DENTAL_DEV_API_ORIGIN` avant de lancer Vite. Le navigateur utilise `/api` et `/sanctum` sur l’origine frontend.

## Tests et déploiement

```sh
# Depuis backend/
php artisan test

# Depuis frontend/
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Playwright démarre ses propres serveurs et utilise une base SQLite temporaire avec des données fictives. GitHub Actions exécute les tests Laravel sur SQLite et MySQL, ainsi que les contrôles React et Playwright.

- [Contrat OpenAPI des routes publiques et patient](docs/api.yaml)
- [Configuration Netlify et Railway](docs/deployment.md)

Sanctum utilise une session et un cookie CSRF. La réservation revalide les créneaux dans une transaction. Les comptes créés en ligne ne récupèrent jamais les rendez-vous historiques sur la seule base du nom et du téléphone. Les accès privilégiés passent par les contrôles côté Laravel.

## Captures de l’application

Captures de Chromium avec données fictives.

| Parcours public | Espaces de travail |
| --- | --- |
| [Accueil desktop](docs/screenshots/homepage-desktop.jpg) | [Espace patient](docs/screenshots/patient-dashboard.jpg) |
| [Accueil mobile](docs/screenshots/homepage-mobile.jpg) | [Tableau de bord dentiste](docs/screenshots/dentist-dashboard.jpg) |
| [Catalogue](docs/screenshots/services.jpg) | [Planning du cabinet](docs/screenshots/appointment-calendar.jpg) |
| [Réservation](docs/screenshots/booking.jpg) | [Connexion](docs/screenshots/login.jpg) |
| | [Tableau de bord administrateur](docs/screenshots/admin-dashboard.jpg) |

## Crédits

- [Aymen Abouarche](https://github.com/abouarchedev)
- [Ferasse Berkaoui](https://github.com/ferassebrk-commit)

Les images du site proviennent des [assets déjà suivis par le projet](frontend/public/clinic/). Leur provenance et les droits de publication restent à confirmer avant un lancement public.

[Document de conception et guide illustré du projet](CONCEPTION.md) · [Aperçu de la réservation](readme-preview.jpeg)
