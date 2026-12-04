"""
services/intent_classifier.py — Weighted keyword-based Intent Classifier.

The IntentClassifier is the FIRST step in the chat pipeline.
It analyzes the user message and returns:
  - The most likely Intent label
  - A confidence score (0.0 – 1.0) reflecting how certain the classification is

Design principles:
  - No ML model required — fast, transparent, and zero latency
  - Weighted keywords: high-signal words score higher than general ones
  - Confidence is computed as the relative share of the winning intent's score
  - Easily replaceable with an ML classifier later without changing other layers

Confidence formula:
  confidence = winning_score / total_score_across_all_intents
  This gives a relative confidence — if one intent dominates, confidence is high.
"""

from app.models.chat_models import Intent
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


# ── Keyword Weight Constants ───────────────────────────────────────────────────

HIGH   = 3  # Strong domain signals — highly specific terms
MEDIUM = 2  # Moderate signals — context-dependent
LOW    = 1  # Weak signals — common words that lean towards an intent


# ── Intent Keyword Registry ────────────────────────────────────────────────────
# Structure: { Intent: [ (keyword, weight), ... ] }
# To add a new intent: add it to the Intent enum + add its entry here.

INTENT_KEYWORD_MAP: dict[str, list[tuple[str, int]]] = {

    Intent.HR_POLICY: [
        ("hr policy", HIGH), ("human resources policy", HIGH), ("company policy", HIGH),
        ("code of conduct", HIGH), ("compliance", HIGH), ("regulation", HIGH),
        ("employee handbook", HIGH), ("disciplinary", HIGH), ("termination policy", HIGH),
        ("annual leave", HIGH), ("sick leave", HIGH), ("paid leave", HIGH),
        ("working hours", HIGH), ("shift schedule", HIGH), ("meal break", HIGH),
        ("hr", MEDIUM), ("policy", MEDIUM), ("procedure", MEDIUM), ("rule", MEDIUM),
        ("benefits", MEDIUM), ("contract", MEDIUM), ("leave policy", MEDIUM),
        ("leave", MEDIUM), ("time off", MEDIUM), ("overtime", MEDIUM),
        ("work hours", LOW), ("office rules", LOW), ("company rules", LOW),
    ],

    Intent.TRAINING_RECOMMENDATION: [
        ("training program", HIGH), ("recommend training", HIGH), ("learning path", HIGH),
        ("upskill", HIGH), ("certification", HIGH), ("workshop", HIGH), ("course", HIGH),
        ("onboarding", HIGH), ("professional development", HIGH),
        ("training", MEDIUM), ("learn", MEDIUM), ("skill", MEDIUM), ("teach", MEDIUM),
        ("tutorial", MEDIUM), ("lesson", MEDIUM), ("educate", MEDIUM),
        ("improve", LOW), ("development", LOW), ("grow", LOW),
    ],

    Intent.CAREER_ADVICE: [
        ("career path", HIGH), ("career advice", HIGH), ("career development", HIGH),
        ("promotion", HIGH), ("job growth", HIGH), ("career goals", HIGH),
        ("next role", HIGH), ("career change", HIGH), ("career planning", HIGH),
        ("become a manager", HIGH), ("role progression", HIGH), ("career step", HIGH),
        ("career", MEDIUM), ("promotion", MEDIUM), ("advance", MEDIUM), ("grow professionally", MEDIUM),
        ("future", LOW), ("goal", LOW), ("ambition", LOW),
    ],

    Intent.SURVEY_ANALYSIS: [
        ("survey results", HIGH), ("survey analysis", HIGH), ("analyze survey", HIGH),
        ("questionnaire results", HIGH), ("employee survey", HIGH), ("sentiment analysis", HIGH),
        ("survey data", HIGH), ("pulse check", HIGH),
        ("survey", MEDIUM), ("feedback results", MEDIUM), ("responses", MEDIUM),
        ("data", LOW), ("analysis", LOW), ("results", LOW),
    ],

    Intent.PDF_SUMMARY: [
        ("summarize pdf", HIGH), ("pdf summary", HIGH), ("summarize document", HIGH),
        ("summarize this file", HIGH), ("document summary", HIGH), ("extract from pdf", HIGH),
        ("read this document", HIGH),
        ("pdf", MEDIUM), ("document", MEDIUM), ("summarize", MEDIUM), ("file", MEDIUM),
        ("text", LOW), ("extract", LOW), ("read", LOW),
    ],

    Intent.RECOGNITION: [
        ("recognize employee", HIGH), ("employee of the month", HIGH), ("award", HIGH),
        ("kudos", HIGH), ("shoutout", HIGH), ("celebrate achievement", HIGH),
        ("acknowledge", HIGH), ("appreciation", HIGH), ("outstanding performance", HIGH),
        ("recognition", MEDIUM), ("praise", MEDIUM), ("reward", MEDIUM), ("celebrate", MEDIUM),
        ("great job", LOW), ("well done", LOW), ("thank", LOW),
    ],

    Intent.ANNOUNCEMENT: [
        ("company announcement", HIGH), ("announce", HIGH), ("company update", HIGH),
        ("policy update", HIGH), ("new policy", HIGH), ("notice", HIGH),
        ("broadcast", HIGH), ("official message", HIGH), ("team update", HIGH),
        ("announcement", MEDIUM), ("news", MEDIUM), ("update", MEDIUM), ("inform", MEDIUM),
        ("share", LOW), ("notify", LOW), ("message", LOW),
    ],

    # GENERAL_CHAT intentionally has no keywords — it is the fallback.
    Intent.GENERAL_CHAT: [],
}


