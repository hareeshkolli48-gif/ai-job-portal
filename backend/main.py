import json
import os
import re
import secrets
import smtplib
import time
from email.message import EmailMessage
from pathlib import Path
from typing import Any, Dict, List

import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


def load_env_file() -> None:
    env_path = Path(__file__).with_name(".env")

    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()

        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")

        if key and key not in os.environ:
            os.environ[key] = value


load_env_file()


def read_csv_env(name: str, default_values: List[str]) -> List[str]:
    raw_value = os.getenv(name, "")
    values = [item.strip() for item in raw_value.split(",") if item.strip()]
    return values or default_values


FRONTEND_ORIGINS = read_csv_env(
    "FRONTEND_ORIGINS",
    ["http://localhost:3000", "http://127.0.0.1:3000"],
)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatHistoryMessage(BaseModel):
    role: str = ""
    content: str = ""


class ChatRequest(BaseModel):
    message: str
    history: List[ChatHistoryMessage] = Field(default_factory=list)
    context: Dict[str, Any] = Field(default_factory=dict)


class PasswordResetRequest(BaseModel):
    email: str


class PasswordResetConfirmation(BaseModel):
    email: str
    code: str


class ResumeBuilderRequest(BaseModel):
    full_name: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    portfolio: str = ""
    target_role: str = ""
    job_description: str = ""
    summary_seed: str = ""
    education: str = ""
    experience: str = ""
    projects: str = ""
    skills: str = ""
    certifications: str = ""
    achievements: str = ""


PASSWORD_RESET_CODES = {}
RESET_CODE_EXPIRY_MINUTES = int(os.getenv("RESET_CODE_EXPIRY_MINUTES", "10"))
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_RESUME_MODEL = os.getenv("OPENAI_RESUME_MODEL", "gpt-4o-mini")
OPENAI_CHAT_MODEL = os.getenv("OPENAI_CHAT_MODEL", OPENAI_RESUME_MODEL)
CHAT_HISTORY_LIMIT = 8
PORTAL_CHAT_KEYWORDS = {
    "account",
    "alert",
    "application",
    "applications",
    "apply",
    "builder",
    "chatbot",
    "dashboard",
    "filter",
    "forgot password",
    "interview",
    "job",
    "jobs",
    "login",
    "notification",
    "offer",
    "password",
    "portal",
    "profile",
    "register",
    "resume",
    "review",
    "role",
    "search",
    "shortlist",
    "signin",
    "sign in",
    "signup",
    "sign up",
    "status",
}
GENERIC_PORTAL_PROMPTS = {
    "help me",
    "what next",
    "what should i do next",
    "what should i do",
    "guide me",
    "where do i start",
}
CAREER_CHAT_KEYWORDS = {
    "candidate",
    "career path",
    "compensation",
    "compare skills",
    "experience",
    "job description",
    "job requirements",
    "job role",
    "job roles",
    "missing skills",
    "previous interests",
    "salary",
    "skill gap",
    "suggest roles",
}
GENERIC_CAREER_PROMPTS = {
    "suggest relevant roles",
    "suggest job roles",
    "compare my skills with a job",
    "what career path should i follow",
    "estimate my salary range",
}
CHAT_SECTION_ALIASES = {
    "candidate profile": "profile",
    "candidate skills": "candidate_skills",
    "job requirements": "job_requirements",
    "job skills": "job_requirements",
    "previous interests": "interests",
    "experience": "experience",
    "location": "location",
    "candidate": "profile",
    "profile": "profile",
    "skills": "skills",
    "interests": "interests",
}
CHAT_SECTION_PATTERN = re.compile(
    r"(?i)(candidate profile|candidate skills|job requirements|job skills|previous interests|experience|location|candidate|profile|skills|interests)\s*:\s*"
)
CHAT_PLACEHOLDER_PATTERN = re.compile(r"^\{[^{}]+\}$")
SKILL_LIBRARY = [
    {"name": "React", "keywords": ["react", "react.js", "reactjs"]},
    {"name": "JavaScript", "keywords": ["javascript", "js", "ecmascript"]},
    {"name": "TypeScript", "keywords": ["typescript", "ts"]},
    {"name": "HTML", "keywords": ["html", "html5"]},
    {"name": "CSS", "keywords": ["css", "css3"]},
    {"name": "Tailwind CSS", "keywords": ["tailwind", "tailwind css"]},
    {"name": "Responsive Design", "keywords": ["responsive design", "mobile first", "responsive ui"]},
    {"name": "Accessibility", "keywords": ["accessibility", "wcag", "a11y"]},
    {"name": "Node.js", "keywords": ["node.js", "nodejs", "node"]},
    {"name": "Express.js", "keywords": ["express", "express.js"]},
    {"name": "PostgreSQL", "keywords": ["postgresql", "postgres"]},
    {"name": "SQL", "keywords": ["sql", "mysql", "sqlite"]},
    {"name": "API Design", "keywords": ["api design", "rest api", "api development"]},
    {"name": "System Design", "keywords": ["system design", "software architecture", "microservices"]},
    {"name": "Python", "keywords": ["python"]},
    {"name": "Data Analysis", "keywords": ["data analysis", "analytics", "data visualization"]},
    {"name": "Machine Learning", "keywords": ["machine learning", "ml"]},
    {"name": "Prompt Engineering", "keywords": ["prompt engineering", "llm", "large language model"]},
    {"name": "ETL", "keywords": ["etl", "data pipeline", "pipelines"]},
    {"name": "Figma", "keywords": ["figma"]},
    {"name": "User Research", "keywords": ["user research", "ux research"]},
    {"name": "Wireframing", "keywords": ["wireframing", "wireframes"]},
    {"name": "Prototyping", "keywords": ["prototyping", "prototype"]},
    {"name": "Design Systems", "keywords": ["design systems", "design system", "component library"]},
    {"name": "Docker", "keywords": ["docker", "containers", "containerization"]},
    {"name": "AWS", "keywords": ["aws", "amazon web services"]},
    {"name": "Kubernetes", "keywords": ["kubernetes", "k8s"]},
    {"name": "CI/CD", "keywords": ["ci/cd", "continuous integration", "continuous deployment"]},
    {"name": "Leadership", "keywords": ["leadership", "mentoring", "mentor", "team lead"]},
    {"name": "Communication", "keywords": ["communication", "collaboration", "stakeholder management"]},
    {"name": "Product Strategy", "keywords": ["product strategy", "roadmap", "prioritization"]},
]
ROLE_LIBRARY = [
    {
        "title": "Frontend Engineer",
        "category": "frontend",
        "keywords": ["frontend", "ui", "web", "react"],
        "skills": ["React", "JavaScript", "TypeScript", "CSS", "Responsive Design", "Accessibility"],
        "path": ["Junior Frontend Developer", "Frontend Engineer", "Senior Frontend Engineer", "Frontend Lead"],
        "growth_skills": ["TypeScript", "Accessibility", "Testing", "Design Systems"],
    },
    {
        "title": "Backend Developer",
        "category": "backend",
        "keywords": ["backend", "api", "server", "platform"],
        "skills": ["Node.js", "Express.js", "PostgreSQL", "SQL", "API Design", "System Design"],
        "path": ["Junior Backend Developer", "Backend Developer", "Senior Backend Engineer", "Platform Lead"],
        "growth_skills": ["System Design", "Docker", "Observability", "Scalability"],
    },
    {
        "title": "Full Stack Developer",
        "category": "fullstack",
        "keywords": ["full stack", "fullstack", "web product", "end-to-end"],
        "skills": ["React", "JavaScript", "TypeScript", "Node.js", "API Design", "SQL"],
        "path": ["Junior Full Stack Developer", "Full Stack Developer", "Senior Full Stack Engineer", "Engineering Lead"],
        "growth_skills": ["System Design", "Docker", "Testing", "Architecture"],
    },
    {
        "title": "AI Product Analyst",
        "category": "data_ai",
        "keywords": ["ai", "analytics", "product", "machine learning"],
        "skills": ["Python", "SQL", "Data Analysis", "Machine Learning", "Prompt Engineering", "Product Strategy"],
        "path": ["Data Analyst", "AI Product Analyst", "Senior Product Analyst", "AI Product Manager"],
        "growth_skills": ["Experiment Design", "Prompt Engineering", "Stakeholder Communication", "Roadmapping"],
    },
    {
        "title": "Data Analyst",
        "category": "data_ai",
        "keywords": ["data analyst", "analytics", "insights", "dashboards"],
        "skills": ["Python", "SQL", "Data Analysis", "Communication"],
        "path": ["Junior Data Analyst", "Data Analyst", "Senior Data Analyst", "Analytics Manager"],
        "growth_skills": ["SQL", "Data Storytelling", "Experimentation", "BI Tools"],
    },
    {
        "title": "Data Engineer",
        "category": "data_ai",
        "keywords": ["data engineer", "etl", "pipeline", "warehouse"],
        "skills": ["Python", "SQL", "ETL", "Docker", "AWS"],
        "path": ["Junior Data Engineer", "Data Engineer", "Senior Data Engineer", "Data Platform Lead"],
        "growth_skills": ["ETL", "AWS", "Data Modeling", "Orchestration"],
    },
    {
        "title": "Database Programmer",
        "category": "data_ai",
        "keywords": ["database", "sql", "query", "migration"],
        "skills": ["SQL", "PostgreSQL", "Python", "ETL", "Data Analysis", "Docker"],
        "path": ["Database Intern", "Database Programmer", "Senior Database Engineer", "Data Platform Lead"],
        "growth_skills": ["PostgreSQL", "ETL", "Performance Tuning", "Automation"],
    },
    {
        "title": "UX Designer",
        "category": "design",
        "keywords": ["ux", "design", "figma", "research"],
        "skills": ["Figma", "User Research", "Wireframing", "Prototyping", "Design Systems"],
        "path": ["UX Design Intern", "UX Designer", "Senior Product Designer", "Design Lead"],
        "growth_skills": ["User Research", "Design Systems", "Usability Testing", "Storytelling"],
    },
    {
        "title": "DevOps Engineer",
        "category": "devops",
        "keywords": ["devops", "cloud", "deployment", "infrastructure"],
        "skills": ["Docker", "AWS", "Kubernetes", "CI/CD", "System Design"],
        "path": ["Junior DevOps Engineer", "DevOps Engineer", "Senior DevOps Engineer", "Infrastructure Lead"],
        "growth_skills": ["AWS", "Kubernetes", "CI/CD", "Monitoring"],
    },
]
SALARY_REGION_BANDS = {
    "india": {
        "currency": "INR LPA",
        "levels": {
            "entry": [4, 8],
            "junior": [6, 12],
            "mid": [10, 20],
            "senior": [18, 32],
            "lead": [28, 45],
        },
    },
    "uk": {
        "currency": "GBP/year",
        "levels": {
            "entry": [28000, 38000],
            "junior": [35000, 50000],
            "mid": [50000, 70000],
            "senior": [70000, 95000],
            "lead": [90000, 120000],
        },
    },
    "us": {
        "currency": "USD/year",
        "levels": {
            "entry": [65000, 90000],
            "junior": [80000, 115000],
            "mid": [110000, 150000],
            "senior": [140000, 190000],
            "lead": [170000, 230000],
        },
    },
    "europe": {
        "currency": "EUR/year",
        "levels": {
            "entry": [32000, 45000],
            "junior": [40000, 58000],
            "mid": [55000, 80000],
            "senior": [75000, 105000],
            "lead": [95000, 130000],
        },
    },
    "global": {
        "currency": "USD/year",
        "levels": {
            "entry": [45000, 70000],
            "junior": [65000, 95000],
            "mid": [90000, 130000],
            "senior": [120000, 170000],
            "lead": [150000, 210000],
        },
    },
}
SALARY_CATEGORY_MULTIPLIERS = {
    "frontend": 1.0,
    "backend": 1.1,
    "fullstack": 1.15,
    "data_ai": 1.18,
    "design": 0.95,
    "devops": 1.2,
}


