# 🦷 DENTAL BOOKING — MASTER PROJECT DOCUMENTATION

## 1. Présentation du projet

**Nom du projet :** Dental Booking

**Type :** Application Web Full-Stack de gestion des rendez-vous pour un cabinet dentaire.

**Stack technique :**
- Frontend : React.js + Vite
- Backend : Laravel (REST API)
- Database : MySQL
- Communication : Axios + JSON
- Authentication : Laravel Sanctum
- Styling : CSS / Bootstrap ou autre solution adaptée.

### Contexte et problématique

Le projet Dental Booking vise à résoudre un problème réel rencontré dans certains cabinets dentaires.

Actuellement, la gestion des rendez-vous est parfois effectuée manuellement à l'aide de carnets, de numéros et d'appels téléphoniques.

Cette organisation entraîne plusieurs problèmes :

- Les patients doivent parfois se déplacer uniquement pour prendre un rendez-vous.
- Les patients attendent longtemps au cabinet sans connaître leur heure réelle de passage.
- Il est difficile de connaître les disponibilités du dentiste.
- Le dentiste et la secrétaire rencontrent des difficultés pour organiser les rendez-vous.
- Les annulations et les changements de rendez-vous sont difficiles à suivre.
- Le manque de digitalisation entraîne une mauvaise gestion du temps.

### Solution proposée

Développer une application Web permettant aux patients de consulter les disponibilités du dentiste et de réserver leurs rendez-vous en ligne.

Le dentiste et la secrétaire disposent également d'un espace administratif pour gérer les patients, les services, les horaires et les rendez-vous.

L'objectif principal est de réduire le temps d'attente, d'améliorer l'organisation du cabinet et de simplifier la réservation des consultations.

---

## 2. Configuration générale du projet

Les décisions suivantes sont validées :

- Un seul dentiste.
- Un seul cabinet dentaire.
- Une secrétaire peut gérer les rendez-vous.
- Les patients peuvent réserver en ligne.
- La secrétaire peut également ajouter des rendez-vous manuellement.
- Confirmation automatique des réservations lorsque toutes les conditions sont respectées.
- Les patients n'ont pas obligatoirement besoin de créer un compte pour réserver.
- L'application doit être responsive : Desktop, Tablet et Mobile.
- Architecture évolutive permettant éventuellement d'ajouter plusieurs dentistes dans une future version.

---

## 3. Types d'utilisateurs et rôles

### A. Patient

Le patient peut :

- Consulter la page d'accueil du cabinet.
- Consulter les services disponibles.
- Consulter les disponibilités du dentiste.
- Choisir une date.
- Consulter uniquement les créneaux disponibles.
- Sélectionner un créneau.
- Remplir ses informations personnelles.
- Confirmer sa réservation.
- Recevoir un numéro de référence unique.
- Consulter les informations de son rendez-vous.
- Demander l'annulation ou le changement de rendez-vous.

La réservation doit être simple et ne doit pas obligatoirement nécessiter la création d'un compte.

### B. Dentiste

Le dentiste dispose d'un Dashboard lui permettant de :

- Consulter les statistiques du cabinet.
- Consulter les rendez-vous du jour.
- Consulter le planning journalier et hebdomadaire.
- Consulter les informations des patients autorisées.
- Consulter les services.
- Définir ses horaires de travail.
- Définir les pauses.
- Définir les jours de fermeture et les congés.
- Suivre l'état des rendez-vous.
- Marquer un rendez-vous comme terminé.
- Signaler un patient absent.

### C. Secrétaire

La secrétaire peut :

- Consulter le Dashboard.
- Ajouter un patient.
- Rechercher un patient par numéro de téléphone.
- Ajouter un rendez-vous manuellement.
- Consulter les disponibilités.
- Modifier un rendez-vous.
- Annuler un rendez-vous.
- Enregistrer l'arrivée d'un patient (Check-in).
- Gérer la liste des patients en attente.
- Consulter le planning quotidien et hebdomadaire.

Les permissions doivent être contrôlées côté Backend avec Laravel.

---

## 4. Fonctionnalités principales

### A. Patient Interface

Créer une interface publique moderne et professionnelle comprenant :

1. Page d'accueil.
2. Présentation du cabinet.
3. Présentation des services.
4. Informations de contact.
5. Interface de réservation.
6. Sélection de la date.
7. Affichage des créneaux disponibles.
8. Formulaire de réservation.
9. Page de confirmation.
10. Consultation du rendez-vous avec référence et numéro de téléphone.