class IntentClassifier:
    """
    Classifies user messages into one of the supported Story Connect intents.

    Usage:
        classifier = IntentClassifier()
        intent, confidence = classifier.classify("Recommend training for a receptionist")
        # → ("TRAINING_RECOMMENDATION", 0.87)
    """

    def classify(self, message: str) -> tuple[str, float]:
        """
        Classify a user message and return the intent with a confidence score.

        Args:
            message: The raw user message (any case).

        Returns:
            A tuple of (intent_value: str, confidence: float).
            - intent_value matches an Intent enum value (e.g., "TRAINING_RECOMMENDATION")
            - confidence is between 0.0 and 1.0

        Algorithm:
            1. Score each intent by summing weights of matched keywords
            2. Pick the intent with the highest score
            3. Compute confidence as: winning_score / total_all_scores
            4. Fall back to GENERAL_CHAT with confidence 1.0 if no keywords matched
        """
        lowered = message.lower()

        # Score each intent
        scores: dict[str, int] = {
            intent: self._score_intent(lowered, keywords)
            for intent, keywords in INTENT_KEYWORD_MAP.items()
        }

        total_score = sum(scores.values())

        # No keywords matched at all → GENERAL_CHAT
        if total_score == 0:
            logger.debug("No keyword matches found — defaulting to GENERAL_CHAT (confidence=1.0)")
            return Intent.GENERAL_CHAT, 1.0

        # Pick the top-scoring intent
        winning_intent = max(scores, key=lambda k: scores[k])
        winning_score = scores[winning_intent]

        # Relative confidence: share of total keyword score
        confidence = round(winning_score / total_score, 2)

        logger.info(
            f"Intent classified: {winning_intent} "
            f"(score={winning_score}, confidence={confidence:.2f})"
        )
        logger.debug(f"All scores: { {k: v for k, v in scores.items() if v > 0} }")

        return winning_intent, confidence

    # ── Private Helpers ───────────────────────────────────────────────────────

    @staticmethod
    def _score_intent(lowered_message: str, keywords: list[tuple[str, int]]) -> int:
        """
        Sum the weights of all keywords found in the message for a single intent.

        Args:
            lowered_message: The user message in lowercase.
            keywords:        List of (keyword, weight) tuples for one intent.

        Returns:
            Total integer score for this intent.
        """
        return sum(
            weight
            for keyword, weight in keywords
            if keyword in lowered_message
        )