def normalize_email(email: str) -> str:
    return email.strip().lower()


def validate_email(email: str) -> str:
    normalized_email = normalize_email(email)

    if "@" not in normalized_email or "." not in normalized_email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    return normalized_email


def read_bool_env(name: str, default: bool = False) -> bool:
    value = os.getenv(name)

    if value is None:
        return default

    return value.strip().lower() in {"1", "true", "yes", "on"}


def read_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def has_configured_openai_key() -> bool:
    key = OPENAI_API_KEY.strip()

    if not key:
        return False

    normalized_key = key.lower()
    placeholder_fragments = {
        "your-openai-key",
        "your-new-key",
        "replace-with-openai-key",
        "replace-me",
        "test-key",
    }

    return not any(fragment in normalized_key for fragment in placeholder_fragments)


def cleanup_expired_reset_codes() -> None:
    now = time.time()
    expired_emails = [
        email for email, code_data in PASSWORD_RESET_CODES.items() if code_data["expires_at"] <= now
    ]

    for email in expired_emails:
        PASSWORD_RESET_CODES.pop(email, None)


def split_resume_items(raw_value: str, allow_commas: bool = False) -> List[str]:
    if not raw_value:
        return []

    normalized = raw_value.replace("\r", "\n")
    parts = re.split(r"\n+", normalized)

    if allow_commas and len(parts) == 1:
        parts = re.split(r"[,;]+", normalized)

    cleaned_items = []

    for part in parts:
        cleaned = part.strip().lstrip("-* ").strip()

        if cleaned:
            cleaned_items.append(cleaned)

    return cleaned_items


