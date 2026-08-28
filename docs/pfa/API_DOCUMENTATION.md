# Spécification et Catalogue des API REST
## Projet : Story Connect — Plateforme Entreprise d'Expérience Employé pour l'Hôtellerie de Luxe

---

### 1. Conventions Générales de l'API

* **Protocole :** HTTPS / REST
* **Format des données :** JSON (`Content-Type: application/json`)
* **Format d'horodatage :** ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`)
* **Authentification :** En-tête HTTP `Authorization: Bearer <JWT_TOKEN>`
* **Validation des corps de requête :** Bibliothèque **Zod** avec rejet `400 Bad Request` en cas de schéma invalide.
* **Codes d'état HTTP standards :**
  * `200 OK` : Requête traitée avec succès.
  * `201 Created` : Ressource créée avec succès.
  * `400 Bad Request` : Erreur de validation de schéma ou paramètres invalides.
  * `401 Unauthorized` : Jeton JWT absent, invalide ou expiré.
  * `403 Forbidden` : Privilèges RBAC insuffisants pour l'action demandée.
  * `404 Not Found` : Ressource introuvable en base de données.
  * `429 Too Many Requests` : Quota de rate limiting dépassé.
  * `500 Internal Server Error` : Erreur inattendue interceptée par le middleware global.

---

### 2. Catalogue des Endpoints par Module

#### 2.1 Authentification & Profil (`/api/auth`, `/api/profile`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | Authentification utilisateur & génération du jeton JWT | Non (Strict RateLimit) | Tous |
| `POST` | `/api/auth/register` | Inscription initiale d'un utilisateur | Non | Tous |
| `POST` | `/api/auth/forgot-password` | Demande de réinitialisation de mot de passe | Non (Strict RateLimit) | Tous |
| `POST` | `/api/auth/reset-password` | Validation du code de réinitialisation | Non (Strict RateLimit) | Tous |
| `GET` | `/api/profile` | Récupération du profil complet de l'utilisateur connecté | Oui (Bearer) | Tous |
| `PATCH` | `/api/profile` | Mise à jour des informations personnelles (bio, téléphone, avatar) | Oui (Bearer) | Tous |

#### 2.2 Tableaux de Bord & Indicateurs (`/api/dashboard`, `/api/manager`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/api/dashboard` | Données agrégées du tableau de bord collaborateur | Oui | Tous |
| `GET` | `/api/dashboard/kpis` | Indicateurs clés de performance hôtelière | Oui | Tous |
| `GET` | `/api/dashboard/admin` | Tableau de bord exécutif et gouvernance | Oui | `ADMINISTRATOR` |
| `GET` | `/api/dashboard/hr` | Tableau de bord stratégique RH et métriques sociales | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `GET` | `/api/manager/dashboard` | Tableau de bord de supervision d'équipe départementale | Oui | `ADMINISTRATOR`, `HR_MANAGER`, `DEPARTMENT_MANAGER` |
| `GET` | `/api/analytics` | Données analytiques générales de la plateforme | Oui | Managers & Admins |
| `GET` | `/api/analytics/overview` | Synthèse globale multi-départements | Oui | Managers & Admins |

#### 2.3 Annuaire, Équipes & Départements (`/api/employees`, `/api/departments`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/api/employees` | Liste paginée et filtrable des employés | Oui | Tous |
| `GET` | `/api/employees/:id` | Fiche détaillée d'un employé | Oui | Tous |
| `POST` | `/api/employees` | Création d'une nouvelle fiche collaborateur | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `PATCH` | `/api/employees/:id` | Modification d'une fiche employé | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `DELETE` | `/api/employees/:id` | Désactivation / suppression d'un collaborateur | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `GET` | `/api/departments` | Liste des départements hôteliers | Oui | `ADMINISTRATOR` |
| `POST` | `/api/departments` | Création d'un nouveau département | Oui | `ADMINISTRATOR` |
| `PATCH` | `/api/departments/:id` | Modification d'un département | Oui | `ADMINISTRATOR` |
| `DELETE` | `/api/departments/:id` | Suppression d'un département | Oui | `ADMINISTRATOR` |
| `GET` | `/api/admin/roles` | Référentiel immuable des rôles système | Oui | `ADMINISTRATOR` |

