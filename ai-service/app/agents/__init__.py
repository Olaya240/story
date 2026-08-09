# agents package — Multi-Agent Architecture
from app.agents.base_agent import BaseAgent
from app.agents.hr_policy_agent import HRPolicyAgent
from app.agents.training_agent import TrainingRecommendationAgent
from app.agents.career_agent import CareerAdvisorAgent
from app.agents.survey_agent import SurveyAnalyticsAgent
from app.agents.recognition_agent import RecognitionGeneratorAgent
from app.agents.announcement_agent import InternalAnnouncementAgent
from app.agents.document_agent import DocumentAssistantAgent
from app.agents.general_agent import GeneralAgent
from app.agents.agent_registry import AgentRegistry

__all__ = [
    "BaseAgent",
    "HRPolicyAgent",
    "TrainingRecommendationAgent",
    "CareerAdvisorAgent",
    "SurveyAnalyticsAgent",
    "RecognitionGeneratorAgent",
    "InternalAnnouncementAgent",
    "DocumentAssistantAgent",
    "GeneralAgent",
    "AgentRegistry",
]