def extract_job_keywords(job_description: str) -> List[str]:
    if not job_description.strip():
        return []

    stop_words = {
        "a",
        "an",
        "and",
        "are",
        "as",
        "at",
        "be",
        "by",
        "for",
        "from",
        "in",
        "is",
        "of",
        "on",
        "or",
        "that",
        "the",
        "to",
        "with",
        "you",
        "your",
    }
    matches = re.findall(r"[a-z][a-z0-9+.#/\-]{2,}", job_description.lower())
    seen = set()
    keywords = []

    for match in matches:
        if match in stop_words or match in seen:
            continue

        seen.add(match)
        keywords.append(" ".join(part.capitalize() for part in match.split()))

    return keywords[:10]


def build_resume_summary(req: ResumeBuilderRequest, skills: List[str], keywords: List[str]) -> str:
    if req.summary_seed.strip():
        return req.summary_seed.strip()

    full_name = req.full_name.strip() or "This candidate"
    target_role = req.target_role.strip()
    education_items = split_resume_items(req.education)
    experience_items = split_resume_items(req.experience)
    projects = split_resume_items(req.projects)

    summary_parts = []

    if target_role:
        summary_parts.append(f"{full_name} is building a focused resume for {target_role} opportunities.")
    else:
        summary_parts.append(f"{full_name} is building a professional resume that is ready for recruiter review.")

    if skills:
        summary_parts.append(
            "Core strengths include " + ", ".join(skills[:6]) + "."
        )

    if keywords:
        summary_parts.append(
            "The resume is aligned to keywords such as " + ", ".join(keywords[:5]) + "."
        )

    if experience_items:
        summary_parts.append(
            "The profile already includes experience highlights that can be shaped into strong impact bullets."
        )
    elif projects:
        summary_parts.append(
            "Project work is available and can be used to demonstrate hands-on execution and problem solving."
        )
    elif education_items:
        summary_parts.append(
            "Academic details are available and can support an entry-level or early-career resume story."
        )

    return " ".join(summary_parts)


def build_resume_ats_tips(req: ResumeBuilderRequest, skills: List[str], keywords: List[str]) -> List[str]:
    tips = []

    if not req.target_role.strip():
        tips.append("Add a target role so the headline and summary can be tailored to one job direction.")

    if len(skills) < 5:
        tips.append("List more tools, technologies, and domain skills to improve keyword coverage.")

    if keywords:
        tips.append(
            "Mirror job-description keywords like "
            + ", ".join(keywords[:4])
            + " inside skills and experience."
        )

    if not req.experience.strip() and not req.projects.strip():
        tips.append("Add internships, freelance work, or projects to show practical experience.")

    if not req.achievements.strip():
        tips.append("Include measurable outcomes such as percentages, savings, scale, or time improvements.")

    if not req.education.strip():
        tips.append("Add education details so the resume feels complete for recruiters and ATS systems.")

    return tips[:4] or [
        "Tailor the summary and top skills to each job application for stronger ATS alignment."
    ]


def build_resume_full_text(resume: Dict[str, Any]) -> str:
    lines = [resume.get("headline", "").strip(), ""]
    contact = resume.get("contact", [])

    if contact:
        lines.extend(contact)

    if resume.get("summary"):
        lines.extend(["", "---", "", "PROFESSIONAL SUMMARY", resume["summary"]])

    if resume.get("skills"):
        lines.extend(["", "---", "", "SKILLS", ""])
        lines.extend([f"- {item}" for item in resume["skills"]])

    for title, key in (
        ("EXPERIENCE", "experience"),
        ("PROJECTS", "projects"),
        ("EDUCATION", "education"),
    ):
        lines.extend(["", "---", "", title, ""])
        lines.extend([f"- {item}" for item in resume.get(key, [])])

    return "\n".join(line for line in lines if line is not None).strip()


def build_fallback_resume(req: ResumeBuilderRequest) -> Dict[str, Any]:
    full_name = req.full_name.strip() or "Candidate"
    skills = split_resume_items(req.skills, allow_commas=True) or ["Add role-specific skills"]
    keywords = extract_job_keywords(req.job_description)
    contact = [
        f"Phone: {req.phone.strip() or 'Not provided'}",
        f"Email: {req.email.strip() or 'Not provided'}",
        f"Location: {req.location.strip() or 'Not provided'}",
        f"LinkedIn: {req.portfolio.strip() or 'Not provided'}",
    ]

    resume = {
        "headline": full_name,
        "summary": build_resume_summary(req, skills, keywords),
        "contact": contact,
        "skills": skills,
        "education": split_resume_items(req.education)
        or ["Add degree, college name, and graduation year"],
        "experience": split_resume_items(req.experience)
        or ["Add action-based experience bullet with tools used and measurable results"],
        "projects": split_resume_items(req.projects)
        or ["Add project description, technologies used, and outcome"],
        "certifications": split_resume_items(req.certifications),
        "achievements": split_resume_items(req.achievements),
        "atsTips": build_resume_ats_tips(req, skills, keywords),
        "keywords": keywords,
    }
    resume["fullText"] = build_resume_full_text(resume)
    return resume


def parse_json_payload(raw_text: str) -> Dict[str, Any]:
    try:
        return json.loads(raw_text)
    except json.JSONDecodeError:
        start = raw_text.find("{")
        end = raw_text.rfind("}")

        if start == -1 or end == -1 or end <= start:
            raise

        return json.loads(raw_text[start : end + 1])


def normalize_resume_list(value: Any) -> List[str]:
    if isinstance(value, str):
        return split_resume_items(value, allow_commas=True)

    if not isinstance(value, list):
        return []

    normalized = []

    for item in value:
        cleaned = str(item).strip()

        if cleaned:
            normalized.append(cleaned)

    return normalized


def normalize_resume_payload(payload: Dict[str, Any], req: ResumeBuilderRequest) -> Dict[str, Any]:
    fallback = build_fallback_resume(req)

    if not isinstance(payload, dict):
        return fallback

    resume = {
        "headline": str(payload.get("headline") or fallback["headline"]).strip(),
        "summary": str(payload.get("summary") or fallback["summary"]).strip(),
        "contact": normalize_resume_list(payload.get("contact")) or fallback["contact"],
        "skills": normalize_resume_list(payload.get("skills")) or fallback["skills"],
        "education": normalize_resume_list(payload.get("education")) or fallback["education"],
        "experience": normalize_resume_list(payload.get("experience")) or fallback["experience"],
        "projects": normalize_resume_list(payload.get("projects")) or fallback["projects"],
        "certifications": normalize_resume_list(payload.get("certifications"))
        or fallback["certifications"],
        "achievements": normalize_resume_list(payload.get("achievements"))
        or fallback["achievements"],
        "atsTips": normalize_resume_list(payload.get("atsTips")) or fallback["atsTips"],
        "keywords": normalize_resume_list(payload.get("keywords")) or fallback["keywords"],
    }
    resume["fullText"] = str(payload.get("fullText") or build_resume_full_text(resume)).strip()
    return resume