#### 2.4 Reconnaissance, Points & Gamification (`/api/recognitions`, `/api/recognition`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/api/recognitions` | Flux chronologique des reconnaissances | Oui | Tous |
| `POST` | `/api/recognitions` | Création d'une reconnaissance & attribution atomique (+15 pts) | Oui | Tous |
| `DELETE` | `/api/recognitions/:id` | Annulation d'une reconnaissance & rollback des points | Oui | Émetteur / Admins |
| `POST` | `/api/recognitions/:id/reactions` | Ajout / suppression d'une réaction emoji | Oui | Tous |
| `GET` | `/api/recognition/leaderboard` | Classement général des collaborateurs par points | Oui | Tous |
| `GET` | `/api/recognition/my-stats` | Statistiques personnelles (points, rang, badges) | Oui | Tous |
| `GET` | `/api/recognition/points` | Alias d'accès au solde de points personnel | Oui | Tous |
| `GET` | `/api/recognition/badges` | Liste des badges honorifiques débloqués | Oui | Tous |
| `GET` | `/api/recognition/transactions` | Historique détaillé des mouvements de points | Oui | Tous |
| `GET` | `/api/recognition/analytics` | Données analytiques d'engagement et de culture | Oui | Tous |

#### 2.5 Académie, Formations & Certifications LMS (`/api/courses`, `/api/learning`, `/api/certificates`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/api/courses` | Catalogue des cours disponibles | Oui | Tous |
| `POST` | `/api/courses` | Création d'un nouveau module de formation | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `GET` | `/api/courses/:id` | Détails d'un cours (leçons, instructeur, niveau) | Oui | Tous |
| `PATCH` | `/api/courses/:id` | Modification d'un cours | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `DELETE` | `/api/courses/:id` | Suppression d'un cours | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `GET` | `/api/courses/:id/lessons` | Liste des leçons d'un cours | Oui | Tous |
| `POST` | `/api/courses/:id/lessons` | Ajout d'une leçon à un cours | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `PATCH` | `/api/courses/:id/lessons/:lessonId` | Mise à jour du contenu d'une leçon | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `DELETE` | `/api/courses/:id/lessons/:lessonId` | Suppression d'une leçon | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `POST` | `/api/courses/:id/enroll` | Inscription du collaborateur à un cours | Oui | Tous |
| `POST` | `/api/courses/:id/quiz/submit` | Soumission des réponses au quiz d'évaluation | Oui | Tous |
| `PATCH` | `/api/enrollments/:id/progress` | Enregistrement de la progression de visionnage | Oui | Tous |
| `POST` | `/api/enrollments/:id/complete` | Validation finale de réussite de la formation | Oui | Tous |
| `POST` | `/api/enrollments/:id/certificate`| Émission de l'attestation de certification | Oui | Tous |
| `GET` | `/api/learning/me` | Liste de mes inscriptions et formations en cours | Oui | Tous |
| `GET` | `/api/certificates/me` | Liste de mes certificats obtenus | Oui | Tous |
| `GET` | `/api/certificates/:id/download` | Téléchargement du certificat en PDF | Oui | Tous |
| `GET` | `/api/training/analytics` | Analytics d'assiduité et taux de réussite LMS | Oui | Tous |

#### 2.6 Sondages & Voix du Collaborateur (`/api/surveys`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/api/surveys` | Liste des enquêtes ouvertes et clôturées | Oui | Tous |
| `POST` | `/api/surveys` | Création d'une nouvelle enquête Pulse | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `GET` | `/api/surveys/:id` | Consultation des questions d'un sondage | Oui | Tous |
| `PATCH` | `/api/surveys/:id` | Modification des paramètres d'une enquête | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `DELETE` | `/api/surveys/:id` | Clôture ou suppression d'un sondage | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `POST` | `/api/surveys/:id/responses` | Soumission d'une réponse (anonyme ou nominative) | Oui | Tous |
| `GET` | `/api/surveys/:id/analytics` | Analyse statistique et calcul du taux de participation | Oui | Managers & Admins |
| `GET` | `/api/surveys/:id/export/:format` | Export des résultats au format Excel / CSV | Oui | Managers & Admins |

#### 2.7 Mobilité Interne, Gestion de Carrière & Mentorat (`/api/career`, `/api/performance`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/api/career/jobs` | Liste des opportunités d'emploi internes | Oui | Tous |
| `GET` | `/api/career/jobs/:id` | Détail d'une offre interne | Oui | Tous |
| `POST` | `/api/career/jobs` | Publication d'un poste vacant | Oui | Managers & Admins |
| `PATCH` | `/api/career/jobs/:id` | Mise à jour d'une offre | Oui | Managers & Admins |
| `DELETE` | `/api/career/jobs/:id` | Clôture d'une offre interne | Oui | Admins |
| `GET` | `/api/career/applications` | Liste des candidatures déposées | Oui | Tous |
| `POST` | `/api/career/applications` | Soumission d'une candidature interne | Oui | Tous |
| `PATCH` | `/api/career/applications/:id`| Revue et validation hiérarchique d'une candidature | Oui | Managers & Admins |
| `DELETE` | `/api/career/applications/:id/withdraw` | Retrait d'une candidature par le candidat | Oui | Auteur |
| `GET` | `/api/career/recommendations`| Recommandations IA d'offres adaptées aux compétences | Oui | Tous |
| `GET` | `/api/career/timeline` | Jalons chronologiques de développement | Oui | Tous |
| `POST` | `/api/career/timeline` | Ajout d'un jalon de progression | Oui | Tous |
| `GET` | `/api/career/development-plan` | Plan stratégique individuel de carrière | Oui | Tous |
| `GET` | `/api/career/mentors` | Annuaire des mentors certifiés | Oui | Tous |
| `POST` | `/api/career/mentorship-requests` | Envoi d'une demande de mentorat | Oui | Tous |
| `GET` | `/api/career/sessions` | Calendrier des sessions de parrainage | Oui | Tous |
| `POST` | `/api/career/sessions` | Planification d'une session de mentorat | Oui | Tous |

