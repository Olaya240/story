# Spécifications et Diagrammes UML / Merise
## Projet : Story Connect — Plateforme Entreprise d'Expérience Employé pour l'Hôtellerie de Luxe

---

### 1. Diagramme de Contexte Dynamique

Le diagramme de contexte modélise les interactions et flux de données entre la plateforme Story Connect et ses entités externes (acteurs humains, microservices et infrastructures cloud).

```mermaid
flowchart TB
    subgraph Acteurs Humains
        EMP["Employé / Collaborateur"]
        MAN["Manager de Département"]
        HR["Responsable RH (HR Manager)"]
        ADM["Super Administrateur"]
    end

    subgraph Plateforme Story Connect
        SC["Système Story Connect (SPA + API Gateway)"]
    end

    subgraph Services et Systèmes Externes
        AI_SVC["Microservice IA FastAPI (Mistral / Ollama / ChromaDB)"]
        OPENAI["Service LLM Cloud (OpenAI gpt-4o-mini)"]
        DB_PG["Base de Données PostgreSQL 16 (Supabase / Render)"]
        STORAGE["Stockage Cloudinary / Fichiers Locaux"]
    end

    EMP -->|"Consulte profil, formations, soumet sondages, envoie reconnaissances"| SC
    MAN -->|"Supervise équipe, valide évaluations, publie annonces département"| SC
    HR -->|"Gère catalogue LMS, analyses RH, mobilités, enquêtes globales"| SC
    ADM -->|"Gouvernance rôles, départements, logs d'audit, paramètres IA"| SC

    SC -->|"Requêtes relationnelles ORM Prisma"| DB_PG
    DB_PG -->|"Jeux de données & transactions"| SC

    SC -->|"Routage NLP, vectorisation & embeddings"| AI_SVC
    AI_SVC -->|"Réponses contextualisées & métriques"| SC

    SC -->|"Requêtes LLM de secours / reformulation"| OPENAI
    OPENAI -->|"Génération textuelle"| SC

    SC -->|"Téléversement justificatifs & avatars"| STORAGE
```

---

### 2. Diagrammes de Cas d'Utilisation (Use Case Diagrams)

#### 2.1 Diagramme Global des Cas d'Utilisation

```mermaid
graph LR
    actor_emp((Employé))
    actor_man((Manager))
    actor_hr((HR Manager))
    actor_admin((Administrateur))

    actor_man --|> actor_emp
    actor_hr --|> actor_man
    actor_admin --|> actor_hr

    subgraph Module Authentification & Profil
        UC_AUTH[S'authentifier / Gérer session JWT]
        UC_PROF[Consulter & mettre à jour profil]
    end

    subgraph Module Reconnaissance & Gamification
        UC_REC_SEND[Envoyer un Kudos / Reconnaissance]
        UC_REC_REACT[Réagir & commenter une reconnaissance]
        UC_REC_BOARD[Consulter le classement & badges]
    end

    subgraph Module LMS & Académie
        UC_LMS_VIEW[Consulter catalogue formations]
        UC_LMS_PROG[Suivre leçons & passer quiz]
        UC_LMS_CERT[Télécharger certificat PDF]
        UC_LMS_MANAGE[Gérer cours, leçons et quiz]
    end

    subgraph Module Sondages & Enquêtes
        UC_SURV_RESP[Répondre à une enquête]
        UC_SURV_CREATE[Créer & publier un sondage]
        UC_SURV_ANALYT[Consulter analytics de sentiment]
    end

    subgraph Module Mobilité & Carrière
        UC_CAR_JOB[Postuler aux offres internes]
        UC_CAR_MENTOR[Demander un mentorat & sessions]
        UC_CAR_PLAN[Consulter plan de développement]
        UC_CAR_GOAL[Fixer & évaluer objectifs]
    end

    subgraph Module Assistant IA
        UC_AI_CHAT[Interagir avec Story AI]
        UC_AI_RAG[Interroger base de connaissances]
    end

    subgraph Module Administration & Gouvernance
        UC_ADM_DEP[Gérer départements]
        UC_ADM_LOGS[Consulter logs d'audit]
        UC_ADM_AI[Configurer paramètres IA]
    end

    actor_emp --> UC_AUTH
    actor_emp --> UC_PROF
    actor_emp --> UC_REC_SEND
    actor_emp --> UC_REC_REACT
    actor_emp --> UC_REC_BOARD
    actor_emp --> UC_LMS_VIEW
    actor_emp --> UC_LMS_PROG
    actor_emp --> UC_LMS_CERT
    actor_emp --> UC_SURV_RESP
    actor_emp --> UC_CAR_JOB
    actor_emp --> UC_CAR_MENTOR
    actor_emp --> UC_CAR_PLAN
    actor_emp --> UC_AI_CHAT
    actor_emp --> UC_AI_RAG

    actor_man --> UC_CAR_GOAL
    actor_man --> UC_SURV_ANALYT

    actor_hr --> UC_LMS_MANAGE
    actor_hr --> UC_SURV_CREATE

    actor_admin --> UC_ADM_DEP
    actor_admin --> UC_ADM_LOGS
    actor_admin --> UC_ADM_AI
```

