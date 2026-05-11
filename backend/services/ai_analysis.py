"""AI services: extract CV text, run Claude Sonnet 4.5 compatibility analysis."""
import os
import io
import json
import logging
import re
from typing import Optional
from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger(__name__)


def extract_text_from_pdf(content: bytes) -> str:
    try:
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(content))
        return "\n".join((p.extract_text() or "") for p in reader.pages).strip()
    except Exception as e:
        logger.error(f"PDF extract failed: {e}")
        return ""


def extract_text_from_docx(content: bytes) -> str:
    try:
        from docx import Document
        doc = Document(io.BytesIO(content))
        return "\n".join(p.text for p in doc.paragraphs).strip()
    except Exception as e:
        logger.error(f"DOCX extract failed: {e}")
        return ""


def extract_cv_text(content: bytes, content_type: str, filename: str) -> str:
    name = (filename or "").lower()
    if content_type == "application/pdf" or name.endswith(".pdf"):
        return extract_text_from_pdf(content)
    if name.endswith(".docx") or "wordprocessingml" in (content_type or ""):
        return extract_text_from_docx(content)
    try:
        return content.decode("utf-8", errors="ignore")
    except Exception:
        return ""


SYSTEM_PROMPT = (
    "You are an expert technical recruiter and ATS (Applicant Tracking System) AI. "
    "Analyze how well a candidate's CV matches a job description. "
    "Be objective, concise, and base your analysis only on the provided text. "
    "Always respond with VALID JSON only, no markdown fences, no extra commentary."
)

USER_TEMPLATE = """Analyze the candidate-to-job fit.

=== JOB POSTING ===
Title: {job_title}
Company: {company}
Location: {location}
Type: {job_type}

Description:
{job_description}

Requirements:
{requirements}

=== CANDIDATE APPLICATION ===
Name: {applicant_name}
Experience (years): {experience_years}

Cover Letter:
{cover_letter}

CV / Resume Text:
{cv_text}

=== TASK ===
Return JSON with this exact schema:
{{
  "score": <integer 0-100, overall match>,
  "summary": "<2-3 sentence overall fit summary>",
  "strengths": ["<bullet>", "<bullet>", "..."],
  "gaps": ["<bullet>", "<bullet>", "..."],
  "skills_matched": ["<skill>", "..."],
  "skills_missing": ["<skill>", "..."],
  "recommendation": "<one of: Strong Match | Good Match | Possible Match | Not Recommended>"
}}
"""


def _parse_json(raw: str) -> dict:
    raw = raw.strip()
    # Strip code fences if any
    raw = re.sub(r"^```(?:json)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)
    # find first { ... last }
    start = raw.find("{")
    end = raw.rfind("}")
    if start != -1 and end != -1:
        raw = raw[start : end + 1]
    return json.loads(raw)


async def analyze_match(
    job: dict,
    application: dict,
    cv_text: str,
    session_id: str,
) -> dict:
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise RuntimeError("EMERGENT_LLM_KEY not configured")

    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=SYSTEM_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    prompt = USER_TEMPLATE.format(
        job_title=job.get("title", ""),
        company=job.get("company", ""),
        location=job.get("location", ""),
        job_type=job.get("type", ""),
        job_description=job.get("description", ""),
        requirements=job.get("requirements", ""),
        applicant_name=application.get("full_name", ""),
        experience_years=application.get("experience_years", 0),
        cover_letter=application.get("cover_letter", ""),
        cv_text=(cv_text or "(No CV text could be extracted)")[:12000],
    )

    response = await chat.send_message(UserMessage(text=prompt))
    try:
        data = _parse_json(response)
    except Exception as e:
        logger.error(f"AI JSON parse failed: {e}\nRaw: {response[:500]}")
        data = {
            "score": 0,
            "summary": "AI response could not be parsed. Please retry.",
            "strengths": [],
            "gaps": [],
            "skills_matched": [],
            "skills_missing": [],
            "recommendation": "Possible Match",
            "raw_response": response[:1000],
        }
    # Clamp score
    try:
        data["score"] = max(0, min(100, int(data.get("score", 0))))
    except Exception:
        data["score"] = 0
    return data