#### 2.8 Assistant IA, Conversations & Base de Connaissances (`/api/ai`, `/api/knowledge`, `/api/admin/ai`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `POST` | `/api/ai/query` | Moteur d'inférence Story AI multi-domaines (Chat/RAG) | Oui | Tous |
| `GET` | `/api/ai/conversations` | Liste des sessions de discussion de l'utilisateur | Oui | Tous |
| `POST` | `/api/ai/conversations` | Création d'une nouvelle session de chat IA | Oui | Tous |
| `GET` | `/api/ai/conversations/:id` | Historique complet des messages d'une session | Oui | Propriétaire / Admins |
| `PATCH` | `/api/ai/conversations/:id` | Renommage du titre d'une conversation | Oui | Propriétaire |
| `DELETE` | `/api/ai/conversations/:id` | Suppression définitive d'une session | Oui | Propriétaire |
| `GET` | `/api/knowledge` | Liste des documents de gouvernance & SOPs | Oui | Tous |
| `GET` | `/api/knowledge/:id` | Consultation intégrale d'un document de politique RH | Oui | Tous |
| `POST` | `/api/knowledge` | Création et indexation d'un document de référence | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `DELETE` | `/api/knowledge/:id` | Suppression d'un document de connaissances | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
| `GET` | `/api/admin/ai-settings` | Paramètres LLM (modèle actif, seuils, RAG on/off) | Oui | `ADMINISTRATOR` |
| `PATCH` | `/api/admin/ai-settings` | Modification de la gouvernance IA | Oui | `ADMINISTRATOR` |
| `GET` | `/api/admin/ai/analytics/overview` | Tableau de bord analytique IA (latence, intentions) | Oui | Managers & Admins |

#### 2.9 Communication, Annonces & Réseau Interne (`/api/posts`, `/api/announcements`, `/api/news`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/api/posts` | Fil d'actualité collaboratif d'entreprise | Oui | Tous |
| `POST` | `/api/posts` | Publication d'un message, shoutout ou reconnaissance | Oui | Tous |
| `POST` | `/api/posts/:id/reactions` | Réaction à une publication | Oui | Tous |
| `POST` | `/api/posts/:id/comments` | Ajout d'un commentaire / réponse | Oui | Tous |
| `GET` | `/api/announcements` | Annonces institutionnelles et messages d'urgence | Oui | Tous |
| `POST` | `/api/announcements` | Publication d'une annonce managériale | Oui | Managers & Admins |
| `GET` | `/api/news` | Articles de presse interne de l'hôtel | Oui | Tous |
| `POST` | `/api/news` | Rédaction d'un article d'actualité | Oui | Managers & Admins |
| `POST` | `/api/news/:id/like` | Mention "J'aime" sur une actualité | Oui | Tous |

#### 2.10 Système, Téléversement, Notifications & Probes (`/api/notifications`, `/api/upload`, `/health`)

| Méthode | Endpoint | Description | Auth requise | Rôles autorisés |
|---|---|---|---|---|
| `GET` | `/health` | Probe de liveness (état du service web) | Non | Public |
| `GET` | `/health/ready` | Probe de readiness (vérification active de la base DB) | Non | Public |
| `GET` | `/api/notifications` | Liste des notifications utilisateur | Oui | Tous |
| `GET` | `/api/notifications/unread-count` | Compteur de notifications non lues | Oui | Tous |
| `PATCH` | `/api/notifications/read-all` | Marquer toutes les notifications comme lues | Oui | Tous |
| `PATCH` | `/api/notifications/:id/read` | Marquer une notification spécifique comme lue | Oui | Tous |
| `POST` | `/api/upload` | Téléversement sécurisé de fichiers (Multer / Cloud) | Oui | Tous |
| `GET` | `/api/uploads` | Liste de mes fichiers téléversés | Oui | Tous |
| `DELETE` | `/api/uploads/:id` | Suppression d'un fichier téléversé | Oui | Propriétaire |
| `GET` | `/api/search` | Moteur de recherche globale multi-entités | Oui | Tous |
| `GET` | `/api/audit-logs` | Consultation du registre d'audit de sécurité | Oui | `ADMINISTRATOR`, `HR_MANAGER` |