def normalize_chat_context(raw_context: Dict[str, Any]) -> Dict[str, Any]:
    context = raw_context if isinstance(raw_context, dict) else {}
    raw_stats = context.get("applicationStats")
    stats = raw_stats if isinstance(raw_stats, dict) else {}
    raw_recent_applications = context.get("recentApplications")
    recent_applications = []

    if isinstance(raw_recent_applications, list):
        for item in raw_recent_applications[:4]:
            if not isinstance(item, dict):
                continue

            title = str(item.get("title") or "").strip()
            company = str(item.get("company") or "").strip()
            status = str(item.get("status") or "").strip()

            if not any([title, company, status]):
                continue

            recent_applications.append(
                {
                    "title": title,
                    "company": company,
                    "status": status,
                    "score": read_int(item.get("score")),
                    "submittedAtLabel": str(item.get("submittedAtLabel") or "").strip(),
                }
            )

    return {
        "page": str(context.get("page") or "").strip() or "Dashboard",
        "userName": str(context.get("userName") or "").strip(),
        "userTitle": str(context.get("userTitle") or "").strip(),
        "userLocation": str(context.get("userLocation") or "").strip(),
        "userCompany": str(context.get("userCompany") or "").strip(),
        "applicationStats": {
            "total": read_int(stats.get("total")),
            "review": read_int(stats.get("review")),
            "interview": read_int(stats.get("interview")),
            "offer": read_int(stats.get("offer")),
            "rejected": read_int(stats.get("rejected")),
            "shortlisted": read_int(stats.get("shortlisted")),
        },
        "recentApplications": recent_applications,
        "unreadMessageCount": read_int(context.get("unreadMessageCount")),
        "unreadAlertCount": read_int(context.get("unreadAlertCount")),
    }


def normalize_chat_history(history: List[ChatHistoryMessage]) -> List[Dict[str, str]]:
    normalized_history = []

    for item in history[-CHAT_HISTORY_LIMIT:]:
        role = item.role.strip().lower()
        content = item.content.strip()

        if role not in {"user", "assistant"} or not content:
            continue

        normalized_history.append({"role": role, "content": content})

    return normalized_history


def normalize_chat_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\u00a0", " ").lower()).strip()


def keyword_appears_in_text(text: str, keyword: str) -> bool:
    normalized_text = normalize_chat_text(text)
    normalized_keyword = normalize_chat_text(keyword)

    if not normalized_text or not normalized_keyword:
        return False

    pattern = re.compile(
        rf"(^|[^a-z0-9+#.]){re.escape(normalized_keyword)}(?=[^a-z0-9+#.]|$)"
    )
    return bool(pattern.search(normalized_text))


def dedupe_strings(values: List[str]) -> List[str]:
    seen = set()
    ordered = []

    for value in values:
        cleaned = str(value or "").strip()

        if not cleaned:
            continue

        key = cleaned.lower()

        if key in seen:
            continue

        seen.add(key)
        ordered.append(cleaned)

    return ordered


def is_placeholder_value(value: str) -> bool:
    cleaned = str(value or "").strip()
    return not cleaned or bool(CHAT_PLACEHOLDER_PATTERN.match(cleaned))


def extract_labeled_sections(message: str) -> Dict[str, str]:
    sections: Dict[str, str] = {}
    matches = list(CHAT_SECTION_PATTERN.finditer(message or ""))

    for index, match in enumerate(matches):
        raw_label = match.group(1).strip().lower()
        normalized_label = CHAT_SECTION_ALIASES.get(raw_label)

        if not normalized_label:
            continue

        start = match.end()
        end = matches[index + 1].start() if index + 1 < len(matches) else len(message)
        raw_value = (message[start:end] or "").strip(" ,\n\t")

        if is_placeholder_value(raw_value):
            continue

        existing_value = sections.get(normalized_label, "")
        sections[normalized_label] = (
            f"{existing_value}\n{raw_value}".strip() if existing_value else raw_value
        )

    return sections


def canonicalize_skill_name(raw_skill: str) -> str:
    cleaned = str(raw_skill or "").strip()

    if not cleaned:
        return ""

    normalized = normalize_chat_text(cleaned)

    for skill in SKILL_LIBRARY:
        if normalized == normalize_chat_text(skill["name"]):
            return skill["name"]

        if any(keyword_appears_in_text(normalized, keyword) for keyword in skill["keywords"]):
            return skill["name"]

    return cleaned.title() if len(cleaned.split()) <= 4 else ""


def extract_known_skills_from_text(text: str) -> List[str]:
    found_skills = []

    for skill in SKILL_LIBRARY:
        if any(keyword_appears_in_text(text, keyword) for keyword in skill["keywords"]):
            found_skills.append(skill["name"])

    return dedupe_strings(found_skills)


def normalize_skill_list(raw_value: str) -> List[str]:
    items = split_resume_items(raw_value, allow_commas=True)
    normalized_items = []

    for item in items:
        canonical = canonicalize_skill_name(item)

        if canonical:
            normalized_items.append(canonical)

    normalized_items.extend(extract_known_skills_from_text(raw_value))
    return dedupe_strings(normalized_items)


def extract_experience_years(text: str) -> float:
    match = re.search(r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years|year|yrs|yr)", text or "", flags=re.I)

    if not match:
        return 0.0

    try:
        return float(match.group(1))
    except ValueError:
        return 0.0


def detect_salary_region(location: str) -> str:
    normalized_location = normalize_chat_text(location)

    if any(
        token in normalized_location
        for token in {
            "india",
            "bengaluru",
            "bangalore",
            "hyderabad",
            "pune",
            "chennai",
            "mumbai",
            "delhi",
            "gurgaon",
            "noida",
            "kolkata",
        }
    ):
        return "india"

    if any(
        token in normalized_location
        for token in {
            "uk",
            "united kingdom",
            "england",
            "london",
            "manchester",
            "liverpool",
            "leeds",
            "bristol",
        }
    ):
        return "uk"

    if any(
        token in normalized_location
        for token in {
            "united states",
            "usa",
            "us",
            "new york",
            "california",
            "san francisco",
            "seattle",
            "austin",
            "texas",
        }
    ):
        return "us"

    if any(
        token in normalized_location
        for token in {"europe", "germany", "france", "netherlands", "spain", "italy"}
    ):
        return "europe"

    return "global"


def format_salary_range(region: str, low: int, high: int) -> str:
    currency = SALARY_REGION_BANDS[region]["currency"]

    if region == "india":
        return f"INR {low}-{high} LPA"

    currency_code = currency.split("/")[0]
    return f"{currency_code} {low:,} - {high:,} per year"


