import { allJobs } from "../data/portalData";

const SECTION_ALIASES = {
  "candidate profile": "profile",
  "candidate skills": "candidateSkills",
  "job requirements": "jobRequirements",
  "job skills": "jobRequirements",
  "previous interests": "interests",
  candidate: "profile",
  profile: "profile",
  skills: "skills",
  experience: "experience",
  location: "location",
  interests: "interests",
};

const SECTION_PATTERN =
  /(candidate profile|candidate skills|job requirements|job skills|previous interests|candidate|profile|skills|experience|location|interests)\s*:\s*/i;

const PLACEHOLDER_PATTERN = /^\{[^{}]+\}$/;

const CAREER_KEYWORDS = [
  "candidate",
  "career path",
  "salary",
  "job roles",
  "job role",
  "missing skills",
  "skill gap",
  "job requirements",
  "compare my skills",
  "compare candidate skills",
  "suggest roles",
  "experience",
];

const EXTRA_SKILL_KEYWORDS = {
  React: ["react", "reactjs", "react.js"],
  JavaScript: ["javascript", "js", "ecmascript"],
  TypeScript: ["typescript", "ts"],
  HTML: ["html", "html5"],
  CSS: ["css", "css3"],
  "Tailwind CSS": ["tailwind", "tailwind css"],
  "Responsive Design": ["responsive design", "mobile first"],
  Accessibility: ["accessibility", "wcag", "a11y"],
  "Node.js": ["node.js", "nodejs", "node"],
  "Express.js": ["express", "express.js"],
  PostgreSQL: ["postgresql", "postgres"],
  SQL: ["sql", "mysql", "sqlite"],
  "API Design": ["api design", "rest api", "api development"],
  "System Design": ["system design", "architecture", "microservices"],
  Python: ["python"],
  "Data Analysis": ["data analysis", "analytics", "data visualization"],
  "Machine Learning": ["machine learning", "ml"],
  "Prompt Engineering": ["prompt engineering", "llm", "large language model"],
  ETL: ["etl", "data pipeline", "pipelines"],
  Figma: ["figma"],
  "User Research": ["user research", "ux research"],
  Wireframing: ["wireframing", "wireframes"],
  Prototyping: ["prototyping", "prototype"],
  "Design Systems": ["design systems", "design system", "component library"],
  Docker: ["docker", "containers", "containerization"],
  AWS: ["aws", "amazon web services"],
  Kubernetes: ["kubernetes", "k8s"],
  "CI/CD": ["ci/cd", "continuous integration", "continuous deployment"],
  Leadership: ["leadership", "mentoring", "mentor", "team lead"],
  Communication: ["communication", "collaboration", "stakeholder management"],
  "Product Strategy": ["product strategy", "roadmap", "prioritization"],
};

const SKILL_LIBRARY = Object.entries(EXTRA_SKILL_KEYWORDS).map(([name, keywords]) => ({
  name,
  keywords,
}));

const CAREER_PATHS = {
  "Frontend Engineer": [
    "Junior Frontend Developer",
    "Frontend Engineer",
    "Senior Frontend Engineer",
    "Frontend Lead",
  ],
  "Backend Developer": [
    "Junior Backend Developer",
    "Backend Developer",
    "Senior Backend Engineer",
    "Platform Lead",
  ],
  "Database Programmer": [
    "Database Intern",
    "Database Programmer",
    "Senior Database Engineer",
    "Data Platform Lead",
  ],
  "AI Product Analyst": [
    "Data Analyst",
    "AI Product Analyst",
    "Senior Product Analyst",
    "AI Product Manager",
  ],
  "Intern UX Designer": [
    "UX Design Intern",
    "UX Designer",
    "Senior Product Designer",
    "Design Lead",
  ],
};

const REGION_BANDS = {
  india: {
    currency: "INR LPA",
    levels: {
      entry: [4, 8],
      junior: [6, 12],
      mid: [10, 20],
      senior: [18, 32],
      lead: [28, 45],
    },
  },
  uk: {
    currency: "GBP/year",
    levels: {
      entry: [28000, 38000],
      junior: [35000, 50000],
      mid: [50000, 70000],
      senior: [70000, 95000],
      lead: [90000, 120000],
    },
  },
  us: {
    currency: "USD/year",
    levels: {
      entry: [65000, 90000],
      junior: [80000, 115000],
      mid: [110000, 150000],
      senior: [140000, 190000],
      lead: [170000, 230000],
    },
  },
  europe: {
    currency: "EUR/year",
    levels: {
      entry: [32000, 45000],
      junior: [40000, 58000],
      mid: [55000, 80000],
      senior: [75000, 105000],
      lead: [95000, 130000],
    },
  },
  global: {
    currency: "USD/year",
    levels: {
      entry: [45000, 70000],
      junior: [65000, 95000],
      mid: [90000, 130000],
      senior: [120000, 170000],
      lead: [150000, 210000],
    },
  },
};

