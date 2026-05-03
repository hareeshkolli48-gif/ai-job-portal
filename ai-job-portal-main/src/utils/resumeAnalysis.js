import { allJobs } from "../data/portalData";

const STORAGE_PREFIX = "jobie-resume-analysis-v1";

const CATEGORY_META = [
  { label: "Frontend", color: "#4f2bd8" },
  { label: "Backend", color: "#57a4ff" },
  { label: "Data & AI", color: "#23c892" },
  { label: "Design", color: "#ff9a1f" },
  { label: "Cloud & DevOps", color: "#8fcf37" },
  { label: "Collaboration", color: "#f06292" },
];

const SKILL_LIBRARY = [
  { name: "React", category: "Frontend", keywords: ["react", "react.js", "reactjs"] },
  { name: "JavaScript", category: "Frontend", keywords: ["javascript", "ecmascript"] },
  { name: "TypeScript", category: "Frontend", keywords: ["typescript"] },
  { name: "HTML", category: "Frontend", keywords: ["html", "html5"] },
  { name: "CSS", category: "Frontend", keywords: ["css", "css3"] },
  { name: "Tailwind CSS", category: "Frontend", keywords: ["tailwind", "tailwind css"] },
  {
    name: "Responsive Design",
    category: "Frontend",
    keywords: ["responsive design", "responsive ui", "mobile first"],
  },
  { name: "Accessibility", category: "Frontend", keywords: ["accessibility", "wcag", "a11y"] },
  { name: "Node.js", category: "Backend", keywords: ["node.js", "nodejs"] },
  { name: "Express.js", category: "Backend", keywords: ["express.js", "express"] },
  { name: "PostgreSQL", category: "Backend", keywords: ["postgresql", "postgres"] },
  { name: "SQL", category: "Backend", keywords: ["sql", "mysql", "sqlite"] },
  { name: "API Design", category: "Backend", keywords: ["api design", "rest api", "api development"] },
  {
    name: "System Design",
    category: "Backend",
    keywords: ["system design", "software architecture", "microservices"],
  },
  { name: "Python", category: "Data & AI", keywords: ["python"] },
  {
    name: "Data Analysis",
    category: "Data & AI",
    keywords: ["data analysis", "analytics", "data visualization"],
  },
  { name: "Machine Learning", category: "Data & AI", keywords: ["machine learning", "ml"] },
  {
    name: "Prompt Engineering",
    category: "Data & AI",
    keywords: ["prompt engineering", "llm", "large language model"],
  },
  { name: "ETL", category: "Data & AI", keywords: ["etl", "data pipeline", "pipelines"] },
  { name: "Figma", category: "Design", keywords: ["figma"] },
  { name: "User Research", category: "Design", keywords: ["user research", "ux research"] },
  { name: "Wireframing", category: "Design", keywords: ["wireframe", "wireframing"] },
  { name: "Prototyping", category: "Design", keywords: ["prototype", "prototyping"] },
  {
    name: "Design Systems",
    category: "Design",
    keywords: ["design system", "component library", "design tokens"],
  },
  { name: "Docker", category: "Cloud & DevOps", keywords: ["docker", "containerization", "containers"] },
  { name: "AWS", category: "Cloud & DevOps", keywords: ["aws", "amazon web services"] },
  { name: "Kubernetes", category: "Cloud & DevOps", keywords: ["kubernetes", "k8s"] },
  {
    name: "CI/CD",
    category: "Cloud & DevOps",
    keywords: ["ci/cd", "continuous integration", "continuous deployment"],
  },
  {
    name: "Leadership",
    category: "Collaboration",
    keywords: ["leadership", "team lead", "mentoring", "mentor"],
  },
  {
    name: "Communication",
    category: "Collaboration",
    keywords: ["communication", "collaboration", "stakeholder management"],
  },
  {
    name: "Product Strategy",
    category: "Collaboration",
    keywords: ["product strategy", "roadmap", "prioritization"],
  },
];

function getStorageKey(userEmail) {
  return `${STORAGE_PREFIX}:${userEmail || "guest"}`;
}

