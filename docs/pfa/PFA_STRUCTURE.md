# Structure Détaillée du Rapport de Projet de Fin d'Année (PFA)
## Projet : Story Connect — Plateforme Entreprise d'Expérience Employé pour l'Hôtellerie de Luxe

---

### Vue d'ensemble de l'Architecture Documentaire

| Document | Rôle & Contenu |
|---|---|
| `docs/pfa/Story_Connect_PFA_Report.md` | **Rapport Complet PFA** (12 Chapitres, Introduction Générale, Conclusion, Annexes, Page de garde, Résumé/Abstract). |
| `docs/pfa/PFA_STRUCTURE.md` | **Plan et matrice de traçabilité académique** du mémoire PFA. |
| `docs/pfa/DIAGRAMS.md` | **Spécifications complètes et diagrammes Mermaid** (Contexte, Use Cases, Séquences, Classes, MCD Merise, MLD, Architecture Déploiement). |
| `docs/pfa/DATABASE_DOCUMENTATION.md` | **Dictionnaire de données intégral et modélisation relationnelle** des 53 entités Prisma PostgreSQL. |
| `docs/pfa/API_DOCUMENTATION.md` | **Catalogue complet des endpoints REST** du backend Node.js/Express et du microservice IA FastAPI. |
| `docs/pfa/TEST_RESULTS.md` | **Rapports d'exécution des tests réels**, typechecks TypeScript, validations de schéma Prisma et audits transactionnels. |
| `docs/pfa/REFERENCES.md` | **Bibliographie et références techniques officielles**. |

---

### Plan Général du Rapport PFA

* **PAGE DE GARDE**
* **DÉDICACES & REMERCIEMENTS**
* **RÉSUMÉ (Français)**
* **ABSTRACT (English)**
* **TABLE DES MATIÈRES**
* **LISTE DES FIGURES**
* **LISTE DES TABLEAUX**
* **LISTE DES ABRÉVIATIONS ET ACRONYMES**
* **INTRODUCTION GÉNÉRALE**

---

#### CHAPITRE 1 — CONTEXTE GÉNÉRAL DU PROJET
* 1.1 Introduction
* 1.2 Présentation du secteur de l'hôtellerie de luxe
* 1.3 Problématique et défis de l'engagement collaborateur
* 1.4 Étude de l'existant et limites des outils traditionnels
* 1.5 Analyse comparative des solutions du marché
* 1.6 Critique de l'existant
* 1.7 Solution proposée : Story Connect
* 1.8 Objectifs du projet (Généraux, Fonctionnels, Techniques, Intelligence Artificielle)
* 1.9 Méthodologie de développement
* 1.10 Conclusion du chapitre

#### CHAPITRE 2 — ANALYSE ET SPÉCIFICATION DES BESOINS
* 2.1 Introduction
* 2.2 Identification et caractérisation des acteurs
* 2.3 Spécification détaillée des besoins fonctionnels (par module)
* 2.4 Spécification des besoins non fonctionnels (Sécurité, Performance, Disponibilité, Maintenabilité, Utilisabilité)
* 2.5 Règles de gestion métier (Authentification, RBAC, Points de reconnaissance, Formations, Enquêtes, Mobilité)
* 2.6 Matrice de traçabilité Acteurs / Fonctionnalités
* 2.7 Conclusion du chapitre