---

### 3. Diagrammes de Séquence Système

#### 3.1 Séquence d'Authentification Sécurisée (JWT)

```mermaid
sequenceDiagram
    autonumber
    actor User as Utilisateur
    participant SPA as Client Web React
    participant API as Express API Router
    participant Auth as AuthController / Service
    participant DB as PostgreSQL (Prisma)

    User->>SPA: Saisit email et mot de passe
    SPA->>API: POST /api/auth/login { email, password }
    Note over API: RateLimiter (Strict: max 30 req/15min)
    API->>Auth: login(credentials)
    Auth->>DB: prisma.user.findUnique({ email })
    DB-->>Auth: Enregistrement User + PasswordHash + Role
    Auth->>Auth: bcrypt.compare(password, passwordHash)
    alt Mot de passe invalide
        Auth-->>SPA: 401 Unauthorized ("Invalid credentials")
        SPA-->>User: Notification d'erreur
    else Authentification Réussie
        Auth->>Auth: jwt.sign({ userId, role, employeeId }, JWT_SECRET, { expiresIn: '7d' })
        Auth->>DB: prisma.auditLog.create({ action: "LOGIN", userId })
        Auth-->>SPA: 200 OK { token, user, employee }
        SPA->>SPA: Stocke token (localStorage) & met à jour AuthContext
        SPA-->>User: Redirection vers /app (Dashboard par rôle)
    end
```

#### 3.2 Séquence Transactionnelle de Reconnaissance et Attribution Atomique des Points

```mermaid
sequenceDiagram
    autonumber
    actor Sender as Collaborateur Émetteur
    participant SPA as Client Web React
    participant API as Express API Router
    participant RecCtrl as RecognitionController
    participant PtsSvc as RecognitionPointsService
    participant DB as PostgreSQL (Prisma Client)

    Sender->>SPA: Rédige reconnaissance (Destinataire, Badge, Message, Catégorie)
    SPA->>API: POST /api/recognitions (Bearer JWT)
    API->>RecCtrl: createRecognition(req.body)
    RecCtrl->>DB: prisma.$transaction(async (tx) => ...)
    activate DB
    DB->>DB: tx.recognition.create({ badge, category, message, fromId, toId })
    DB->>PtsSvc: awardRecognitionPoints(tx, rec.id, fromId, toId)
    PtsSvc->>DB: tx.employeePointTransaction.create({ employeeId: toId, recognitionId: rec.id, points: 15, reason: "RECOGNITION_RECEIVED" })
    PtsSvc->>DB: tx.employeePoints.upsert({ where: { employeeId: toId }, update: { totalPoints: { increment: 15 } } })
    PtsSvc->>DB: tx.employeeBadge.findUnique({ employeeId, badgeType })
    opt Badge non encore acquis et palier atteint
        PtsSvc->>DB: tx.employeeBadge.create({ employeeId: toId, badgeType: badge })
    end
    DB-->>RecCtrl: Transaction validée (Commit)
    deactivate DB
    RecCtrl-->>SPA: 201 Created { recognition, awardedPoints: 15 }
    SPA-->>Sender: Affichage Toast de succès et rafraîchissement du flux
```