def build_candidate_profile_data(message: str, context: Dict[str, Any]) -> Dict[str, Any]:
    sections = extract_labeled_sections(message)
    context_interest_titles = [
        item["title"]
        for item in context.get("recentApplications", [])
        if str(item.get("title") or "").strip()
    ]
    profile_parts = []

    if sections.get("profile"):
        profile_parts.append(sections["profile"])

    if not profile_parts:
        context_summary = " ".join(
            part
            for part in [
                context.get("userTitle", ""),
                context.get("userCompany", ""),
                context.get("userLocation", ""),
            ]
            if str(part).strip()
        ).strip()

        if context_summary:
            profile_parts.append(context_summary)

    if not CHAT_SECTION_PATTERN.search(message or "") and str(message or "").strip():
        profile_parts.append((message or "").strip())

    interests = dedupe_strings(
        split_resume_items(sections.get("interests", ""), allow_commas=True) + context_interest_titles
    )
    candidate_skill_text = "\n".join(
        value for value in [sections.get("candidate_skills", ""), sections.get("skills", "")] if value
    )
    profile_text = "\n".join(profile_parts).strip()
    profile_text_for_skills = "\n".join([profile_text, candidate_skill_text, " ".join(interests)]).strip()
    candidate_skills = dedupe_strings(
        normalize_skill_list(candidate_skill_text) + extract_known_skills_from_text(profile_text_for_skills)
    )
    job_requirements = normalize_skill_list(sections.get("job_requirements", ""))
    experience_text = sections.get("experience", "") or profile_text or message
    location = sections.get("location", "") or context.get("userLocation", "")

    return {
        "sections": sections,
        "profile_text": profile_text,
        "candidate_skills": candidate_skills,
        "job_requirements": job_requirements,
        "interests": interests,
        "experience_years": extract_experience_years(experience_text),
        "experience_text": experience_text.strip(),
        "location": str(location or "").strip(),
        "contains_placeholders": "{" in (message or "") and "}" in (message or ""),
    }


def is_career_scoped_question(message: str, context: Dict[str, Any]) -> bool:
    normalized_message = normalize_chat_text(message)

    if not normalized_message:
        return False

    if CHAT_SECTION_PATTERN.search(message or ""):
        return True

    if any(keyword in normalized_message for keyword in CAREER_CHAT_KEYWORDS):
        return True

    if any(prompt == normalized_message for prompt in GENERIC_CAREER_PROMPTS):
        return True

    user_title = normalize_chat_text(context.get("userTitle", ""))
    return bool(user_title and user_title in normalized_message)


def detect_requested_analyses(message: str, candidate_data: Dict[str, Any]) -> Dict[str, bool]:
    normalized_message = normalize_chat_text(message)

    roles_requested = any(
        phrase in normalized_message
        for phrase in {
            "relevant job roles",
            "job roles",
            "suggest roles",
            "role suggestions",
            "recommend roles",
        }
    )
    skill_gap_requested = bool(candidate_data["job_requirements"]) or any(
        phrase in normalized_message
        for phrase in {
            "compare candidate skills",
            "compare my skills",
            "compare skills",
            "job requirements",
            "missing skills",
            "skill gap",
        }
    )
    career_path_requested = "career path" in normalized_message or "next roles" in normalized_message
    salary_requested = "salary" in normalized_message or "compensation" in normalized_message

    if not any([roles_requested, skill_gap_requested, career_path_requested, salary_requested]):
        roles_requested = True
        career_path_requested = True

    return {
        "roles": roles_requested,
        "skill_gap": skill_gap_requested,
        "career_path": career_path_requested,
        "salary": salary_requested,
    }


def score_role_match(role: Dict[str, Any], candidate_data: Dict[str, Any]) -> Dict[str, Any]:
    profile_text = "\n".join(
        [candidate_data["profile_text"], " ".join(candidate_data["interests"])]
    )
    matched_skills = [
        skill for skill in role["skills"] if skill.lower() in {item.lower() for item in candidate_data["candidate_skills"]}
    ]
    missing_skills = [skill for skill in role["skills"] if skill not in matched_skills]
    keyword_hits = sum(1 for keyword in role["keywords"] if keyword_appears_in_text(profile_text, keyword))
    interest_hits = sum(
        1
        for interest in candidate_data["interests"]
        if any(keyword_appears_in_text(interest, keyword) for keyword in role["keywords"])
    )
    experience_years = candidate_data["experience_years"]
    experience_bonus = 4 if experience_years >= 2 else 0
    score = len(matched_skills) * 16 + keyword_hits * 7 + interest_hits * 8 + experience_bonus

    return {
        "title": role["title"],
        "category": role["category"],
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "path": role["path"],
        "growth_skills": role["growth_skills"],
        "score": score,
    }


def build_role_recommendations_section(candidate_data: Dict[str, Any]) -> str:
    scored_roles = sorted(
        [score_role_match(role, candidate_data) for role in ROLE_LIBRARY],
        key=lambda item: item["score"],
        reverse=True,
    )
    top_roles = scored_roles[:5]

    if not top_roles or top_roles[0]["score"] <= 0:
        return (
            "Relevant job roles\n"
            "1. Frontend Engineer\n"
            "2. Backend Developer\n"
            "3. Full Stack Developer\n"
            "4. Data Analyst\n"
            "5. UX Designer\n"
            "Add a real profile or skills list for sharper role matching."
        )

    lines = ["Relevant job roles"]

    for index, role in enumerate(top_roles, start=1):
        evidence = role["matched_skills"][:3] or role["growth_skills"][:2]
        evidence_label = ", ".join(evidence)
        lines.append(f"{index}. {role['title']}: strongest alignment in {evidence_label}.")

    return "\n".join(lines)


def build_growth_tip_for_skill(skill: str) -> str:
    improvement_map = {
        "TypeScript": "Add strict typing to one project and refactor components with reusable types.",
        "Accessibility": "Run accessibility audits and improve keyboard navigation, labels, and contrast.",
        "Responsive Design": "Ship one mobile-first case study with multiple breakpoints and layout decisions.",
        "Node.js": "Build one backend service with routing, validation, and error handling.",
        "Express.js": "Create a REST API with middleware, auth flow, and tested endpoints.",
        "API Design": "Document endpoints clearly and practice versioning, pagination, and validation.",
        "System Design": "Study scaling basics and diagram how your app handles growth and bottlenecks.",
        "Python": "Use Python in one automation, analytics, or API project with clean modules.",
        "SQL": "Practice joins, aggregations, and reporting queries on realistic datasets.",
        "Machine Learning": "Complete one end-to-end prediction project and explain the feature choices.",
        "Prompt Engineering": "Build prompt iterations with evaluation notes and measurable output quality.",
        "ETL": "Create a small pipeline that extracts, transforms, and loads data automatically.",
        "Figma": "Publish polished flows in Figma with components, variants, and annotations.",
        "User Research": "Run short interviews or usability tests and summarize the insights clearly.",
        "Docker": "Containerize one project locally and document the setup and commands.",
        "AWS": "Deploy one simple app or service and document the architecture and cost choices.",
        "Kubernetes": "Start with deployment and service basics in a sandbox cluster or tutorial lab.",
        "CI/CD": "Set up automated tests and deployment checks in a GitHub Actions or similar workflow.",
    }

    return improvement_map.get(
        skill,
        f"Build one focused project that demonstrates {skill} with clear outcomes and portfolio notes.",
    )


