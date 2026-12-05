# The AI service owns the legacy SQLAlchemy schema in its own migration history.
# Provision a target explicitly before application startup:
#   DATABASE_URL=postgresql+asyncpg://... alembic -c alembic.ini upgrade head
# Application startup is read-only and fails clearly if any declared table is missing.
