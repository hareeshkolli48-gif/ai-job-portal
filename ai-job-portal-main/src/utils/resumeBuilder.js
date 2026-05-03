const STORAGE_PREFIX = "jobie-resume-builder-v1";
const PDF_PAGE_WIDTH = 612;
const PDF_PAGE_HEIGHT = 792;
const PDF_MARGIN_X = 48;
const PDF_TOP_Y = 748;
const PDF_LINE_HEIGHT = 15;
const PDF_MAX_CHARS = 86;
const PDF_FONT_SIZE = 11;

export function getDefaultResumeBuilderForm(user) {
  return {
    fullName: user?.name || "",
    email: user?.email || "",
    phone: "",
    location: user?.location || "",
    portfolio: "",
    targetRole: user?.title || "",
    summarySeed: "",
    education: "",
    experience: "",
    projects: "",
    skills: "",
    certifications: "",
    achievements: "",
    jobDescription: "",
  };
}

function getStorageKey(userEmail) {
  return `${STORAGE_PREFIX}:${(userEmail || "guest").trim().toLowerCase()}`;
}

export function loadResumeBuilder(userEmail, user) {
  const fallback = {
    formValues: getDefaultResumeBuilderForm(user),
    generatedResume: null,
    generatedSignature: "",
    generationSource: "",
  };

  try {
    const rawValue = window.localStorage.getItem(getStorageKey(userEmail));

    if (!rawValue) {
      return fallback;
    }

    const parsed = JSON.parse(rawValue);

    return {
      formValues: {
        ...fallback.formValues,
        ...(parsed?.formValues || {}),
      },
      generatedResume: parsed?.generatedResume || null,
      generatedSignature: parsed?.generatedSignature || "",
      generationSource: parsed?.generationSource || "",
    };
  } catch {
    return fallback;
  }
}

export function saveResumeBuilder(userEmail, payload) {
  try {
    window.localStorage.setItem(getStorageKey(userEmail), JSON.stringify(payload));
  } catch {
    // Ignore local storage write issues and keep the builder usable.
  }
}

export function clearResumeBuilder(userEmail) {
  try {
    window.localStorage.removeItem(getStorageKey(userEmail));
  } catch {
    // Ignore local storage cleanup issues.
  }
}

function splitItems(value, allowCommas = false) {
  if (!value) {
    return [];
  }

  const normalized = value.replace(/\r/g, "\n").trim();
  const parts =
    allowCommas && !normalized.includes("\n")
      ? normalized.split(/[,;]+/)
      : normalized.split(/\n+/);

  return parts
    .map((item) => item.trim().replace(/^[-*]\s*/, ""))
    .filter(Boolean);
}