def build_skill_gap_section(candidate_data: Dict[str, Any], top_role: Dict[str, Any]) -> str:
    candidate_skills = candidate_data["candidate_skills"]
    job_requirements = candidate_data["job_requirements"] or top_role.get("matched_skills", []) + top_role.get("missing_skills", [])

    if not candidate_skills and not job_requirements:
        return (
            "Skill-gap comparison\n"
            "Paste candidate skills and job requirements to compare them directly."
        )

    matched = [skill for skill in job_requirements if skill.lower() in {item.lower() for item in candidate_skills}]
    missing = [skill for skill in job_requirements if skill not in matched]
    improvement_tips = [build_growth_tip_for_skill(skill) for skill in missing[:3]]
    lines = ["Skill-gap comparison"]
    lines.append(f"Matched skills: {', '.join(matched[:6]) if matched else 'No direct overlap found yet.'}")
    lines.append(f"Missing skills: {', '.join(missing[:6]) if missing else 'No major gaps in the provided requirements.'}")

    if improvement_tips:
        lines.append("How to improve: " + " ".join(improvement_tips))

    return "\n".join(lines)


def build_career_path_section(top_role: Dict[str, Any], candidate_data: Dict[str, Any]) -> str:
    path = top_role.get("path") or ["Junior Role", top_role.get("title", "Mid-Level Role"), "Senior Role"]
    experience_years = candidate_data["experience_years"]

    if experience_years < 1:
        visible_path = path[:3]
    elif experience_years < 4:
        visible_path = path[1:4] if len(path) > 3 else path
    else:
        visible_path = path[-3:]

    required_skills = dedupe_strings(top_role.get("missing_skills", [])[:3] + top_role.get("growth_skills", [])[:3])

    return "\n".join(
        [
            "Career path",
            " -> ".join(visible_path),
            "Skills to build next: " + (", ".join(required_skills[:6]) if required_skills else "Depth, leadership, and portfolio proof."),
        ]
    )


def build_salary_estimate_section(top_role: Dict[str, Any], candidate_data: Dict[str, Any]) -> str:
    experience_years = candidate_data["experience_years"]

    if experience_years < 1:
        level = "entry"
    elif experience_years < 3:
        level = "junior"
    elif experience_years < 6:
        level = "mid"
    elif experience_years < 9:
        level = "senior"
    else:
        level = "lead"

    region = detect_salary_region(candidate_data["location"])
    low, high = SALARY_REGION_BANDS[region]["levels"][level]
    multiplier = SALARY_CATEGORY_MULTIPLIERS.get(top_role.get("category", "frontend"), 1.0)
    low = int(round(low * multiplier))
    high = int(round(high * multiplier))
    location_label = candidate_data["location"] or "your location"

    return "\n".join(
        [
            "Salary estimate",
            f"For a {top_role.get('title', 'target role')} profile in {location_label}, a realistic range is {format_salary_range(region, low, high)}.",
            "Range depends on company tier, interview strength, portfolio proof, and the missing skills you close next.",
        ]
    )


def build_career_chat_fallback(message: str, context: Dict[str, Any]) -> Dict[str, Any]:
    candidate_data = build_candidate_profile_data(message, context)
    requested_analyses = detect_requested_analyses(message, candidate_data)

    if (
        candidate_data["contains_placeholders"]
        and not candidate_data["sections"]
        and not candidate_data["candidate_skills"]
        and not candidate_data["job_requirements"]
    ):
        return {
            "reply": (
                "Replace placeholders like {user_profile}, {user_skills}, {job_skills}, {experience}, and "
                "{location} with real candidate details, then I can suggest roles, compare skills, map a career "
                "path, and estimate salary."
            ),
            "suggestions": [
                "Candidate: React developer with 2 years experience in dashboards and UI work. Suggest 5 relevant job roles.",
                "Candidate Skills: React, JavaScript, CSS. Job Requirements: React, TypeScript, Accessibility.",
                "Skills: Python, SQL. Experience: 2 years. Location: Bengaluru, India. Estimate salary range.",
            ],
            "scope": "career",
            "source": "fallback",
        }

    scored_roles = sorted(
        [score_role_match(role, candidate_data) for role in ROLE_LIBRARY],
        key=lambda item: item["score"],
        reverse=True,
    )
    top_role = scored_roles[0] if scored_roles else {}
    sections = []

    if requested_analyses["roles"]:
        sections.append(build_role_recommendations_section(candidate_data))

    if requested_analyses["skill_gap"]:
        sections.append(build_skill_gap_section(candidate_data, top_role))

    if requested_analyses["career_path"]:
        sections.append(build_career_path_section(top_role, candidate_data))

    if requested_analyses["salary"]:
        sections.append(build_salary_estimate_section(top_role, candidate_data))

    return {
        "reply": "\n\n".join(section for section in sections if section),
        "suggestions": [
            "Suggest 5 job roles from this candidate profile.",
            "Compare my skills with a job description and list the gaps.",
            "Suggest a career path and salary range for this profile.",
        ],
        "scope": "career",
        "source": "fallback",
    }


def build_page_focus_prompt(page: str) -> str:
    if page.strip().lower() == "ai chatbot":
        return "What should I focus on first in the portal today?"

    return f"What should I focus on first on the {page} page?"


def describe_portal_location(page: str) -> str:
    if page.strip().lower() == "ai chatbot":
        return "You are currently in the AI Chatbot area."

    return f"You are currently on the {page} page."


def build_default_chat_suggestions(page: str) -> List[str]:
    return [
        "Suggest 5 job roles from this candidate profile.",
        "Compare my skills with a job description and list the gaps.",
        "Suggest a career path and salary range for this profile.",
    ]


def build_scope_redirect(context: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "reply": (
            "I can help with Jobie portal support plus career guidance such as role suggestions, skill-gap analysis, "
            "career paths, and salary estimates based on a candidate profile. Ask about dashboard workflows or paste "
            "candidate details using labels like Candidate, Candidate Skills, Job Requirements, Experience, and Location."
        ),
        "suggestions": build_default_chat_suggestions(context["page"]),
        "scope": "career",
        "source": "fallback",
    }


def is_portal_scoped_question(message: str, context: Dict[str, Any]) -> bool:
    normalized_message = message.strip().lower()

    if not normalized_message:
        return True

    if any(keyword in normalized_message for keyword in PORTAL_CHAT_KEYWORDS):
        return True

    if any(prompt == normalized_message for prompt in GENERIC_PORTAL_PROMPTS):
        return True

    if any(phrase in normalized_message for phrase in {"this page", "here", "current page"}):
        return True

    page_label = context.get("page", "").strip().lower()

    if page_label and page_label in normalized_message:
        return True

    return False