#### 3.3 Séquence d'Interrogation IA avec RAG et Routage d'Intention

```mermaid
sequenceDiagram
    autonumber
    actor Colleague as Collaborateur
    participant SPA as Client Web React
    participant API as Express API Router
    participant AISys as AiSystemController
    participant DB as PostgreSQL (Prisma)
    participant OpenAI as OpenAI LLM / Heuristic Engine

    Colleague->>SPA: Pose une question RH ("Quelle est la politique de congés payés ?")
    SPA->>API: POST /api/ai/query { prompt, action: "chat", conversationId }
    API->>AISys: executeAiQuery()
    AISys->>DB: Récupère profil collaborateur (Employé, Département, Compétences)
    AISys->>DB: RAG Search: prisma.knowledgeDocument.findMany({ category: "HR_POLICY", isPublished: true })
    DB-->>AISys: Documents de gouvernance pertinents
    alt Clé OPENAI_API_KEY disponible
        AISys->>OpenAI: POST /v1/chat/completions (Prompt système hôtelier + Documents RAG + Contexte)
        OpenAI-->>AISys: Réponse formatée 5 étoiles luxe
    else Moteur Heuristique Expert Local
        AISys->>AISys: Génère réponse certifiée basée sur les SOPs Story Connect
    end
    AISys->>DB: prisma.aiAnalyticsLog.create({ action, prompt, agent: "HRAssistant", intent: "HR_POLICY_GUIDANCE", responseTimeMs })
    AISys->>DB: prisma.chatMessage.createMany([UserMessage, AiMessage])
    AISys-->>SPA: 200 OK { answer, agent: "HRAssistant", confidence: 0.96, sources: [...] }
    SPA-->>Colleague: Rendu Markdown avec citations et badges de confiance
```

---

### 4. Diagramme de Classes Métier et d'Analyse

```mermaid
classDiagram
    class User {
        +String id
        +String email
        +String passwordHash
        +String role
        +String employeeId
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Department {
        +String id
        +String name
        +String code
        +DateTime createdAt
    }

    class Employee {
        +String id
        +String name
        +String email
        +String title
        +String location
        +String avatar
        +Int satisfaction
        +Int trainingCompletion
        +Int recognitionScore
        +String status
        +String departmentId
        +String managerId
    }

    class Recognition {
        +String id
        +String badge
        +String category
        +String message
        +Int reactions
        +String fromId
        +String toId
        +DateTime createdAt
    }

    class EmployeePoints {
        +String id
        +String employeeId
        +Int totalPoints
        +DateTime updatedAt
    }

    class EmployeePointTransaction {
        +String id
        +String employeeId
        +String recognitionId
        +Int points
        +String reason
        +DateTime createdAt
    }

    class Course {
        +String id
        +String title
        +String category
        +String duration
        +String level
        +String status
    }

    class Enrollment {
        +String id
        +Int progress
        +Boolean completed
        +String employeeId
        +String courseId
    }

    class Certificate {
        +String id
        +String title
        +DateTime issuedAt
        +String certificateUrl
        +String employeeId
        +String courseId
    }

    class Survey {
        +String id
        +String title
        +String type
        +Boolean anonymous
        +String status
        +DateTime closesAt
    }

    class SurveyResponse {
        +String id
        +String answers
        +Int rating
        +String comment
        +String surveyId
        +String employeeId
    }

    class InternalJob {
        +String id
        +String title
        +String department
        +String city
        +String status
    }

    class InternalApplication {
        +String id
        +String employeeId
        +String jobId
        +String status
    }

    class KnowledgeDocument {
        +String id
        +String title
        +String category
        +String content
        +Boolean isPublished
    }

    User "1" -- "1" Employee : est lié à
    Department "1" -- "0..*" Employee : regroupe
    Employee "1" -- "0..*" Employee : encadre (manager)
    Employee "1" -- "0..*" Recognition : émet
    Employee "1" -- "0..*" Recognition : reçoit
    Employee "1" -- "1" EmployeePoints : détient
    EmployeePoints "1" -- "0..*" EmployeePointTransaction : enregistre
    Recognition "1" -- "0..1" EmployeePointTransaction : génère
    Employee "1" -- "0..*" Enrollment : participe
    Course "1" -- "0..*" Enrollment : est suivi via
    Enrollment "1" -- "0..1" Certificate : débouche sur
    Employee "1" -- "0..*" SurveyResponse : soumet
    Survey "1" -- "0..*" SurveyResponse : collecte
    Employee "1" -- "0..*" InternalApplication : postule
    InternalJob "1" -- "0..*" InternalApplication : reçoit
    User "1" -- "0..*" KnowledgeDocument : rédige
```

