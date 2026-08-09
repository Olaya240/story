import sys
import os

sys.path.insert(0, os.path.abspath("."))

from app.dependencies import get_agent_registry, get_intent_classifier
from app.models.chat_models import Intent

def run_test():
    print("=== 1. Testing Agent Registry Selection ===")
    registry = get_agent_registry()
    agents = registry.list_agents()
    print("Registered Agents:", agents)
    assert len(agents) == 8, f"Expected 8 agents, got {len(agents)}"

    test_cases = [
        ("What is the leave policy?", Intent.HR_POLICY, "HRPolicyAgent"),
        ("Recommend training for receptionist", Intent.TRAINING_RECOMMENDATION, "TrainingRecommendationAgent"),
        ("How do I become a manager?", Intent.CAREER_ADVICE, "CareerAdvisorAgent"),
        ("Analyze employee survey results", Intent.SURVEY_ANALYSIS, "SurveyAnalyticsAgent"),
        ("Draft kudos for Sarah", Intent.RECOGNITION, "RecognitionGeneratorAgent"),
        ("Draft company announcement", Intent.ANNOUNCEMENT, "InternalAnnouncementAgent"),
        ("Summarize uploaded document PDF", Intent.PDF_SUMMARY, "DocumentAssistantAgent"),
        ("Hello, who are you?", Intent.GENERAL_CHAT, "GeneralAgent"),
    ]

    print("\n=== 2. Testing Intent -> Agent Selection ===")
    classifier = get_intent_classifier()
    for message, expected_intent, expected_agent_name in test_cases:
        intent, confidence = classifier.classify(message)
        agent = registry.select_agent(intent)
        print(f"Message: '{message[:35]}' -> Intent: {intent} -> Agent: {agent.name}")
        assert agent.name == expected_agent_name, f"Expected {expected_agent_name}, got {agent.name}"

    print("\n=== ALL MULTI-AGENT ROUTING TESTS PASSED ===")

if __name__ == "__main__":
    run_test()