def is_supported_chat_question(message: str, context: Dict[str, Any]) -> bool:
    return is_portal_scoped_question(message, context) or is_career_scoped_question(message, context)


def build_portal_chat_fallback(message: str, context: Dict[str, Any]) -> Dict[str, Any]:
    normalized_message = message.strip().lower()
    stats = context["applicationStats"]
    first_name = context["userName"].split(" ")[0] if context["userName"] else ""
    greeting = f"{first_name}, " if first_name else ""
    page = context["page"]
    stats_line = ""

    if stats["total"]:
        stats_line = (
            f" You currently have {stats['total']} tracked applications, {stats['review']} in review, "
            f"and {stats['interview']} in interview."
        )

    if any(keyword in normalized_message for keyword in {"password", "login", "sign in", "signin", "reset"}):
        return {
            "reply": (
                "Use the Forgot Password flow from the sign-in screen. Enter your email, request the verification "
                "code, confirm it, and then set the new password."
            ),
            "suggestions": [
                "Where is the Forgot Password option?",
                "Why am I not getting the reset code?",
                "What should I do after the code is verified?",
            ],
            "scope": "portal",
            "source": "fallback",
        }

    if any(keyword in normalized_message for keyword in {"resume", "builder", "profile", "skill"}):
        return {
            "reply": (
                f"{greeting}use the AI Resume Builder to target one role at a time. Add the job description, fill in "
                "your skills, experience, projects, and education, then review the ATS tips before applying."
            ),
            "suggestions": [
                "How do I write better project bullets here?",
                "What should I paste into the job description field?",
                "How can I improve ATS match in this portal?",
            ],
            "scope": "portal",
            "source": "fallback",
        }

    if any(
        keyword in normalized_message
        for keyword in {
            "application",
            "apply",
            "prepare",
            "review",
            "interview",
            "offer",
            "rejected",
            "follow",
            "tailor",
            "cover letter",
        }
    ):
        return {
            "reply": (
                f"{greeting}to prepare a stronger application in Jobie, start by choosing one target role, tailor "
                "your resume in the AI Resume Builder, then use the Applications page as your follow-up queue. "
                f"Prioritize Interview and Review items first because they are closest to moving forward.{stats_line}"
            ),
            "suggestions": [
                "How should I tailor my resume before applying?",
                "How should I prioritize review-stage applications?",
                "What should I do after an interview update?",
            ],
            "scope": "portal",
            "source": "fallback",
        }

    if any(keyword in normalized_message for keyword in {"dashboard", "chart", "analytics", "stat"}):
        return {
            "reply": (
                f"{greeting}start on the Dashboard to compare submissions, shortlisted roles, and interview progress. "
                f"Look for bottlenecks first, then move to Applications to act on them.{stats_line}"
            ),
            "suggestions": [
                "How do I read the dashboard metrics?",
                "What should I improve if interviews are low?",
                "Which page should I open after Dashboard?",
            ],
            "scope": "portal",
            "source": "fallback",
        }

    if any(keyword in normalized_message for keyword in {"notification", "alert", "message"}):
        return {
            "reply": (
                f"{greeting}use the top-right message and alert menus for live updates. Unread job messages usually "
                "point to the next action you should take on the Applications page."
            ),
            "suggestions": [
                "How do I clear unread job updates?",
                "Where do application messages take me?",
                "What should I do when a new alert appears?",
            ],
            "scope": "portal",
            "source": "fallback",
        }

    if any(keyword in normalized_message for keyword in {"job", "search", "role", "company", "filter"}):
        return {
            "reply": (
                f"{greeting}use the Search Job page to filter by role, company, and location. Open the clearest-fit "
                "roles first, then apply to the ones that match your strongest skills and target direction."
            ),
            "suggestions": [
                "How should I shortlist jobs faster?",
                "Which filters matter most on Search Job?",
                "When should I apply versus skip a role?",
            ],
            "scope": "portal",
            "source": "fallback",
        }

    recent_application = context["recentApplications"][0] if context["recentApplications"] else None
    recent_application_line = ""

    if recent_application:
        recent_application_line = (
            f" Your latest visible application is {recent_application['title']} at "
            f"{recent_application['company']} with status {recent_application['status']}."
        )

    return {
        "reply": (
            f"{greeting}I can help with Dashboard guidance, Search Job, Applications, AI Resume Builder, Profile "
            f"updates, notifications, and sign-in support inside Jobie. {describe_portal_location(page)}"
            f"{recent_application_line}{stats_line}"
        ),
        "suggestions": build_default_chat_suggestions(page),
        "scope": "portal",
        "source": "fallback",
    }


def build_chat_fallback(message: str, context: Dict[str, Any]) -> Dict[str, Any]:
    if is_career_scoped_question(message, context):
        return build_career_chat_fallback(message, context)

    if is_portal_scoped_question(message, context):
        return build_portal_chat_fallback(message, context)

    return build_scope_redirect(context)


def normalize_chat_payload(payload: Dict[str, Any], fallback: Dict[str, Any]) -> Dict[str, Any]:
    if not isinstance(payload, dict):
        return fallback

    reply = str(payload.get("reply") or fallback["reply"]).strip() or fallback["reply"]
    suggestions = normalize_resume_list(payload.get("suggestions")) or fallback["suggestions"]

    return {
        "reply": reply,
        "suggestions": suggestions[:3],
        "scope": fallback.get("scope", "career"),
        "source": "openai",
    }


def build_openai_unavailable_message() -> str:
    return (
        "OpenAI API key is missing or still set to a placeholder in backend/.env. "
        "Add a real API key to enable live AI career and portal responses."
    )


