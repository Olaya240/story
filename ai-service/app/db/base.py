"""
db/base.py — SQLAlchemy Declarative Base.

All ORM models inherit from Base defined here.
The naming_convention ensures consistent constraint names across
all migrations and is required for Alembic autogenerate to work correctly.

Prisma/Node.js compatibility note:
  Table names are snake_case plural (users, employees, trainings).
  Column names are snake_case (first_name, created_at).
  Prisma maps these automatically when using @@map / @map directives,
  or when using the default PostgreSQL convention.
"""

from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

# Standard constraint naming convention for Alembic migrations
NAMING_CONVENTION: dict[str, str] = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """
    Shared declarative base for all SQLAlchemy ORM models.
    Import this in each model file and inherit from it.
    """
    metadata = MetaData(naming_convention=NAMING_CONVENTION)
