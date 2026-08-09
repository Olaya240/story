# db/models package — SQLAlchemy ORM models
# Import all models here so that Base.metadata knows about all tables.
# Required for Alembic autogenerate and create_all() to work.

from app.db.models.user import User
from app.db.models.department import Department
from app.db.models.employee import Employee
from app.db.models.training import Training
from app.db.models.career_path import CareerPath
from app.db.models.hr_policy import HRPolicy
from app.db.models.survey import Survey, SurveyResponse
from app.db.models.certificate import Certificate

__all__ = [
    "User",
    "Department",
    "Employee",
    "Training",
    "CareerPath",
    "HRPolicy",
    "Survey",
    "SurveyResponse",
    "Certificate",
]
