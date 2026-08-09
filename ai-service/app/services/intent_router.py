"""
services/intent_router.py — DEPRECATED

This module has been replaced by the new modular architecture:

    app/services/ai_router.py          ← Central dispatch router
    app/services/handlers/             ← Isolated domain handlers
        base_handler.py
        policy_handler.py
        training_handler.py
        career_handler.py
        survey_handler.py
        recognition_handler.py
        announcement_handler.py
        pdf_handler.py
        general_handler.py
    app/dependencies.py                ← DI container wiring everything together

This file is kept only to preserve git history.
It is not imported anywhere and can be safely deleted.
"""

# This module is intentionally empty.
# See app/services/ai_router.py and app/services/handlers/ for the replacement.