const CATEGORY_MULTIPLIERS = {
  frontend: 1,
  backend: 1.1,
  data: 1.18,
  design: 0.95,
  fullstack: 1.15,
};

function normalizeText(value = "") {
  return value.toLowerCase().replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function dedupe(values) {
  const seen = new Set();

  return values.filter((value) => {
    const cleaned = value?.toString().trim();

    if (!cleaned) {
      return false;
    }

    const key = cleaned.toLowerCase();

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function keywordInText(text, keyword) {
  const normalizedText = normalizeText(text);
  const normalizedKeyword = normalizeText(keyword);

  if (!normalizedText || !normalizedKeyword) {
    return false;
  }

  const pattern = new RegExp(
    `(^|[^a-z0-9+#.])${normalizedKeyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[^a-z0-9+#.]|$)`,
    "i"
  );

  return pattern.test(normalizedText);
}

function extractSections(message) {
  const sections = {};
  const matches = Array.from(
    message.matchAll(
      /(candidate profile|candidate skills|job requirements|job skills|previous interests|candidate|profile|skills|experience|location|interests)\s*:\s*/gi
    )
  );

  matches.forEach((match, index) => {
    const rawLabel = match[1].toLowerCase();
    const label = SECTION_ALIASES[rawLabel];
    const start = match.index + match[0].length;
    const end = index < matches.length - 1 ? matches[index + 1].index : message.length;
    const value = message.slice(start, end).trim().replace(/^[,\s]+|[,\s]+$/g, "");

    if (!label || !value || PLACEHOLDER_PATTERN.test(value)) {
      return;
    }

    sections[label] = sections[label] ? `${sections[label]}\n${value}` : value;
  });

  return sections;
}

function parseSkillList(rawValue) {
  return dedupe(
    rawValue
      .split(/[\n,;|/]+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const normalizedItem = normalizeText(item);
        const match = SKILL_LIBRARY.find(
          (skill) =>
            normalizeText(skill.name) === normalizedItem ||
            skill.keywords.some((keyword) => keywordInText(normalizedItem, keyword))
        );

        return match ? match.name : item;
      })
  );
}

function detectSkillsFromText(text) {
  return dedupe(
    SKILL_LIBRARY.filter((skill) =>
      skill.keywords.some((keyword) => keywordInText(text, keyword))
    ).map((skill) => skill.name)
  );
}

function extractExperienceYears(text) {
  const match = text.match(/(\d+(?:\.\d+)?)\s*\+?\s*(years|year|yrs|yr)/i);
  return match ? Number(match[1]) : 0;
}

function detectRegion(location) {
  const normalized = normalizeText(location);

  if (
    ["india", "bengaluru", "bangalore", "hyderabad", "pune", "chennai", "mumbai", "delhi"].some(
      (token) => normalized.includes(token)
    )
  ) {
    return "india";
  }

  if (
    ["england", "uk", "united kingdom", "london", "manchester", "liverpool", "leeds", "bristol"].some(
      (token) => normalized.includes(token)
    )
  ) {
    return "uk";
  }

  if (
    ["united states", "usa", "new york", "california", "san francisco", "seattle", "austin"].some(
      (token) => normalized.includes(token)
    )
  ) {
    return "us";
  }

  if (["europe", "germany", "france", "netherlands", "spain", "italy"].some((token) => normalized.includes(token))) {
    return "europe";
  }

  return "global";
}

function getLevel(experienceYears) {
  if (experienceYears < 1) {
    return "entry";
  }

  if (experienceYears < 3) {
    return "junior";
  }

  if (experienceYears < 6) {
    return "mid";
  }

  if (experienceYears < 9) {
    return "senior";
  }

  return "lead";
}

function getJobCategory(job) {
  const title = normalizeText(job.title);

  if (title.includes("frontend")) {
    return "frontend";
  }

  if (title.includes("backend")) {
    return "backend";
  }

  if (title.includes("designer")) {
    return "design";
  }

  if (title.includes("analyst") || title.includes("database")) {
    return "data";
  }

  return "fullstack";
}

function formatSalary(region, low, high) {
  if (region === "india") {
    return `INR ${low}-${high} LPA`;
  }

  const currencyCode = REGION_BANDS[region].currency.split("/")[0];
  return `${currencyCode} ${low.toLocaleString()} - ${high.toLocaleString()} per year`;
}

function buildImprovementTip(skill) {
  const tips = {
    TypeScript: "Add strict typing to one shipped project and explain your data models.",
    Accessibility: "Run accessibility audits and improve keyboard navigation, labels, and contrast.",
    "Responsive Design": "Create one mobile-first case study with multiple breakpoints.",
    "Node.js": "Build one backend service with validation, routing, and deployment notes.",
    "Express.js": "Create a REST API with middleware, auth, and tested endpoints.",
    "API Design": "Practice versioning, validation, pagination, and clear API docs.",
    "System Design": "Study scaling basics and diagram how your app grows under load.",
    Python: "Use Python in an analytics, automation, or API project with clean modules.",
    SQL: "Practice joins, aggregations, filtering, and reporting queries on realistic data.",
    "Machine Learning": "Complete one end-to-end ML case study and explain feature choices.",
    Figma: "Publish cleaner Figma flows with reusable components and annotations.",
    Docker: "Containerize one project locally and document the setup clearly.",
    AWS: "Deploy one small service and explain the architecture and cost choices.",
  };

  return tips[skill] || `Build one focused project that demonstrates ${skill} with measurable outcomes.`;
}

export function isCareerAnalysisRequest(message) {
  const normalized = normalizeText(message);

  if (!normalized) {
    return false;
  }

  return SECTION_PATTERN.test(message) || CAREER_KEYWORDS.some((keyword) => normalized.includes(keyword));
}

export function buildCareerFallbackResponse(message, options = {}) {
  if (!isCareerAnalysisRequest(message)) {
    return null;
  }

  const sections = extractSections(message);
  const recentInterestTitles = (options.recentApplications || [])
    .map((application) => application?.title?.toString().trim())
    .filter(Boolean);
  const profileText =
    sections.profile ||
    (!SECTION_PATTERN.test(message) ? message.trim() : "") ||
    [options.user?.title, options.user?.company, options.user?.location].filter(Boolean).join(" ");
  const candidateSkills = dedupe([
    ...parseSkillList([sections.candidateSkills, sections.skills].filter(Boolean).join("\n")),
    ...detectSkillsFromText([profileText, sections.candidateSkills, sections.skills].filter(Boolean).join("\n")),
  ]);
  const jobRequirements = parseSkillList(sections.jobRequirements || "");
  const interests = dedupe([
    ...(sections.interests ? parseSkillList(sections.interests) : []),
    ...recentInterestTitles,
  ]);
  const experienceYears = extractExperienceYears(sections.experience || profileText || message);
  const containsOnlyPlaceholders =
    message.includes("{") &&
    message.includes("}") &&
    !Object.keys(sections).length &&
    !candidateSkills.length &&
    !jobRequirements.length;

  if (containsOnlyPlaceholders) {
    return {
      reply:
        "Replace placeholders like {user_profile}, {user_skills}, {job_skills}, {experience}, and {location} with real values, then I can suggest roles, compare skills, map a career path, and estimate salary.",
      suggestions: [
        "Candidate: React developer with 2 years experience in dashboards and UI work. Suggest 5 relevant job roles.",
        "Candidate Skills: React, JavaScript, CSS. Job Requirements: React, TypeScript, Accessibility.",
        "Skills: Python, SQL. Experience: 2 years. Location: Bengaluru, India. Estimate salary range.",
      ],
    };
  }

  const scoredJobs = [...allJobs]
    .map((job) => {
      const matchedSkills = job.skills.filter((skill) =>
        candidateSkills.some((candidateSkill) => candidateSkill.toLowerCase() === skill.toLowerCase())
      );
      const missingSkills = job.skills.filter((skill) => !matchedSkills.includes(skill));
      const keywordHits =
        Number(keywordInText(profileText, job.title)) +
        Number(keywordInText(profileText, job.department)) +
        Number(keywordInText(profileText, job.summary));
      const interestHits = interests.reduce(
        (score, interest) => score + Number(keywordInText(interest, job.title)),
        0
      );

      return {
        ...job,
        matchedSkills,
        missingSkills,
        score: matchedSkills.length * 18 + keywordHits * 8 + interestHits * 6,
      };
    })
    .sort((leftJob, rightJob) => rightJob.score - leftJob.score);

  const topJobs = scoredJobs.slice(0, 5);
  const topJob = topJobs[0] || allJobs[0];
  const normalized = normalizeText(message);
  const wantsRoles =
    normalized.includes("job roles") ||
    normalized.includes("suggest roles") ||
    normalized.includes("recommend roles") ||
    normalized.includes("relevant job roles");
  const wantsSkillGap =
    Boolean(jobRequirements.length) ||
    normalized.includes("job requirements") ||
    normalized.includes("missing skills") ||
    normalized.includes("skill gap") ||
    normalized.includes("compare");
  const wantsCareerPath =
    normalized.includes("career path") || normalized.includes("next roles");
  const wantsSalary =
    normalized.includes("salary") || normalized.includes("compensation");

  const sectionsOut = [];

  if (wantsRoles || (!wantsSkillGap && !wantsCareerPath && !wantsSalary)) {
    const roleLines = topJobs.length
      ? topJobs.map((job, index) => {
          const evidence = (job.matchedSkills.slice(0, 3).join(", ") || job.skills.slice(0, 2).join(", "));
          return `${index + 1}. ${job.title}: strongest overlap in ${evidence}.`;
        })
      : [
          "1. Frontend Engineer",
          "2. Backend Developer",
          "3. AI Product Analyst",
          "4. Database Programmer",
          "5. UX Designer",
        ];

    sectionsOut.push(["Relevant job roles", ...roleLines].join("\n"));
  }

  if (wantsSkillGap) {
    const requirementSet = jobRequirements.length ? jobRequirements : topJob.skills;
    const matched = requirementSet.filter((skill) =>
      candidateSkills.some((candidateSkill) => candidateSkill.toLowerCase() === skill.toLowerCase())
    );
    const missing = requirementSet.filter((skill) => !matched.includes(skill));
    const tipText = missing.slice(0, 3).map((skill) => buildImprovementTip(skill)).join(" ");

    sectionsOut.push(
      [
        "Skill-gap comparison",
        `Matched skills: ${matched.length ? matched.join(", ") : "No direct overlap found yet."}`,
        `Missing skills: ${missing.length ? missing.join(", ") : "No major gaps in the provided requirements."}`,
        tipText ? `How to improve: ${tipText}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  if (wantsCareerPath) {
    const path = CAREER_PATHS[topJob.title] || [
      "Junior Specialist",
      topJob.title,
      `Senior ${topJob.title}`,
      "Team Lead",
    ];
    const visiblePath =
      experienceYears < 1 ? path.slice(0, 3) : experienceYears < 4 ? path.slice(1, 4) : path.slice(-3);
    const growthSkills = dedupe([...topJob.missingSkills.slice(0, 3), ...topJob.skills.slice(0, 3)]);

    sectionsOut.push(
      [
        "Career path",
        visiblePath.join(" -> "),
        `Skills to build next: ${growthSkills.join(", ")}`,
      ].join("\n")
    );
  }

  if (wantsSalary) {
    const region = detectRegion(sections.location || options.user?.location || "");
    const level = getLevel(experienceYears);
    const [lowBase, highBase] = REGION_BANDS[region].levels[level];
    const multiplier = CATEGORY_MULTIPLIERS[getJobCategory(topJob)] || 1;
    const low = Math.round(lowBase * multiplier);
    const high = Math.round(highBase * multiplier);
    const locationLabel = sections.location || options.user?.location || "your location";

    sectionsOut.push(
      [
        "Salary estimate",
        `For a ${topJob.title} profile in ${locationLabel}, a realistic range is ${formatSalary(region, low, high)}.`,
        "Range depends on company tier, interview strength, portfolio proof, and the gaps you close next.",
      ].join("\n")
    );
  }

  return {
    reply: sectionsOut.join("\n\n"),
    suggestions: [
      "Suggest 5 job roles from this candidate profile.",
      "Compare my skills with a job description and list the gaps.",
      "Suggest a career path and salary range for this profile.",
    ],
  };
}