---

### 5. Modèle Conceptuel de Données (MCD Merise)

```
+------------------+                    +------------------+
|    DEPARTMENT    | 1,N            1,1 |     EMPLOYEE     |
+------------------+--------------------+------------------+
| id (PK)          |     Appartenir     | id (PK)          |
| name             |                    | name             |
| code             |                    | email            |
+------------------+                    | title            |
                                        | satisfaction     |
                                        | departmentId(FK) |
                                        +--------+---------+
                                                 | 1,1
                                                 |
                                                 | Posséder
                                                 |
                                                 | 1,1
                                        +--------+---------+
                                        |       USER       |
                                        +------------------+
                                        | id (PK)          |
                                        | email            |
                                        | passwordHash     |
                                        | role             |
                                        | employeeId (FK)  |
                                        +------------------+

   +-------------------+                +--------------------+
   |    RECOGNITION    | 1,1        0,N |      EMPLOYEE      |
   +-------------------+----------------+--------------------+
   | id (PK)           |    Recevoir    | id (PK)            |
   | badge             |    (toId)      +--------------------+
   | category          |
   | message           | 1,1        0,N |      EMPLOYEE      |
   | fromId (FK)       +----------------+--------------------+
   | toId (FK)         |    Émettre     | id (PK)            |
   +---------+---------+    (fromId)    +--------------------+
             | 1,1
             | Générer
             | 0,1
   +---------+------------------+
   | EMPLOYEE_POINT_TRANSACTION |
   +----------------------------+
   | id (PK)                    |
   | points                     |
   | reason                     |
   | employeeId (FK)            |
   | recognitionId (FK)         |
   +----------------------------+

   +-------------------+                +--------------------+
   |      COURSE       | 1,N        0,N |      EMPLOYEE      |
   +-------------------+----------------+--------------------+
   | id (PK)           |   S'inscrire   | id (PK)            |
   | title             |  (ENROLLMENT)  +--------------------+
   | duration          |   progress     |
   | level             |   completed    |
   +-------------------+----------------+
```

---

### 6. Modèle Logique de Données (MLD Relationnel)