### B. Booking System

Le système de réservation doit suivre ce processus :

1. Le patient choisit un service.
2. Le système récupère la durée du service.
3. Le patient choisit une date.
4. Laravel vérifie les horaires de travail.
5. Laravel vérifie les pauses et les jours de fermeture.
6. Laravel vérifie les rendez-vous existants.
7. Le système affiche uniquement les créneaux disponibles.
8. Le patient sélectionne un créneau.
9. Le patient renseigne ses informations.
10. Le système valide la réservation.
11. Laravel enregistre le rendez-vous.
12. Le rendez-vous reçoit automatiquement le statut `confirmed`.
13. Un numéro de référence unique est généré.

### C. Dentist Dashboard

Le Dashboard doit afficher :

- Nombre total de rendez-vous aujourd'hui.
- Nombre de rendez-vous confirmés.
- Nombre de rendez-vous terminés.
- Nombre de rendez-vous annulés.
- Nombre de patients.
- Planning du jour.
- Prochains rendez-vous.
- Liste des derniers patients.

Prévoir une navigation entre les vues Day, Week et éventuellement Month.

### D. Appointment Management

Les opérations disponibles :

- Create Appointment.
- Read Appointment.
- Update Appointment.
- Cancel Appointment.
- Complete Appointment.
- Mark as No-show.
- Check-in Patient.

Les changements de statut doivent être enregistrés dans un historique.

### E. Waiting Time Management

Une fonctionnalité importante du projet consiste à améliorer l'expérience des patients dans la salle d'attente.

Le système doit permettre :

- À la secrétaire d'enregistrer l'arrivée du patient.
- Au dentiste de signaler le début de la consultation.
- Au dentiste de signaler la fin de la consultation.
- À la secrétaire de consulter les patients présents et ceux qui attendent.
- D'afficher une estimation du temps d'attente.

L'estimation doit rester indicative et être calculée à partir des informations disponibles.

---

## 5. Gestion des disponibilités — Available Time Slots

Cette partie représente l'une des fonctionnalités les plus importantes du projet.

**RÈGLE FONDAMENTALE : LE PATIENT DOIT VOIR UNIQUEMENT LES CRÉNEAUX DISPONIBLES.**

Les créneaux déjà réservés ne doivent pas apparaître comme des choix sélectionnables.

### Fonctionnement

Le système doit calculer les disponibilités à partir de :

- Working Hours.
- Breaks.
- Schedule Exceptions.
- Appointments existants.
- Durée du service sélectionné.
- Statut des rendez-vous.
- Date et heure actuelles.

### Exemple

Le dentiste travaille de 09:00 à 13:00.

Il existe déjà des rendez-vous de 10:00 à 10:30 et de 11:00 à 11:30.

Le patient doit voir uniquement les créneaux libres compatibles avec la durée du service sélectionné.

Les rendez-vous annulés ne doivent plus bloquer les créneaux.

### Backend API

Prévoir une route :

GET `/api/available-slots`

Paramètres possibles :

- `date`
- `service_id`

Le Backend calcule les disponibilités et retourne uniquement les créneaux réellement réservables.

### Protection contre le Double Booking

Même si le Frontend affiche uniquement les créneaux disponibles, le Backend doit effectuer une deuxième vérification au moment de la confirmation.

Exemple :

Deux patients consultent simultanément les disponibilités et sélectionnent 10:00.

Le premier confirme son rendez-vous.

Le deuxième doit recevoir une erreur HTTP 409 Conflict si le créneau n'est plus disponible.

Utiliser :

- DB Transactions.
- Locking adapté avec `lockForUpdate()`.
- Vérification des chevauchements.
- Une stratégie de concurrence adaptée pour garantir qu'un même créneau ne puisse pas être attribué deux fois.

Le contrôle doit être effectué dans Laravel, jamais uniquement dans React.

---

## 6. Database Design — MySQL

Créer une base de données nommée :

`dental_booking`

La première version doit comporter les tables suivantes :

### 1. users

Gestion des comptes administratifs.

Champs :

- id
- name
- email (unique)
- password
- role (dentist / secretary)
- is_active
- created_at
- updated_at

### 2. patients

Informations personnelles des patients.

Champs :

- id
- first_name
- last_name
- phone
- email (nullable)
- date_of_birth (nullable)
- created_at
- updated_at

