"""
utils/ai_summary.py
--------------------
Takes raw extracted/transcribed text and turns it into structured,
well-organized lecture notes using the Groq API (free tier, very fast).
"""

import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()  # reads the .env file and loads GROQ_API_KEY into the environment

_client = None

# Groq's free tier limits how many tokens can be processed per minute.
# Roughly 4 characters = 1 token, so we cap input text well under that limit
# to leave room for the prompt instructions and the AI's response.
MAX_INPUT_CHARS = 14000


def _get_client():
    """Creates the Groq client the first time it's needed."""
    global _client
    if _client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError(
                "GROQ_API_KEY not found. Make sure you created a .env file in the "
                "backend folder with a line like: GROQ_API_KEY=gsk_your_key_here"
            )
        _client = Groq(api_key=api_key)
    return _client


def _truncate(text: str, max_chars: int = MAX_INPUT_CHARS) -> str:
    """
    Trims very long text down to a safe size before sending it to the AI,
    so we don't hit the free tier's tokens-per-minute limit. Cuts at the
    nearest paragraph break where possible, so it doesn't chop mid-sentence.
    """
    if len(text) <= max_chars:
        return text

    cut = text[:max_chars]
    last_break = cut.rfind("\n\n")
    if last_break > max_chars * 0.5:
        cut = cut[:last_break]
    return cut + "\n\n[Note: the source material was long and has been trimmed to fit processing limits.]"


PROMPT_TEMPLATE = """You are an expert academic assistant. Convert the following raw lecture
transcript/text into clean, well-organized study notes.

Format your response using Markdown with:
- A short title at the top
- Clear section headings (##) based on the topics covered
- Bullet points for key concepts under each section
- **Bold** for important terms/definitions
- A short "Summary" section at the very end (2-3 sentences)

Keep it concise but complete - don't skip important details, but remove filler words,
repetition, and verbal fillers ("um", "so basically", etc.) from spoken transcripts.

CRITICAL RULE: Only use information that is explicitly present in the source text below.
Do NOT guess, invent, or expand abbreviations, acronyms, or names based on assumptions
(for example, if the text mentions "CTS" without explaining what it stands for, keep it
as "CTS" - do not guess it means something else). If something is unclear or ambiguous,
represent it exactly as written rather than filling in a guessed meaning.

Here is the raw text:
---
{raw_text}
---
"""


def generate_notes(raw_text: str) -> str:
    """
    Sends the raw text to Groq (Llama 3.1 model) and returns AI-generated,
    structured notes in Markdown format.
    """
    if not raw_text or not raw_text.strip():
        raise ValueError("Cannot generate notes from empty text.")

    client = _get_client()
    prompt = PROMPT_TEMPLATE.format(raw_text=_truncate(raw_text))

    completion = client.chat.completions.create(
        model="llama-3.1-8b-instant",  # fast, free-tier model on Groq
        messages=[
            {"role": "user", "content": prompt}
        ],
        temperature=0.3,
    )

    return completion.choices[0].message.content.strip()


FLASHCARD_PROMPT_TEMPLATE = """Based on the following lecture notes, create 8-12 flashcards
for studying. Each flashcard should have a clear, specific question on one side and a
concise answer on the other.

Respond with ONLY a valid JSON array, no other text, no markdown code fences. Format:
[{{"question": "...", "answer": "..."}}, {{"question": "...", "answer": "..."}}]

Lecture notes:
---
{notes}
---
"""


def generate_flashcards(notes: str) -> str:
    """Returns a JSON string: a list of {question, answer} flashcards."""
    if not notes or not notes.strip():
        raise ValueError("Cannot generate flashcards from empty notes.")

    client = _get_client()
    prompt = FLASHCARD_PROMPT_TEMPLATE.format(notes=_truncate(notes))

    completion = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.7,
    )

    return _clean_json_response(completion.choices[0].message.content)


QUIZ_PROMPT_TEMPLATE = """Based on the following lecture notes, create a 6-question
multiple-choice quiz to test understanding. Each question needs exactly 4 options,
with one correct answer. Vary the angle of the questions (definitions, comparisons,
examples, cause-and-effect) rather than just repeating the same phrasing.

Respond with ONLY a valid JSON array, no other text, no markdown code fences. Format:
[{{"question": "...", "options": ["A", "B", "C", "D"], "correct_index": 0}}]

Lecture notes:
---
{notes}
---
"""


def generate_quiz(notes: str) -> str:
    """Returns a JSON string: a list of multiple-choice quiz questions."""
    if not notes or not notes.strip():
        raise ValueError("Cannot generate a quiz from empty notes.")

    client = _get_client()
    prompt = QUIZ_PROMPT_TEMPLATE.format(notes=_truncate(notes))

    completion = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.7,
    )

    return _clean_json_response(completion.choices[0].message.content)


def _clean_json_response(text: str) -> str:
    """
    The AI sometimes wraps JSON in ```json ... ``` fences despite instructions.
    This strips those if present, so json.loads() works reliably.
    """
    text = text.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    return text.strip()