#### CHAPITRE 3 — ANALYSE ET MODÉLISATION DU SYSTÈME
* 3.1 Introduction
* 3.2 Diagramme de contexte dynamique
* 3.3 Modélisation des cas d'utilisation (Diagrammes et fiches descriptives détaillées)
* 3.4 Diagrammes de séquence système (Flux critiques d'authentification, reconnaissance transactionnelle, LMS, enquêtes, IA)
* 3.5 Diagramme de classes métier
* 3.6 Modèle Conceptuel des Données (MCD Merise)
* 3.7 Modèle Logique des Données (MLD Relationnel)
* 3.8 Synthèse du dictionnaire de données (53 entités)
* 3.9 Conclusion du chapitre

#### CHAPITRE 4 — ARCHITECTURE ET CONCEPTION TECHNIQUE
* 4.1 Introduction
* 4.2 Architecture logicielle globale 3-Tiers / Micro-services
* 4.3 Architecture Frontend (React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query)
* 4.4 Architecture Backend (Node.js, Express, Middleware Pipeline, Zod, Services, Repositories)
* 4.5 Architecture Base de Données (PostgreSQL 16, Prisma ORM, Migrations managées)
* 4.6 Architecture de l'Intelligence Artificielle (Moteur hybride : FastAPI / Ollama / Mistral-7B / ChromaDB RAG & Contrôleur Express gpt-4o-mini / Heuristiques)
* 4.7 Architecture de Sécurité (JWT, Bcrypt, RBAC, Rate Limiting multiniveau, Helmet, Validation Zod, Prévention IDOR)
* 4.8 Architecture d'Hébergement et Déploiement (Vercel, Render, Supabase / Conteneurisation Docker)
* 4.9 Conclusion du chapitre

#### CHAPITRE 5 — CONCEPTION DES INTERFACES UTILISATEUR
* 5.1 Charte graphique et identité visuelle hôtelière (Palette Gold `#C9A227`, Typographie Inter, Composants d'excellence)
* 5.2 Expérience d'accueil (Landing Page & Onboarding)
* 5.3 Module d'Authentification et Gestion d'Accès
* 5.4 Tableaux de bord personnalisés par rôle (Collaborateur, Manager, RH, Administrateur)
* 5.5 Annuaire et Profil Employé
* 5.6 Académie & Formation Continue (LMS)
* 5.7 Système de Reconnaissance et Gamification
* 5.8 Sondages & Voix du Collaborateur (Pulse Surveys)
* 5.9 Mobilité Interne, Gestion de Carrière et Mentorat
* 5.10 Assistant Virtuel IA & Base de Connaissances
* 5.11 Administration Système et Journaux d'Audit
* 5.12 Responsive Design et Ergonomie Multi-écrans

#### CHAPITRE 6 — IMPLÉMENTATION ET DÉVELOPPEMENT
* 6.1 Introduction et structuration du monorepo npm workspaces
* 6.2 Implémentation du Frontend Client
* 6.3 Implémentation de l'API Backend Express
* 6.4 Implémentation de l'Authentification et du Middleware RBAC
* 6.5 Implémentation du Répertoire Employés et Profils
* 6.6 Implémentation du Moteur de Reconnaissance Transactionnel et Points
* 6.7 Implémentation du Système LMS et Certifications
* 6.8 Implémentation du Module d'Enquêtes et Analytics de Sentiment
* 6.9 Implémentation de la Mobilité Interne et du Mentorat
* 6.10 Implémentation du Système de Notifications et Téléversements
* 6.11 Gestion globale des erreurs et journalisation d'audit
* 6.12 Conclusion du chapitre

#### CHAPITRE 7 — MOTEUR D'INTELLIGENCE ARTIFICIELLE ET RAG
* 7.1 Introduction et motivation de l'IA dans l'hôtellerie de luxe
* 7.2 Architecture globale du sous-système IA
* 7.3 Classification d'intentions et Routage multi-agents
* 7.4 Agents spécialisés implémentés (StoryAssistant, HRAssistant, TrainingAdvisor, CareerAdvisor, SurveyInsights, CommunicationAdvisor)
* 7.5 Pipeline RAG (Retrieval-Augmented Generation) et Vector Store ChromaDB
* 7.6 Microservice Python FastAPI et intégration LLM locale (Ollama / Mistral-7B)
* 7.7 Intégration LLM Cloud de secours (OpenAI gpt-4o-mini) et Moteur Heuristique Expert
* 7.8 Journalisation analytique et gouvernance IA
* 7.9 Sécurité de l'IA (Filtrage de prompts, protection des données sensibles, isolation des contextes)
* 7.10 Limites et perspectives de l'IA
* 7.11 Conclusion du chapitre

#### CHAPITRE 8 — SÉCURITÉ APPLICATIVE ET CONFORMITÉ
* 8.1 Introduction
* 8.2 Modèle d'authentification par jeton JWT
* 8.3 Hachage cryptographique des mots de passe (Bcrypt)
* 8.4 Contrôle d'accès basé sur les rôles (RBAC) et prévention IDOR/BOLA
* 8.5 Validation stricte des flux entrants (Zod)
* 8.6 Protection des en-têtes HTTP (Helmet) et politique CORS
* 8.7 Stratégie de Rate Limiting multiniveau (Auth vs API standard)
* 8.8 Sécurisation du stockage et téléversement de fichiers
* 8.9 Prévention des injections SQL via requêtes préparées Prisma
* 8.10 Journalisation d'audit immuable
* 8.11 Analyse résiduelle des vulnérabilités et recommandations OWASP
* 8.12 Conclusion du chapitre

#### CHAPITRE 9 — TESTS, AUDITS ET VALIDATION EXPÉRIMENTALE
* 9.1 Stratégie globale de test et d'assurance qualité
* 9.2 Validation statique des types (TypeScript Compiler)
* 9.3 Validation d'intégrité du schéma relationnel (Prisma Engine)
* 9.4 Tests et audits runtime du moteur transactionnel de reconnaissance
* 9.5 Tests de sécurité et d'isolation des tableaux de bord managers
* 9.6 Compilation et optimisation du bundle de production (Vite)
* 9.7 Matrice de traçabilité et validation des exigences
* 9.8 Limites de la couverture de tests
* 9.9 Conclusion du chapitre

#### CHAPITRE 10 — DÉPLOIEMENT, INFRASTRUCTURE ET EXPLOITATION
* 10.1 Introduction
* 10.2 Environnement de développement et conteneurisation Docker
* 10.3 Architecture de base de données PostgreSQL managée (Supabase / Render)
* 10.4 Déploiement Backend Node.js / Express (Render)
* 10.5 Déploiement Frontend SPA React (Vercel)
* 10.6 Gestion des variables d'environnement et secrets
* 10.7 Stratégie de migration de schéma en production (`prisma migrate deploy`)
* 10.8 Bootstrap initial de production sans données factices (`seed.prod.ts`)
* 10.9 Probes de santé et de disponibilité (`/health` et `/health/ready`)
* 10.10 Sauvegarde automatisée et plan de reprise d'activité (PRA / Scripts POSIX)
* 10.11 Contraintes des hébergements gratuits (Free-tier) et remédiations
* 10.12 Conclusion du chapitre

#### CHAPITRE 11 — ANALYSE CRITIQUE ET LIMITES DU SYSTÈME
* 11.1 Limites architecturales et passage à l'échelle
* 11.2 Limites de la persistance en mémoire (Rate Limiting)
* 11.3 Limites de la synchronisation temps réel (absence de WebSockets natifs)
* 11.4 Limites du modèle de traitement IA et latence
* 11.5 Limites de la couverture de tests automatisés (E2E)
* 11.6 Synthèse des dettes techniques identifiées

#### CHAPITRE 12 — PERSPECTIVES ET ÉVOLUTIONS FUTURES
* 12.1 Architecture microservices découplée et files de messages (RabbitMQ / Kafka)
* 12.2 Implémentation temps réel avec Socket.io / WebSockets
* 12.3 Intégration SSO Entreprise (SAML 2.0 / OpenID Connect)
* 12.4 Application mobile native (React Native)
* 12.5 Moteur de RAG multi-documents avancé avec vectorisation hybride
* 12.6 Analytics prédictifs d'attrition des talents (Machine Learning RH)

---

* **CONCLUSION GÉNÉRALE**
* **BIBLIOGRAPHIE ET RÉFÉRENCES**
* **ANNEXES (Arborescence, Schéma Prisma, Catalogue API, Variables d'environnement, Scripts)**