1. **User** (<ins>id</ins>, email, passwordHash, role, #employeeId, createdAt, updatedAt)
2. **Department** (<ins>id</ins>, name, code, createdAt)
3. **Employee** (<ins>id</ins>, name, email, title, location, avatar, phone, biography, satisfaction, trainingCompletion, recognitionScore, careerGoal, startDate, status, risk, #departmentId, #managerId, createdAt, updatedAt)
4. **Skill** (<ins>id</ins>, name, #employeeId)
5. **News** (<ins>id</ins>, title, category, excerpt, body, image, pinned, likes, #authorId, createdAt, updatedAt)
6. **Recognition** (<ins>id</ins>, badge, category, message, reactions, #fromId, #toId, createdAt)
7. **EmployeePoints** (<ins>id</ins>, #employeeId, totalPoints, createdAt, updatedAt)
8. **EmployeePointTransaction** (<ins>id</ins>, #employeeId, #recognitionId, points, reason, createdAt)
9. **EmployeeBadge** (<ins>id</ins>, #employeeId, badgeType, awardedAt)
10. **Post** (<ins>id</ins>, title, content, scope, targetDepartment, status, pinned, type, recognitionBadge, recognitionToId, #authorId, createdAt, updatedAt)
11. **Announcement** (<ins>id</ins>, title, content, summary, priority, scope, targetDepartment, pinned, expiresAt, status, #authorId, createdAt, updatedAt)
12. **Course** (<ins>id</ins>, title, description, category, duration, level, instructor, status, ratingSum, ratingCount, createdAt, updatedAt)
13. **Lesson** (<ins>id</ins>, title, type, url, #courseId, order)
14. **Enrollment** (<ins>id</ins>, progress, completed, enrolledAt, #employeeId, #courseId, updatedAt)
15. **Certificate** (<ins>id</ins>, title, issuedAt, certificateUrl, #employeeId, #courseId)
16. **QuizQuestion** (<ins>id</ins>, prompt, options, answer, #courseId)
17. **QuizAttempt** (<ins>id</ins>, score, answers, #employeeId, #courseId, createdAt)
18. **Survey** (<ins>id</ins>, title, description, type, anonymous, status, targetDepartment, #createdById, closesAt, createdAt)
19. **SurveyQuestion** (<ins>id</ins>, prompt, type, options, #surveyId)
20. **SurveyResponse** (<ins>id</ins>, answers, rating, comment, status, respondentKey, #surveyId, #employeeId, createdAt)
21. **InternalJob** (<ins>id</ins>, title, department, city, propertyName, description, requirements, preferredSkills, salaryRange, employmentType, relocationSupported, imageUrl, status, #createdById, createdAt, updatedAt)
22. **InternalApplication** (<ins>id</ins>, #employeeId, #jobId, status, managerNotes, hrNotes, appliedAt, updatedAt)
23. **CareerRecommendation** (<ins>id</ins>, #employeeId, #jobId, matchScore, missingSkills, generatedAt)
24. **CareerMilestone** (<ins>id</ins>, #employeeId, quarter, title, subtitle, type, progress, category, order, completedAt, targetDate, #createdById, createdAt, updatedAt)
25. **CareerDevelopmentPlan** (<ins>id</ins>, #employeeId, targetRole, targetQuarter, targetDate, currentFocusTitle, currentFocusCategory, readinessScore, estimatedPromotion, managerNotes, hrNotes, createdAt, updatedAt)
26. **MentorProfile** (<ins>id</ins>, #employeeId, bio, expertiseAreas, department, yearsExperience, availability, maxMentees, active, createdAt, updatedAt)
27. **MentorshipRequest** (<ins>id</ins>, #employeeId, #mentorId, status, message, createdAt, updatedAt)
28. **MentorshipSession** (<ins>id</ins>, #mentorId, #employeeId, scheduledAt, duration, notes, status, createdAt, updatedAt)
29. **MentorshipGoal** (<ins>id</ins>, #mentorshipSessionId, title, progress, targetDate, completedAt, createdAt, updatedAt)
30. **MentorshipFeedback** (<ins>id</ins>, #mentorshipSessionId, rating, feedback, createdAt, updatedAt)
31. **KnowledgeDocument** (<ins>id</ins>, title, category, content, summary, tags, fileUrl, isPublished, viewsCount, #authorId, createdAt, updatedAt)
32. **AiSettings** (<ins>id</ins>, enabled, model, ragEnabled, temperature, intentThreshold, maxTokens, allowedRoles, updatedAt)
33. **AiAnalyticsLog** (<ins>id</ins>, userId, userRole, action, prompt, agent, intent, confidence, responseTimeMs, createdAt)
34. **Conversation** (<ins>id</ins>, title, #userId, createdAt, updatedAt)
35. **ChatMessage** (<ins>id</ins>, role, content, agent, intent, confidence, responseTimeMs, sources, #conversationId, createdAt)
36. **Notification** (<ins>id</ins>, #userId, type, title, body, link, read, createdAt)
37. **FileUpload** (<ins>id</ins>, #userId, fileName, fileType, fileUrl, size, createdAt)
38. **AuditLog** (<ins>id</ins>, action, resource, details, ipAddress, #userId, createdAt)
39. **PerformanceReview** (<ins>id</ins>, cycleName, status, selfScore, selfAssessment, managerScore, managerFeedback, finalScore, #employeeId, #reviewerId, reviewedAt, createdAt, updatedAt)
40. **Goal** (<ins>id</ins>, title, description, dueDate, status, progress, category, department, #employeeId, createdAt, updatedAt)
41. **CareerPath** (<ins>id</ins>, department, level, title, nextTitle, requiredMonths, coreSkills, salaryRange, createdAt)
42. **Competency** (<ins>id</ins>, name, category, level, description, department, createdAt)
43. **Promotion** (<ins>id</ins>, fromTitle, toTitle, status, notes, #nominatorId, #employeeId, createdAt, updatedAt)

---

### 7. Architecture Technique et Déploiement

```mermaid
flowchart TB
    subgraph Client Tier - SPA React
        UI["Navigateur Web (Bureau / Tablette / Mobile)"]
        SPA["React 19 + TypeScript + Vite + Tailwind CSS v4"]
        ROUTER["React Router v7 + RoleGuards"]
        QUERY["TanStack React Query (Cache d'état & Sync)"]
        UI --> SPA
        SPA --> ROUTER
        ROUTER --> QUERY
    end

    subgraph CDN & Static Hosting
        VERCEL["Plateforme Vercel (Edge CDN & HTTPS)"]
        VERCEL -.->|Sert bundle statique| SPA
    end

    subgraph Application Tier - Node.js Express API
        RENDER["Plateforme Render (Web Service Node.js)"]
        EXPRESS["Serveur Express (TypeScript / tsx)"]
        HELMET["Sécurité Helmet & CORS Policy"]
        RATELIMIT["Rate Limiter Multiniveau (Auth 30/15m, API 1000/15m)"]
        JWT_MW["Middleware Authenticate (JWT Verify)"]
        RBAC_MW["Middleware Authorize (Role Checks)"]
        ZOD_MW["Middleware Validate (Zod Schema)"]
        CTRLS["Contrôleurs Métier (Module, Recognition, LMS, Career, AI)"]
        PRISMA["Prisma ORM Client v6.0.1"]

        RENDER --> EXPRESS
        EXPRESS --> HELMET --> RATELIMIT --> JWT_MW --> RBAC_MW --> ZOD_MW --> CTRLS --> PRISMA
    end

    subgraph Database Tier - PostgreSQL 16
        SUPABASE["PostgreSQL Managé (Supabase / Render PG)"]
        TABLES[("53 Tables Relationnelles + Index B-Tree")]
        SUPABASE --> TABLES
    end

    subgraph AI Microservice & Vector Engine
        FASTAPI["FastAPI Python Microservice"]
        CHROMA[("ChromaDB Vector Store (RAG Embeddings)")]
        OLLAMA["Moteur Local LLM (Mistral-7B via Ollama)"]
        OPENAI_API["OpenAI API (gpt-4o-mini Cloud Fallback)"]

        FASTAPI --> CHROMA
        FASTAPI --> OLLAMA
    end

    QUERY -->|"HTTPS / REST API JSON (Bearer Token)"| EXPRESS
    PRISMA -->|"Connexion TCP Pool (Port 5432)"| SUPABASE
    CTRLS -->|"Appels RAG / NLP Intention"| FASTAPI
    CTRLS -->|"Requêtes LLM Externes"| OPENAI_API
```