function readStorage(key) {
  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue ? JSON.parse(rawValue) : null;
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countKeywordMatches(text, keyword) {
  const expression = new RegExp(`(^|[^a-z0-9+#.])${escapeRegExp(keyword)}(?=[^a-z0-9+#.]|$)`, "gi");
  return [...text.matchAll(expression)].length;
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatTimestamp(isoValue) {
  try {
    return new Date(isoValue).toLocaleString();
  } catch (error) {
    return isoValue;
  }
}

function getFitLabel(score) {
  if (score >= 85) {
    return "Strong fit";
  }

  if (score >= 65) {
    return "Good fit";
  }

  if (score >= 45) {
    return "Potential fit";
  }

  return "Needs growth";
}

function detectSkills(text) {
  return SKILL_LIBRARY.map((skill) => {
    const count = skill.keywords.reduce(
      (highestCount, keyword) => Math.max(highestCount, countKeywordMatches(text, keyword)),
      0
    );

    return {
      ...skill,
      count,
    };
  })
    .filter((skill) => skill.count > 0)
    .sort((leftSkill, rightSkill) => {
      if (rightSkill.count !== leftSkill.count) {
        return rightSkill.count - leftSkill.count;
      }

      return leftSkill.name.localeCompare(rightSkill.name);
    });
}

function buildCategoryPerformance(detectedSkills) {
  return CATEGORY_META.map((category) => {
    const categorySkills = detectedSkills.filter((skill) => skill.category === category.label);
    const uniqueMatches = categorySkills.length;
    const totalMentions = categorySkills.reduce(
      (totalCount, skill) => totalCount + Math.min(skill.count, 3),
      0
    );
    const score = uniqueMatches
      ? Math.min(100, Math.round(uniqueMatches * 18 + totalMentions * 6 + 4))
      : 0;

    return {
      ...category,
      score,
      uniqueMatches,
    };
  });
}

function buildMatchResults(detectedSkills, jobs) {
  const skillMap = new Map(detectedSkills.map((skill) => [skill.name, skill]));

  return jobs
    .filter((job) => Array.isArray(job.skills) && job.skills.length > 0)
    .map((job) => {
      const matchedSkills = job.skills.filter((skillName) => skillMap.has(skillName));
      const missingSkills = job.skills.filter((skillName) => !skillMap.has(skillName));
      const evidenceScore = matchedSkills.reduce(
        (totalScore, skillName) => totalScore + Math.min(skillMap.get(skillName)?.count || 0, 2),
        0
      );
      const coverageScore = matchedSkills.length / job.skills.length;
      const score = Math.min(
        100,
        Math.round(coverageScore * 88 + (evidenceScore / (job.skills.length * 2)) * 12)
      );

      return {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        type: job.type,
        score,
        fitLabel: getFitLabel(score),
        matchedSkills,
        missingSkills,
      };
    })
    .sort((leftJob, rightJob) => rightJob.score - leftJob.score);
}

function buildFocusSkills(matchedJobs) {
  const frequencyMap = new Map();

  matchedJobs.slice(0, 4).forEach((job) => {
    job.missingSkills.forEach((skillName) => {
      frequencyMap.set(skillName, (frequencyMap.get(skillName) || 0) + 1);
    });
  });

  return [...frequencyMap.entries()]
    .sort((leftSkill, rightSkill) => {
      if (rightSkill[1] !== leftSkill[1]) {
        return rightSkill[1] - leftSkill[1];
      }

      return leftSkill[0].localeCompare(rightSkill[0]);
    })
    .slice(0, 5)
    .map(([skillName]) => skillName);
}

function formatBytes(fileSize) {
  if (!fileSize) {
    return "0 KB";
  }

  const sizeInKilobytes = fileSize / 1024;

  if (sizeInKilobytes < 1024) {
    return `${Math.max(1, Math.round(sizeInKilobytes))} KB`;
  }

  return `${(sizeInKilobytes / 1024).toFixed(1)} MB`;
}

export async function extractResumeText(file) {
  if (!file) {
    throw new Error("Select a PDF or TXT resume to analyze.");
  }

  const isPdfFile = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isTextFile =
    file.type.startsWith("text/") || /\.(txt|md|rtf)$/i.test(file.name.toLowerCase());

  if (isPdfFile) {
    const pdfjsLib = await import("pdfjs-dist/webpack.mjs");
    const fileBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(fileBuffer) });
    const pdfDocument = await loadingTask.promise;
    let collectedText = "";

    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");

      collectedText += ` ${pageText}`;
    }

    const normalizedPdfText = normalizeText(collectedText);

    if (normalizedPdfText.length < 40) {
      throw new Error("This PDF does not contain enough readable text to analyze.");
    }

    return normalizedPdfText;
  }

  if (isTextFile) {
    const rawText = await file.text();
    const normalizedText = normalizeText(rawText);

    if (normalizedText.length < 40) {
      throw new Error("This text resume is too short to analyze reliably.");
    }

    return normalizedText;
  }

  throw new Error("Please upload a PDF or TXT resume file.");
}

export function analyzeResumeText(text, file, jobs = allJobs) {
  const normalizedText = normalizeText(text);
  const detectedSkills = detectSkills(normalizedText);
  const matchedJobs = buildMatchResults(detectedSkills, jobs);
  const categoryPerformance = buildCategoryPerformance(detectedSkills);
  const focusSkills = buildFocusSkills(matchedJobs);
  const topJob = matchedJobs[0] || null;
  const topThreeMatches = matchedJobs.slice(0, 3);
  const resumeStrengthScore = topThreeMatches.length
    ? Math.round(
        topThreeMatches.reduce((totalScore, job) => totalScore + job.score, 0) / topThreeMatches.length
      )
    : 0;

  return {
    fileName: file.name,
    fileType: file.type || "unknown",
    fileSizeLabel: formatBytes(file.size),
    uploadedAt: new Date().toISOString(),
    uploadedAtLabel: formatTimestamp(new Date().toISOString()),
    resumeStrengthScore,
    detectedSkills: detectedSkills.slice(0, 18),
    categoryPerformance,
    matchedJobs,
    focusSkills,
    bestMatchTitle: topJob ? `${topJob.title} at ${topJob.company}` : "No strong role yet",
    preview:
      normalizedText.length > 320 ? `${normalizedText.slice(0, 320).trim()}...` : normalizedText,
  };
}

export function loadResumeAnalysis(userEmail) {
  if (!userEmail) {
    return null;
  }

  return readStorage(getStorageKey(userEmail));
}

export function saveResumeAnalysis(userEmail, analysis) {
  if (!userEmail) {
    return;
  }

  writeStorage(getStorageKey(userEmail), analysis);
}

export function clearResumeAnalysis(userEmail) {
  if (!userEmail) {
    return;
  }

  window.localStorage.removeItem(getStorageKey(userEmail));
}