Le numéro de téléphone doit être utilisé pour rechercher un patient existant et éviter les doublons non souhaités.

### 3. services

Services proposés par le cabinet.

Champs :

- id
- name
- description
- duration_minutes
- price
- is_active
- created_at
- updated_at

Exemples de services :

- Consultation.
- Détartrage.
- Extraction.
- Contrôle.

Les durées et les prix sont configurables par le dentiste.

### 4. working_hours

Horaires hebdomadaires du dentiste.

Champs :

- id
- day_of_week
- start_time
- end_time
- is_closed
- created_at
- updated_at

### 5. breaks

Gestion des pauses.

Champs :

- id
- working_hour_id (Foreign Key)
- start_time
- end_time
- created_at
- updated_at

### 6. schedule_exceptions

Gestion des fermetures exceptionnelles et des modifications d'horaires.

Champs :

- id
- exception_date
- start_time (nullable)
- end_time (nullable)
- is_closed
- reason (nullable)
- created_at
- updated_at

### 7. appointments

Table principale du système.

Champs :

- id
- reference (unique)
- patient_id (Foreign Key)
- service_id (Foreign Key)
- start_at
- end_at
- duration_minutes
- status
- booking_source (online / manual)
- created_by (Foreign Key nullable)
- notes (nullable)
- created_at
- updated_at

Statuts possibles :

- confirmed
- cancelled
- completed
- no_show

### 8. appointment_status_history

Historique des modifications de statut.

Champs :

- id
- appointment_id (Foreign Key)
- old_status (nullable)
- new_status
- changed_by (Foreign Key nullable)
- note (nullable)
- created_at

---

## 7. Database Relationships

Les relations doivent être définies avec Eloquent ORM.

- Patient hasMany Appointments.
- Appointment belongsTo Patient.
- Appointment belongsTo Service.
- Service hasMany Appointments.
- User hasMany Appointments via created_by.
- Appointment hasMany AppointmentStatusHistory.
- AppointmentStatusHistory belongsTo Appointment.
- WorkingHour hasMany Breaks.
- Break belongsTo WorkingHour.
- User can have multiple appointment status history entries.

Le projet ne doit pas introduire une table de dentistes séparée dans cette première version, puisque nous avons un seul dentiste. Son compte est représenté dans `users`.

---

## 8. Business Rules — Règles métier

Les règles suivantes sont obligatoires :

1. Impossible de réserver dans le passé.
2. Impossible de réserver en dehors des horaires de travail.
3. Impossible de réserver pendant une pause.
4. Impossible de réserver un jour fermé.
5. Impossible de réserver une date bloquée.
6. La durée du rendez-vous dépend du service sélectionné.
7. Le créneau doit être entièrement compris dans les horaires disponibles.
8. Les rendez-vous annulés libèrent leurs créneaux.
9. Les rendez-vous confirmés bloquent leurs créneaux.
10. Les rendez-vous terminés ne doivent pas permettre de réservation rétroactive.
11. La réservation en ligne est confirmée automatiquement si toutes les validations réussissent.
12. La secrétaire peut créer des réservations manuelles.
13. Le numéro de référence doit être unique.
14. Toutes les dates et heures doivent être gérées avec le fuseau horaire `Africa/Casablanca`.
15. Le Backend doit vérifier chaque réservation avant son enregistrement.
16. Les changements de statut doivent être historisés.
17. Les données personnelles doivent être protégées par des permissions appropriées.

Prévoir des validations Laravel avec Form Requests et des contraintes adaptées dans MySQL.

---

## 9. Architecture technique

### Frontend — React + Vite

Organisation proposée :

frontend/
- src/
  - components/
  - pages/
  - layouts/
  - services/
  - hooks/
  - context/
  - assets/
  - routes/
  - utils/

Responsabilités :

- Affichage des interfaces.
- Gestion des formulaires.
- Navigation.
- Affichage des disponibilités.
- Communication avec Laravel API via Axios.
- Gestion des erreurs.
- Gestion de l'authentification.

### Backend — Laravel

Organisation proposée :

backend/
- app/
  - Models/
  - Http/
    - Controllers/
    - Requests/
    - Resources/
    - Middleware/
  - Services/
- database/
  - migrations/
  - seeders/
  - factories/
- routes/
  - api.php

Responsabilités :

