# Frontend ↔ Backend integration audit

Audit date: 2026-08-15

This audit treats a feature as complete only when its interface is backed by a persistent API, request validation, error and loading states, and server-side role checks. A client-side role guard by itself is not sufficient.

## Now integrated

- Goals: persisted `Goal` records, list/create/update/delete endpoints, request validation, server-side visibility rules, and loading/error/empty states.
- Authentication and profile: login, registration, password flow, authenticated profile retrieval and protected profile updates.
- Employee directory: list, detail, create, update, and delete endpoints (requires role-hardening and form validation review).
- Core module reads: news, recognitions, courses, surveys, notifications, AI conversations, audit logs, and analytics have at least one server endpoint.

## Critical gaps found

### Client-side or sample data still displayed

- `shared/src/index.ts` exports static employees, news, recognitions, courses, surveys, activities, metrics, and analytics series. Several dashboard, profile, chart, and employee-detail components still import these arrays directly.
- Career has local role, mentor, application, and city data. Its create/delete/apply actions do not persist career opportunities or applications.
- Training has client-only enrollment state, fixed course ratings, and AI fallback copy. The database has `Enrollment`, but no enrollment endpoints are exposed.
- Surveys contain fixed sentiment-chart values and a client-only anonymous feedback submission. There is no survey-response endpoint.
- Dashboards include static KPIs/activity/chart series alongside API data. Dashboard aggregation needs role-scoped database queries and time-series records.
- Settings, role management, integrations, and parts of the admin screens store interaction state only in the browser or call endpoints that do not persist the presented resource.
- News edit/delete/comments, recognition reactions/comments, course edit/delete/lesson/quiz actions, and survey edit/delete/respond actions do not all have matching API operations.

### Missing persistence models and APIs

- Recruitment: candidate, vacancy, interview, stage/history, and onboarding handoff.
- Performance: review cycle, review, competency score, feedback, and manager acknowledgement.
- Career marketplace: opportunity, application, mentor relationship, and application status.
- Role administration: a persisted permission model and safe user-role assignment workflow.
- Integration settings: persisted provider connection state and audit trail; external provider calls must not be simulated.
- Notification preferences and security preferences.
- Knowledge-base sources and retrieval metadata for the AI workspace.

## Implementation order

1. Replace every direct `@story/shared` demo-array read in active application screens with typed API queries.
2. Complete CRUD and permission policies for existing persisted models: departments, employees, courses/lessons/enrollments, surveys/responses, news/comments, recognitions/reactions, notifications, and settings.
3. Add migrations and APIs for recruitment, performance, and career-marketplace records before restoring those routes to navigation.
4. Rebuild dashboard widgets and charts from server-side role-scoped aggregations, with empty states when the database has no history.
5. Add automated API permission tests and end-to-end tests for every mutation.

## Route policy

Routes for Recruitment and Performance were removed from the visible navigation because their former UI was presentation-only. They should return only after the model, API, permissions, and persisted workflows in this audit are implemented.