def send_password_reset_email(email: str, code: str):
    smtp_host = os.getenv("SMTP_HOST", "")
    smtp_port_raw = os.getenv("SMTP_PORT", "587")
    smtp_username = os.getenv("SMTP_USERNAME", "")
    smtp_password = os.getenv("SMTP_PASSWORD", "")
    smtp_from_email = os.getenv("SMTP_FROM_EMAIL", smtp_username)
    use_tls = read_bool_env("SMTP_USE_TLS", True)
    use_ssl = read_bool_env("SMTP_USE_SSL", False)
    password_reset_dev_mode = read_bool_env("PASSWORD_RESET_DEV_MODE", False)

    required_settings = {
        "SMTP_HOST": smtp_host,
        "SMTP_PORT": smtp_port_raw,
        "SMTP_USERNAME": smtp_username,
        "SMTP_PASSWORD": smtp_password,
        "SMTP_FROM_EMAIL": smtp_from_email,
    }
    missing_settings = [key for key, value in required_settings.items() if not value]

    if missing_settings:
        if password_reset_dev_mode:
            print(
                "[jobie] Password reset dev mode is active. "
                f"Verification code for {email}: {code}"
            )
            return {"delivery": "dev", "development_code": code}

        raise HTTPException(
            status_code=503,
            detail=(
                "Password reset email is not configured yet. Missing: "
                f"{', '.join(missing_settings)}. Add SMTP_HOST, SMTP_PORT, SMTP_USERNAME, "
                "SMTP_PASSWORD, and SMTP_FROM_EMAIL in backend/.env, or set "
                "PASSWORD_RESET_DEV_MODE=true for local testing."
            ),
        )

    try:
        smtp_port = int(smtp_port_raw)
    except ValueError as error:
        raise HTTPException(
            status_code=503,
            detail="SMTP_PORT must be a valid number in backend/.env.",
        ) from error

    message = EmailMessage()
    message["Subject"] = "Jobie password reset code"
    message["From"] = smtp_from_email
    message["To"] = email
    message.set_content(
        (
            "Your Jobie password reset verification code is "
            f"{code}.\n\nThis code expires in {RESET_CODE_EXPIRY_MINUTES} minutes."
        )
    )

    smtp_client = smtplib.SMTP_SSL if use_ssl else smtplib.SMTP

    try:
        with smtp_client(smtp_host, smtp_port, timeout=20) as server:
            if not use_ssl and use_tls:
                server.starttls()

            server.login(smtp_username, smtp_password)
            server.send_message(message)
            return {"delivery": "smtp"}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"We could not send the reset email right now: {error}",
        ) from error


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/password-reset/request")
def request_password_reset(req: PasswordResetRequest):
    email = validate_email(req.email)
    cleanup_expired_reset_codes()

    code = f"{secrets.randbelow(1000000):06d}"
    PASSWORD_RESET_CODES[email] = {
        "code": code,
        "expires_at": time.time() + (RESET_CODE_EXPIRY_MINUTES * 60),
    }

    delivery_details = send_password_reset_email(email, code)

    return {
        "message": "Verification code sent to your email.",
        "expires_in_minutes": RESET_CODE_EXPIRY_MINUTES,
        **delivery_details,
    }


@app.post("/auth/password-reset/confirm")
def confirm_password_reset(req: PasswordResetConfirmation):
    email = validate_email(req.email)
    cleanup_expired_reset_codes()

    reset_data = PASSWORD_RESET_CODES.get(email)

    if not reset_data or reset_data["code"] != req.code.strip():
        raise HTTPException(status_code=400, detail="Invalid or expired verification code.")

    PASSWORD_RESET_CODES.pop(email, None)

    return {"message": "Email verified. You can now update the password."}


@app.post("/resume-builder")
def resume_builder(req: ResumeBuilderRequest):
    fallback_resume = build_fallback_resume(req)

    if not has_configured_openai_key():
        return {
            "resume": fallback_resume,
            "source": "fallback",
            "message": build_openai_unavailable_message(),
        }

    prompt_payload = json.dumps(req.dict(), ensure_ascii=True)
    system_message = (
        "You are an expert ATS resume builder. Generate a clean ATS-friendly resume using the provided details. "
        "Use simple text format with no tables, columns, or graphics. "
        "Include sections for PROFESSIONAL SUMMARY, SKILLS, EXPERIENCE, PROJECTS, and EDUCATION. "
        "Use strong action verbs, concise professional wording, and job-description keywords where relevant. "
        "Do not invent employers, dates, degrees, or achievements that are not supported by the input. "
        "Return valid JSON only with keys: headline, summary, contact, skills, experience, projects, education, "
        "atsTips, keywords, fullText. "
        "contact must be an array of labeled lines like 'Phone: ...'. "
        "skills, experience, projects, education, atsTips, and keywords must be arrays of concise strings. "
        "fullText must be the complete ATS-friendly resume in plain text using this style: "
        "NAME, blank line, contact lines, separator line '---', PROFESSIONAL SUMMARY, separator, SKILLS, separator, "
        "EXPERIENCE, separator, PROJECTS, separator, EDUCATION."
    )
    user_message = (
        "Generate a complete ATS-friendly resume from the following candidate details and job description. "
        "Optimize the wording using keywords from the job description when possible, while staying grounded in the "
        "provided facts.\n\n"
        f"Candidate data:\n{prompt_payload}"
    )

    try:
        response = requests.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {OPENAI_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": OPENAI_RESUME_MODEL,
                "temperature": 0.4,
                "messages": [
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": user_message},
                ],
            },
            timeout=45,
        )
        response.raise_for_status()
        data = response.json()
        raw_content = data["choices"][0]["message"]["content"]
        parsed_resume = parse_json_payload(raw_content)

        return {
            "resume": normalize_resume_payload(parsed_resume, req),
            "source": "openai",
        }
    except Exception as error:
        return {
            "resume": fallback_resume,
            "source": "fallback",
            "message": f"AI resume generation failed: {error}",
        }


@app.post("/chat")
def chat(req: ChatRequest):
    chat_context = normalize_chat_context(req.context)
    fallback_response = build_chat_fallback(req.message, chat_context)

    if not has_configured_openai_key():
        return {
            **fallback_response,
            "message": build_openai_unavailable_message(),
        }

    if not is_supported_chat_question(req.message, chat_context):
        return fallback_response

    conversation_history = normalize_chat_history(req.history)
    system_message = (
        "You are Jobie AI Assistant inside a job portal. Supported topics are: "
        "1) portal workflows such as Dashboard, Search Job, Applications, AI Resume Builder, Profile, notifications, "
        "sign in, and password reset; and 2) candidate-career guidance such as recommending relevant job roles, "
        "comparing candidate skills with job requirements, listing missing skills, suggesting ways to improve, "
        "mapping a career path, and estimating salary based on skills, experience, and location. "
        "Use the provided portal context when helpful. If the user provides labeled candidate data like Candidate, "
        "Candidate Skills, Job Requirements, Experience, Location, or Profile, analyze it directly. "
        "If the message is unrelated to portal or career guidance, briefly redirect to the supported topics. "
        "Keep the answer practical and structured. It is okay to use short section headers inside reply. "
        "Do not invent candidate facts that are not present. Make salary estimates clearly approximate. "
        "Return valid JSON only with keys reply and suggestions. reply must be concise but useful. suggestions must "
        "be an array of 2 or 3 short follow-up prompts related to portal or career guidance."
    )
    current_request = req.message.strip()
    context_payload = json.dumps(chat_context, ensure_ascii=True)
    request_message = (
        "Current portal context:\n"
        f"{context_payload}\n\n"
        "Current user request:\n"
        f"{current_request}"
    )

    try:
        response = requests.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {OPENAI_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": OPENAI_CHAT_MODEL,
                "temperature": 0.4,
                "messages": [
                    {"role": "system", "content": system_message},
                    *conversation_history,
                    {"role": "user", "content": request_message},
                ],
            },
            timeout=30,
        )
        response.raise_for_status()
        data = response.json()
        raw_content = data["choices"][0]["message"]["content"]
        parsed_chat = parse_json_payload(raw_content)

        return normalize_chat_payload(parsed_chat, fallback_response)
    except Exception as error:
        return {
            **fallback_response,
            "message": f"AI chat failed: {error}",
        }