function titleCaseKeyword(keyword) {
  return keyword
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function extractJobKeywords(jobDescription) {
  if (!jobDescription.trim()) {
    return [];
  }

  const stopWords = new Set([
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
  ]);

  const matches = jobDescription.toLowerCase().match(/[a-z][a-z0-9+.#/-]{2,}/g) || [];
  const seen = new Set();
  const keywords = [];

  matches.forEach((match) => {
    if (stopWords.has(match) || seen.has(match)) {
      return;
    }

    seen.add(match);
    keywords.push(titleCaseKeyword(match));
  });

  return keywords.slice(0, 10);
}

function buildSummary(formValues, skillList, keywords) {
  if (formValues.summarySeed.trim()) {
    return formValues.summarySeed.trim();
  }

  const fullName = formValues.fullName.trim() || "This candidate";
  const targetRole = formValues.targetRole.trim();
  const summaryParts = [];

  if (targetRole) {
    summaryParts.push(`${fullName} is an emerging ${targetRole} candidate building an ATS-ready resume for targeted opportunities.`);
  } else {
    summaryParts.push(`${fullName} is building an ATS-friendly resume for current job opportunities.`);
  }

  if (skillList.length) {
    summaryParts.push(`Core strengths include ${skillList.slice(0, 6).join(", ")}.`);
  }

  if (keywords.length) {
    summaryParts.push(`The resume is aligned to keywords such as ${keywords.slice(0, 5).join(", ")}.`);
  }

  if (formValues.experience.trim()) {
    summaryParts.push("Experience highlights can be shaped into concise, action-focused bullets with measurable impact.");
  } else if (formValues.projects.trim()) {
    summaryParts.push("Project work demonstrates practical execution, problem solving, and relevant technical exposure.");
  }

  return summaryParts.join(" ");
}

function buildAtsTips(formValues, skillList, keywords) {
  const tips = [];

  if (!formValues.targetRole.trim()) {
    tips.push("Add a target role so the summary matches one job direction.");
  }

  if (keywords.length) {
    tips.push(`Mirror job-description keywords like ${keywords.slice(0, 4).join(", ")} in your skills and experience.`);
  }

  if (skillList.length < 5) {
    tips.push("List more role-relevant tools, technologies, and domain skills.");
  }

  if (!formValues.experience.trim() && !formValues.projects.trim()) {
    tips.push("Add project or internship bullets with action verbs and outcomes.");
  }

  if (!formValues.education.trim()) {
    tips.push("Include degree, college, and year to complete the ATS profile.");
  }

  return tips.slice(0, 4);
}

function withFallbackItems(items, fallbackText) {
  return items.length ? items : [fallbackText];
}

function buildContactLines(formValues) {
  return [
    `Phone: ${formValues.phone.trim() || "Not provided"}`,
    `Email: ${formValues.email.trim() || "Not provided"}`,
    `Location: ${formValues.location.trim() || "Not provided"}`,
    `LinkedIn: ${formValues.portfolio.trim() || "Not provided"}`,
  ];
}

function buildFullText(resume) {
  const lines = [resume.headline, "", ...resume.contact, "", "---", "", "PROFESSIONAL SUMMARY", resume.summary, "", "---", "", "SKILLS", ""];

  resume.skills.forEach((item) => {
    lines.push(`- ${item}`);
  });

  lines.push("", "---", "", "EXPERIENCE", "");
  resume.experience.forEach((item) => {
    lines.push(`- ${item}`);
  });

  lines.push("", "---", "", "PROJECTS", "");
  resume.projects.forEach((item) => {
    lines.push(`- ${item}`);
  });

  lines.push("", "---", "", "EDUCATION", "");
  resume.education.forEach((item) => {
    lines.push(`- ${item}`);
  });

  return lines.join("\n").trim();
}

export function buildLocalResume(formValues) {
  const skillList = withFallbackItems(
    splitItems(formValues.skills, true),
    "Add role-specific skills"
  );
  const keywords = extractJobKeywords(formValues.jobDescription);
  const educationItems = withFallbackItems(
    splitItems(formValues.education),
    "Add degree, college name, and year"
  );
  const experienceItems = withFallbackItems(
    splitItems(formValues.experience),
    "Add action-based experience bullet with tools and measurable results"
  );
  const projectItems = withFallbackItems(
    splitItems(formValues.projects),
    "Add project description, technologies used, and outcome"
  );

  const resume = {
    headline: formValues.fullName.trim() || "Candidate Name",
    summary: buildSummary(formValues, skillList, keywords),
    contact: buildContactLines(formValues),
    skills: skillList,
    experience: experienceItems,
    projects: projectItems,
    education: educationItems,
    atsTips: buildAtsTips(formValues, skillList, keywords),
    keywords,
  };

  return {
    ...resume,
    fullText: buildFullText(resume),
  };
}

export function hasResumeBuilderInput(formValues) {
  if (!formValues.fullName.trim()) {
    return false;
  }

  return [
    formValues.targetRole,
    formValues.summarySeed,
    formValues.education,
    formValues.experience,
    formValues.projects,
    formValues.skills,
    formValues.jobDescription,
  ].some((value) => value.trim());
}

export function getResumeBuilderSignature(formValues) {
  return JSON.stringify(formValues);
}

function sanitizePdfText(value) {
  return value
    .normalize("NFKD")
    .replace(/[^\x20-\x7E\n]/g, "")
    .replace(/\t/g, "  ");
}

function wrapLine(line, maxChars) {
  if (!line) {
    return [""];
  }

  const bulletPrefix = line.startsWith("- ") ? "- " : "";
  const continuationPrefix = bulletPrefix ? "  " : "";
  const plainLine = bulletPrefix ? line.slice(2) : line;
  const words = plainLine.split(/\s+/).filter(Boolean);

  if (!words.length) {
    return [line];
  }

  const wrapped = [];
  let current = bulletPrefix;

  words.forEach((word) => {
    const nextValue = current.trim().length ? `${current}${current.endsWith(" ") ? "" : " "}${word}` : `${bulletPrefix}${word}`;

    if (nextValue.length > maxChars && current.trim().length) {
      wrapped.push(current.trimEnd());
      current = `${continuationPrefix}${word}`;
      return;
    }

    current = nextValue;
  });

  if (current.trim().length) {
    wrapped.push(current.trimEnd());
  }

  return wrapped;
}

function escapePdfText(value) {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildPdfContent(lines) {
  const contentLines = ["BT", `/F1 ${PDF_FONT_SIZE} Tf`, `${PDF_LINE_HEIGHT} TL`, `1 0 0 1 ${PDF_MARGIN_X} ${PDF_TOP_Y} Tm`];

  lines.forEach((line, index) => {
    const escaped = escapePdfText(line);

    if (index === 0) {
      contentLines.push(`(${escaped}) Tj`);
    } else {
      contentLines.push("T*");
      contentLines.push(`(${escaped}) Tj`);
    }
  });

  contentLines.push("ET");
  return contentLines.join("\n");
}

function buildPdfDocument(text) {
  const normalizedLines = sanitizePdfText(text)
    .split("\n")
    .flatMap((line) => wrapLine(line, PDF_MAX_CHARS));
  const linesPerPage = Math.floor((PDF_TOP_Y - 60) / PDF_LINE_HEIGHT);
  const pages = [];

  for (let start = 0; start < normalizedLines.length; start += linesPerPage) {
    pages.push(normalizedLines.slice(start, start + linesPerPage));
  }

  if (!pages.length) {
    pages.push(["Resume"]);
  }

  const kids = [];
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj",
    "2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj",
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj",
  ];

  pages.forEach((pageLines, index) => {
    const pageObjectNumber = 4 + index * 2;
    const contentObjectNumber = pageObjectNumber + 1;
    const contentStream = buildPdfContent(pageLines);

    kids.push(`${pageObjectNumber} 0 R`);
    objects.push(
      `${pageObjectNumber} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PAGE_WIDTH} ${PDF_PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectNumber} 0 R >>\nendobj`
    );
    objects.push(
      `${contentObjectNumber} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj`
    );
  });

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>\nendobj`;

  let pdf = "%PDF-1.4\n";
  const offsets = [0];

  objects.forEach((objectText) => {
    offsets.push(pdf.length);
    pdf += `${objectText}\n`;
  });

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";

  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}

function slugifyFileName(value) {
  return (value || "resume")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "resume";
}

export function downloadResumePdf(text, fullName) {
  const pdfContent = buildPdfDocument(text);
  const blob = new Blob([pdfContent], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${slugifyFileName(fullName)}-ats-resume.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
