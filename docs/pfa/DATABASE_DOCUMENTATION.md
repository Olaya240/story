# Documentation Complète de la Base de Données
## Projet : Story Connect — Plateforme Entreprise d'Expérience Employé pour l'Hôtellerie de Luxe

---

### 1. Vue d'Ensemble du Schéma Relationnel

La persistance des données de **Story Connect** repose sur **PostgreSQL 16** via l'ORM **Prisma 6.0.1**. Le schéma comprend **53 modèles relationnels** normalisés (3NF), garantissant l'intégrité référentielle, des règles de suppression en cascade ou de restriction strictes, et une indexation optimisée pour les requêtes à forte fréquence de lecture.

---

### 2. Inventaire des 53 Modèles Prisma

| # | Nom du Modèle | Module Fonctionnel | Description Métier |
|---|---|---|---|
| 1 | `User` | Authentification & Sécurité | Compte de connexion utilisateur, hash mot de passe et rôle |
| 2 | `Department` | Organisationnelle | Département opérationnel de l'hôtel (ex. Rooms, F&B, HR) |
| 3 | `Employee` | Annuaire & Profils | Profil collaborateur, indicateurs d'engagement et affectation |
| 4 | `Skill` | Compétences | Compétences déclarées rattachées au collaborateur |
| 5 | `News` | Communication Interne | Articles et actualités internes publiés au sein de l'établissement |
| 6 | `NewsLike` | Communication Interne | Likes attribués aux actualités par les collaborateurs (table de liaison) |
| 7 | `Comment` | Communication Interne | Commentaires déposés sur les actualités ou reconnaissances |
| 8 | `Recognition` | Culture & Reconnaissance | Félicitation / Kudos formel émis entre collaborateurs |
| 9 | `EmployeePoints` | Gamification | Solde de points cumulés par collaborateur |
| 10 | `EmployeePointTransaction` | Gamification | Grand livre immuable des transactions de points de reconnaissance |
| 11 | `EmployeeBadge` | Gamification | Badges honorifiques débloqués lors de l'atteinte de paliers |
| 12 | `Post` | Réseau Social Interne | Publications et partages au niveau entreprise ou département |
| 13 | `Announcement` | Communication d'Urgence | Annonces managériales prioritaires avec date d'expiration |
| 14 | `PostReaction` | Réseau Social Interne | Réactions émotionnelles (LIKE, CELEBRATE, LOVE, SUPPORT, INSIGHTFUL) |
| 15 | `PostComment` | Réseau Social Interne | Commentaires hiérarchiques (fils de discussion imbriqués) |
| 16 | `PostAttachment` | Média & Pièces Jointes | Fichiers attachés aux posts et annonces |
| 17 | `Course` | Académie & LMS | Module de formation de l'Executive Academy |
| 18 | `Lesson` | Académie & LMS | Unité pédagogique interactive / vidéo au sein d'un cours |
| 19 | `CourseDepartment` | Académie & LMS | Restriction et ciblage des cours par département |
| 20 | `QuizQuestion` | Évaluation & LMS | Questions à choix multiples associées à un cours |
| 21 | `Enrollment` | Académie & LMS | Inscription et suivi de progression d'un collaborateur à un cours |
| 22 | `Certificate` | Certification & LMS | Attestation d'accomplissement de formation délivrée avec URL |
| 23 | `QuizAttempt` | Évaluation & LMS | Tentative de passage d'un quiz avec score et réponses |
| 24 | `Survey` | Enquêtes & Pulse Surveys | Enquête de climat social ou sondage d'opinion interne |
| 25 | `SurveyQuestion` | Enquêtes & Pulse Surveys | Questions composant un formulaire d'enquête |
| 26 | `SurveyResponse` | Enquêtes & Pulse Surveys | Réponses individuelles soumises (avec support du mode anonyme) |
| 27 | `Activity` | Historique & Audit | Journal chronologique des actions d'un collaborateur |
| 28 | `Career` | Gestion de Carrière | Progression et objectifs de poste d'un employé |
| 29 | `CareerPath` | Parcours Professionnels | Référentiel des échelons et compétences par département |
| 30 | `Goal` | Performance | Objectifs individuels, départementaux ou organisationnels |
| 31 | `PerformanceReview` | Évaluations de Performance | Cycle d'évaluation tripartite (Auto-évaluation + Revue Manager) |
| 32 | `Competency` | Référentiel Compétences | Matrice de compétences métier (Foundational à Expert) |
| 33 | `Promotion` | Avancement | Demande de promotion et suivi de validation hiérarchique |
| 34 | `Attachment` | Fichiers | Pièces jointes rattachées aux actualités et profils |
| 35 | `AuditLog` | Sécurité & Conformité | Registre d'audit immuable des actions système sensibles |
| 36 | `Conversation` | Assistant Virtuel IA | Session de discussion avec l'assistant Story AI |
| 37 | `ChatMessage` | Assistant Virtuel IA | Message utilisateur ou réponse IA horodatée avec métadonnées RAG |
| 38 | `Notification` | Notifications | Notifications push / in-app ciblées par utilisateur |
| 39 | `FileUpload` | Gestion de Fichiers | Fichiers téléversés par les utilisateurs |
| 40 | `AiSettings` | Gouvernance IA | Configuration globale des paramètres LLM (température, seuil) |
| 41 | `KnowledgeDocument` | Base de Connaissances RAG | Documents de politique RH et SOPs pour l'indexation vectorielle |
| 42 | `AiAnalyticsLog` | Analytics IA | Journalisation des temps de réponse, confiance et intentions IA |
| 43 | `InternalJob` | Mobilité Interne | Offres d'emploi internes et opportunités de transfert |
| 44 | `InternalApplication` | Mobilité Interne | Candidatures internes déposées par les collaborateurs |
| 45 | `EmployeeSkill` | Mobilité Interne | Compétences évaluées avec niveau de maîtrise (1 à 5) |
| 46 | `CareerRecommendation` | Recommandations IA | Correspondance automatique profil-emploi avec score d'adéquation |
| 47 | `CareerMilestone` | Jalons de Carrière | Feuille de route chronologique des étapes clés de carrière |
| 48 | `CareerDevelopmentPlan` | Plan de Développement | Plan stratégique individuel d'évolution vers un poste cible |
| 49 | `MentorProfile` | Mentorat | Fiche mentor (biographie, domaines d'expertise, disponibilité) |
| 50 | `MentorshipRequest` | Mentorat | Demande de parrainage adressée à un mentor |
| 51 | `MentorshipSession` | Mentorat | Rendez-vous de mentorat planifié avec suivi d'objectifs |
| 52 | `MentorshipGoal` | Mentorat | Objectifs spécifiques convenus lors d'une session de mentorat |
| 53 | `MentorshipFeedback` | Mentorat | Évaluation et notation qualitative de fin de session |

---

### 3. Dictionnaire Détaillé des Données (Échantillon représentatif des entités maîtresses)

#### 3.1 Entité `User`
| Attribut | Type SQL | Contraintes | Description |
|---|---|---|---|
| `id` | `VARCHAR(36)` | PK, NOT NULL, UUID | Identifiant unique du compte utilisateur |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Adresse de messagerie électronique professionnelle |
| `passwordHash` | `VARCHAR(255)` | NOT NULL | Hash cryptographique Bcrypt du mot de passe |
| `role` | `VARCHAR(50)` | NOT NULL, DEFAULT 'EMPLOYEE' | Rôle RBAC (`ADMINISTRATOR`, `HR_MANAGER`, `DEPARTMENT_MANAGER`, `EMPLOYEE`) |
| `employeeId` | `VARCHAR(36)` | UNIQUE, NOT NULL, FK `Employee.id` | Référence univoque vers la fiche employé associée |
| `createdAt` | `TIMESTAMP` | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Horodatage de création du compte |
| `updatedAt` | `TIMESTAMP` | NOT NULL | Horodatage de dernière modification |

#### 3.2 Entité `Employee`
| Attribut | Type SQL | Contraintes | Description |
|---|---|---|---|
| `id` | `VARCHAR(36)` | PK, NOT NULL, UUID | Identifiant unique de l'employé |
| `name` | `VARCHAR(255)` | NOT NULL | Prénom et nom complet du collaborateur |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Email de contact de l'employé |
| `title` | `VARCHAR(255)` | NOT NULL | Intitulé officiel du poste (ex. Head Concierge, F&B Supervisor) |
| `location` | `VARCHAR(255)` | NOT NULL, DEFAULT 'Hotel Story Le Carrousel' | Propriété hôtelière de rattachement |
| `avatar` | `TEXT` | NULLABLE | URL de la photo de profil |
| `phone` | `VARCHAR(50)` | NULLABLE | Numéro de téléphone professionnel |
| `biography` | `TEXT` | NULLABLE | Biographie et présentation du parcours |
| `satisfaction` | `INTEGER` | NOT NULL, DEFAULT 80 | Indice individuel d'engagement / satisfaction (0-100) |
| `trainingCompletion` | `INTEGER` | NOT NULL, DEFAULT 75 | Taux d'achèvement des formations obligatoires (0-100) |
| `recognitionScore` | `INTEGER` | NOT NULL, DEFAULT 80 | Score d'activité de reconnaissance |
| `status` | `VARCHAR(50)` | NOT NULL, DEFAULT 'Active' | État du collaborateur (`Active`, `OnLeave`, `Terminated`) |
| `departmentId` | `VARCHAR(36)` | NOT NULL, FK `Department.id` | Clé étrangère du département d'appartenance |
| `managerId` | `VARCHAR(36)` | NULLABLE, FK `Employee.id` | Clé étrangère vers le manager direct (auto-référencement) |

#### 3.3 Entités `Recognition`, `EmployeePoints` et `EmployeePointTransaction`
| Entité | Attribut | Type SQL | Contraintes | Description |
|---|---|---|---|---|
| `Recognition` | `id` | `VARCHAR(36)` | PK, UUID | Identifiant de la reconnaissance |
| `Recognition` | `badge` | `VARCHAR(100)` | NOT NULL | Badge honorifique attribué (ex. "Excellence", "Innovation") |
| `Recognition` | `category` | `VARCHAR(100)` | NOT NULL | Catégorie de service (ex. "Guest Experience", "Teamwork") |
| `Recognition` | `message` | `TEXT` | NOT NULL | Message personnalisé d'éloge |
| `Recognition` | `fromId` | `VARCHAR(36)` | FK `Employee.id` | Collaborateur émetteur de la reconnaissance |
| `Recognition` | `toId` | `VARCHAR(36)` | FK `Employee.id` | Collaborateur récipiendaire |
| `EmployeePoints` | `employeeId` | `VARCHAR(36)` | PK, UNIQUE, FK `Employee.id` | Collaborateur détenteur du solde |
| `EmployeePoints` | `totalPoints` | `INTEGER` | NOT NULL, DEFAULT 0 | Cumul total des points actifs |
| `EmployeePointTransaction`| `recognitionId` | `VARCHAR(36)` | UNIQUE, NULLABLE, FK `Recognition.id` | Contrainte univoque empêchant la double attribution de points |
| `EmployeePointTransaction`| `points` | `INTEGER` | NOT NULL | Quantité de points mouvementée (+15 par reconnaissance) |

#### 3.4 Entités LMS `Course`, `Enrollment`, `Certificate`
| Entité | Attribut | Type SQL | Contraintes | Description |
|---|---|---|---|---|
| `Course` | `id` | `VARCHAR(36)` | PK, UUID | Identifiant du cours |
| `Course` | `title` | `VARCHAR(255)` | NOT NULL | Titre de la formation hôtelière |
| `Course` | `category` | `VARCHAR(100)` | NOT NULL | Domaine (ex. "Front Office", "Culinary Arts", "Compliance") |
| `Course` | `duration` | `VARCHAR(50)` | NOT NULL | Durée estimée (ex. "45m", "2h 30m") |
| `Course` | `level` | `VARCHAR(50)` | NOT NULL | Niveau de difficulté ("Foundational", "Intermediate", "Executive") |
| `Enrollment` | `employeeId` + `courseId` | - | UNIQUE Composite | Empêche l'inscription multiple au même cours |
| `Enrollment` | `progress` | `INTEGER` | NOT NULL, DEFAULT 0 | Pourcentage de progression (0 à 100) |
| `Enrollment` | `completed` | `BOOLEAN` | NOT NULL, DEFAULT false | Indicateur d'achèvement validé |
| `Certificate` | `certificateUrl` | `TEXT` | NULLABLE | Lien vers l'attestation générée au format PDF |

---

### 4. Indexation et Optimisation des Performances

Le schéma Prisma définit des index B-Tree ciblés sur les colonnes fréquemment utilisées dans les clauses `WHERE`, `JOIN` et `ORDER BY` :

1. `Recognition` : Index sur `[createdAt]`, `[toId]`, `[fromId]`, `[category]`.
2. `EmployeePointTransaction` : Index composite sur `[employeeId, createdAt]`.
3. `Post` : Index composite sur `[scope, targetDepartment, status, createdAt]`.
4. `Announcement` : Index composite sur `[status, priority, pinned, createdAt]`.
5. `Survey` : Index composite sur `[status, closesAt]` et index sur `[targetDepartment]`.
6. `KnowledgeDocument` : Index composite sur `[category, isPublished]`.
7. `InternalJob` : Index sur `[city]`, `[department]`, `[status]`.
8. `AiAnalyticsLog` : Index composite sur `[action, createdAt]`.