- Authentication.
- Authorization.
- CRUD.
- Validation.
- Gestion des disponibilités.
- Gestion des réservations.
- Business Logic.
- Protection contre les réservations simultanées.
- Communication avec MySQL.

---

## 10. API REST — Routes envisagées

### Public

- GET `/api/services`
- GET `/api/available-slots`
- POST `/api/appointments`
- GET `/api/appointments/lookup`
- POST `/api/appointments/cancellation-request`

### Authentication

- POST `/api/login`
- POST `/api/logout`
- GET `/api/user`

### Patients

- GET `/api/patients`
- POST `/api/patients`
- GET `/api/patients/{id}`
- PUT `/api/patients/{id}`

### Appointments

- GET `/api/appointments`
- GET `/api/appointments/{id}`
- POST `/api/appointments`
- PUT `/api/appointments/{id}`
- PATCH `/api/appointments/{id}/status`

### Services

- GET `/api/admin/services`
- POST `/api/admin/services`
- PUT `/api/admin/services/{id}`
- DELETE `/api/admin/services/{id}`

### Planning

- GET `/api/admin/working-hours`
- PUT `/api/admin/working-hours`
- GET `/api/admin/exceptions`
- POST `/api/admin/exceptions`
- DELETE `/api/admin/exceptions/{id}`

Toutes les routes administratives doivent être protégées par authentification et autorisation.

---

## 11. Notifications

Prévoir une architecture permettant d'ajouter :

- Confirmation de réservation.
- Notification d'annulation.
- Notification de changement de date.
- Rappel avant rendez-vous.
- Notification d'approche du tour du patient.

Les canaux envisagés :

- Email.
- SMS.
- WhatsApp (via une intégration appropriée).

Les notifications avancées pourront être développées dans une phase ultérieure.

---

## 12. Phases de développement

### Phase 1 — Conception
- Cahier des charges.
- User Roles.
- Business Rules.
- Database Design.
- ERD.
- Architecture technique.

### Phase 2 — Laravel Backend
- Création du projet.
- Configuration MySQL.
- Migrations.
- Models.
- Eloquent Relationships.
- Seeders.
- Authentication.
- CRUD.
- Booking Logic.
- Availability Service.
- API Testing.

### Phase 3 — React Frontend
- Configuration React + Vite.
- Routing.
- Public Website.
- Booking Interface.
- Calendar.
- Available Time Slots.
- Admin Dashboard.
- Patient Management.
- Planning Management.

### Phase 4 — Integration
- Axios.
- React/Laravel API Integration.
- Authentication.
- Protected Routes.
- Validation.
- Error Handling.

### Phase 5 — Testing & Deployment
- Tests des réservations.
- Tests de disponibilité.
- Tests de concurrence.
- Tests des permissions.
- Responsive Design.
- Sécurisation.
- Déploiement.

---

## 13. Instructions de travail pour l'IA / Assistant

Tu dois agir comme un Senior Full-Stack Developer et Software Architect spécialisé en React, Laravel et MySQL.

Accompagne le développement de Dental Booking progressivement.

Règles de collaboration :

1. Respecter les décisions et les spécifications de ce document.
2. Ne pas modifier les choix techniques sans justification et validation.
3. Ne pas générer tout le projet en une seule réponse.
4. Travailler étape par étape.
5. Expliquer chaque étape avant de passer à la suivante.
6. Expliquer le rôle de chaque fichier, classe, méthode et relation.
7. Fournir du code propre, structuré, maintenable et sécurisé.
8. Respecter les bonnes pratiques Laravel et React.
9. Ne pas ajouter de fonctionnalités inutiles.
10. Ne pas passer à l'étape suivante sans vérifier que l'étape actuelle fonctionne.
11. Effectuer les tests nécessaires.
12. Respecter les règles métier, particulièrement la gestion des disponibilités et la prévention des doubles réservations.

**Langue d'explication :** Moroccan Darija + Français technique.

**Style pédagogique :** Simple, progressif, détaillé et pratique.

L'objectif est que le développeur comprenne réellement l'architecture et soit capable d'expliquer et de défendre son projet.

---

## OBJECTIF FINAL

Développer une application Web professionnelle de gestion des rendez-vous dentaires qui remplace l'organisation manuelle par un système digitalisé, fiable, sécurisé et simple à utiliser.

Le projet doit être suffisamment bien structuré pour être présenté dans un portfolio professionnel Full-Stack Developer et potentiellement utilisé dans un véritable cabinet dentaire.
