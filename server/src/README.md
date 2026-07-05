# Server Architecture

Story Connect backend follows a Clean Architecture layout.

- controllers: HTTP adapters only. No business rules.
- services: application use cases and business workflows.
- repositories: data access contracts and implementations.
- validators: Zod schemas for request validation.
- middlewares: Express cross-cutting concerns.
- database: Prisma client and database adapters.
- events: application domain events.
- jobs: scheduled/background jobs.
- socket: real-time gateway abstraction.
- emails: email provider abstraction and templates.
- storage: file storage provider abstraction.
- notifications: notification domain types and orchestration.
- types/interfaces/utils: shared backend contracts.

Module 1 is structure only. Database schema and production auth are implemented in the next modules.
