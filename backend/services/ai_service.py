"""Server-side AI Study Assistant integration (Gemini & OpenAI-compatible APIs)."""

import os
from typing import Any, Dict, List

import requests

STUDY_MODES = {
    "ask": {
        "label": "Ask Academic Doubt",
        "instruction": "Answer the student's academic question clearly, accurately, and at their exact class level.",
    },
    "simple_explain": {
        "label": "Simple Explanation",
        "instruction": "Explain this topic in very simple, beginner-friendly terms using clear everyday examples and analogies.",
    },
    "notes": {
        "label": "Generate Notes",
        "instruction": "Generate structured, exam-ready study notes with clear headings, bullet points, key definitions, and formulas if applicable.",
    },
    "summary": {
        "label": "Chapter Summary",
        "instruction": "Provide a concise, well-organized chapter or lesson summary highlighting core concepts and key takeaways.",
    },
    "practice_questions": {
        "label": "Practice Questions",
        "instruction": "Create 5 practice questions ranging from basic to challenging on this topic, followed by concise model answers.",
    },
    "quiz_gen": {
        "label": "Quiz Generator",
        "instruction": "Generate a 5-question multiple-choice quiz (options A–D) on this lesson, with an answer key and brief explanation at the end.",
    },
    "step_by_step": {
        "label": "Step-by-Step Solver",
        "instruction": "Solve the problem step-by-step, showing every intermediate step and explaining why each step is taken.",
    },
    "study_plan": {
        "label": "Study Plan",
        "instruction": "Create a realistic, balanced study plan with daily goals, revision blocks, and active recall tips.",
    },
}


class AIConfigurationError(RuntimeError):
    """Raised when no valid server-side AI API key is configured."""


class AIProviderError(RuntimeError):
    """Raised when the configured AI API returns an error or cannot be reached."""


def _is_usable_key(value: str) -> bool:
    cleaned = (value or "").strip()
    if not cleaned:
        return False
    lowered = cleaned.lower()
    return not (
        lowered.startswith("your-")
        or lowered.startswith("replace-")
        or lowered == "changeme"
    )


def get_ai_configuration() -> Dict[str, Any]:
    """Inspect server environment variables and report active AI API status without exposing secrets."""
    provider_pref = (os.environ.get("AI_PROVIDER") or "auto").strip().lower()
    gemini_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    openai_key = (os.environ.get("OPENAI_API_KEY") or "").strip()

    gemini_model = (os.environ.get("GEMINI_MODEL") or "gemini-2.5-flash").strip()
    openai_model = (os.environ.get("OPENAI_MODEL") or "gpt-4o-mini").strip()

    if provider_pref in ("gemini", "auto") and _is_usable_key(gemini_key):
        return {
            "configured": True,
            "provider": "gemini",
            "model": gemini_model,
            "message": f"Connected to Google Gemini ({gemini_model}).",
        }

    if provider_pref in ("openai", "auto") and _is_usable_key(openai_key):
        return {
            "configured": True,
            "provider": "openai",
            "model": openai_model,
            "message": f"Connected to OpenAI-compatible API ({openai_model}).",
        }

    return {
        "configured": False,
        "provider": None,
        "model": None,
        "message": (
            "AI API configuration required: set GEMINI_API_KEY or OPENAI_API_KEY in "
            "backend/.env and restart the Flask server."
        ),
    }


def build_tutor_system_prompt(profile: Dict[str, Any], context: Dict[str, str]) -> str:
    """Build a safe, age-appropriate, class/subject/lesson-aware tutoring prompt."""
    mode_key = context.get("mode") or "ask"
    mode_info = STUDY_MODES.get(mode_key, STUDY_MODES["ask"])

    class_level = context.get("class_level") or profile.get("current_class_or_year") or "Student"
    subject = context.get("subject") or "General Studies"
    lesson = context.get("lesson") or "General Topic"
    language = context.get("language") or profile.get("preferred_language") or "English"
    learning_group = profile.get("learning_group") or "Student"
    safety_note = (
        "This learner is under 18. Keep all language strictly age-appropriate, supportive, and focused on education."
        if profile.get("is_minor")
        else "Keep responses supportive, accurate, and strictly educational."
    )

    return (
        "You are the Smart Student Companion AI Study Assistant.\n"
        f"Student Group: {learning_group} | Class/Year: {class_level}\n"
        f"Subject: {subject} | Lesson/Chapter: {lesson}\n"
        f"Preferred Response Language: {language}\n"
        f"Task Mode ({mode_info['label']}): {mode_info['instruction']}\n"
        f"Safety & Integrity Guidelines: {safety_note} "
        "Do not ask for or store personal contact details (phone numbers, addresses, passwords). "
        "Encourage understanding rather than cheating. If a request is unrelated to safe learning or violates student safety, politely redirect to educational topics.\n"
        f"Always reply in {language} unless the student explicitly asks for bilingual terms."
    )


def _call_gemini(
    system_prompt: str,
    history_messages: List[Dict[str, str]],
    user_message: str,
    model: str,
) -> str:
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    contents = []
    for msg in history_messages[-10:]:
        role = "model" if msg["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": msg["content"]}]})
    contents.append({"role": "user", "parts": [{"text": user_message}]})

    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 1400,
        },
    }

    try:
        resp = requests.post(
            url,
            params={"key": api_key},
            json=payload,
            timeout=45,
        )
    except requests.RequestException as exc:
        raise AIProviderError(f"Could not reach Gemini API: {type(exc).__name__}") from exc

    if resp.status_code in (401, 403):
        raise AIProviderError(
            "Gemini API rejected the configured server API key. Please check GEMINI_API_KEY in backend/.env."
        )
    if resp.status_code == 429:
        raise AIProviderError("Gemini API rate limit or quota reached. Please try again shortly.")
    if not resp.ok:
        detail = ""
        try:
            detail = resp.json().get("error", {}).get("message", "")
        except ValueError:
            detail = ""
        raise AIProviderError(
            f"Gemini API error (HTTP {resp.status_code}){f': {detail}' if detail else '.'}"
        )

    data = resp.json()
    candidates = data.get("candidates") or []
    if not candidates:
        raise AIProviderError("Gemini API returned no response candidates.")

    parts = candidates[0].get("content", {}).get("parts") or []
    text = "\n".join(part.get("text", "") for part in parts if part.get("text")).strip()
    if not text:
        raise AIProviderError("Gemini API returned an empty response.")
    return text


def _call_openai(
    system_prompt: str,
    history_messages: List[Dict[str, str]],
    user_message: str,
    model: str,
) -> str:
    api_key = (os.environ.get("OPENAI_API_KEY") or "").strip()
    base_url = (os.environ.get("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    url = f"{base_url}/chat/completions"

    messages = [{"role": "system", "content": system_prompt}]
    for msg in history_messages[-10:]:
        role = "assistant" if msg["role"] == "assistant" else "user"
        messages.append({"role": role, "content": msg["content"]})
    messages.append({"role": "user", "content": user_message})

    try:
        resp = requests.post(
            url,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "messages": messages,
                "temperature": 0.4,
                "max_tokens": 1400,
            },
            timeout=45,
        )
    except requests.RequestException as exc:
        raise AIProviderError(f"Could not reach OpenAI API: {type(exc).__name__}") from exc

    if resp.status_code in (401, 403):
        raise AIProviderError(
            "OpenAI API rejected the configured server API key. Please check OPENAI_API_KEY in backend/.env."
        )
    if resp.status_code == 429:
        raise AIProviderError("OpenAI API rate limit or quota reached. Please try again shortly.")
    if not resp.ok:
        detail = ""
        try:
            detail = resp.json().get("error", {}).get("message", "")
        except ValueError:
            detail = ""
        raise AIProviderError(
            f"OpenAI API error (HTTP {resp.status_code}){f': {detail}' if detail else '.'}"
        )

    data = resp.json()
    choices = data.get("choices") or []
    if not choices:
        raise AIProviderError("OpenAI API returned no completion choices.")
    text = (choices[0].get("message", {}).get("content") or "").strip()
    if not text:
        raise AIProviderError("OpenAI API returned an empty response.")
    return text


def generate_ai_reply(
    profile: Dict[str, Any],
    context: Dict[str, str],
    history_messages: List[Dict[str, str]],
    user_message: str,
) -> Dict[str, str]:
    """Generate a real AI response using the configured backend provider."""
    config = get_ai_configuration()
    if not config["configured"]:
        raise AIConfigurationError(config["message"])

    system_prompt = build_tutor_system_prompt(profile, context)
    provider = config["provider"]
    model = config["model"]

    if provider == "gemini":
        reply_text = _call_gemini(system_prompt, history_messages, user_message, model)
    elif provider == "openai":
        reply_text = _call_openai(system_prompt, history_messages, user_message, model)
    else:
        raise AIConfigurationError("Unsupported AI provider configured.")

    return {
        "content": reply_text,
        "provider": provider,
        "model": model,
    }
