export const dashboardStats = [
  { label: "Interviews Schedule", value: "86", tone: "purple", icon: "calendar" },
  { label: "Application Sent", value: "75", tone: "blue", icon: "send" },
  { label: "Profile Viewed", value: "45,673", tone: "green", icon: "eye" },
  { label: "AI Guidance", value: "24/7", tone: "lime", icon: "assistant" },
];

export const vacancyData = {
  "This Month": [
    { week: "Week 01", applications: 72, interviews: 24, rejected: 8 },
    { week: "Week 02", applications: 76, interviews: 43, rejected: 11 },
    { week: "Week 03", applications: 18, interviews: 26, rejected: 6 },
    { week: "Week 04", applications: 28, interviews: 35, rejected: 9 },
    { week: "Week 05", applications: 48, interviews: 24, rejected: 7 },
    { week: "Week 06", applications: 67, interviews: 32, rejected: 10 },
    { week: "Week 07", applications: 45, interviews: 16, rejected: 8 },
    { week: "Week 08", applications: 26, interviews: 39, rejected: 12 },
    { week: "Week 09", applications: 36, interviews: 0, rejected: 6 },
    { week: "Week 10", applications: 12, interviews: 0, rejected: 4 },
  ],
  "Last Month": [
    { week: "Week 01", applications: 41, interviews: 16, rejected: 4 },
    { week: "Week 02", applications: 58, interviews: 27, rejected: 7 },
    { week: "Week 03", applications: 46, interviews: 30, rejected: 5 },
    { week: "Week 04", applications: 22, interviews: 18, rejected: 6 },
    { week: "Week 05", applications: 32, interviews: 21, rejected: 8 },
    { week: "Week 06", applications: 39, interviews: 24, rejected: 9 },
    { week: "Week 07", applications: 35, interviews: 28, rejected: 6 },
    { week: "Week 08", applications: 50, interviews: 34, rejected: 10 },
    { week: "Week 09", applications: 44, interviews: 18, rejected: 8 },
    { week: "Week 10", applications: 59, interviews: 29, rejected: 11 },
  ],
  Quarter: [
    { week: "Week 01", applications: 61, interviews: 28, rejected: 9 },
    { week: "Week 02", applications: 72, interviews: 33, rejected: 11 },
    { week: "Week 03", applications: 66, interviews: 37, rejected: 10 },
    { week: "Week 04", applications: 54, interviews: 24, rejected: 12 },
    { week: "Week 05", applications: 69, interviews: 31, rejected: 8 },
    { week: "Week 06", applications: 63, interviews: 40, rejected: 13 },
    { week: "Week 07", applications: 77, interviews: 42, rejected: 9 },
    { week: "Week 08", applications: 68, interviews: 29, rejected: 7 },
    { week: "Week 09", applications: 74, interviews: 38, rejected: 10 },
    { week: "Week 10", applications: 80, interviews: 44, rejected: 12 },
  ],
};

export const skillBreakdown = [
  { label: "PHP", value: 66, color: "#ff9a1f" },
  { label: "Vue", value: 31, color: "#42b72a" },
  { label: "Laravel", value: 7, color: "#1ec8b0" },
];

export const activityFeed = [
  {
    id: 1,
    icon: "P",
    description: "Your application has accepted in 3 Vacancy",
    time: "12h ago",
  },
  {
    id: 2,
    icon: "M",
    description: "A recruiter replied to your Senior Programmer application",
    time: "15h ago",
  },
  {
    id: 3,
    icon: "N",
    description: "Database Programmer shortlist updated with 4 new candidates",
    time: "1 day ago",
  },
  {
    id: 4,
    icon: "S",
    description: "Monthly activity report generated for this workspace",
    time: "2 days ago",
  },
];

export const recommendedJobs = [
  {
    id: 1,
    company: "Maximoz Team",
    title: "Database Programmer",
    salary: "$14,000 - $25,000",
    summary:
      "Drive migration strategy, tune query performance, and support product teams with clean data pipelines.",
    type: "Remote",
    location: "London, England",
    department: "Engineering",
    brandColor: "#4258ff",
    skills: ["SQL", "PostgreSQL", "Python", "ETL", "Data Analysis", "Docker"],
  },
  {
    id: 2,
    company: "Klean n Clin Studios",
    title: "Senior Programmer",
    salary: "$14,000 - $25,000",
    summary:
      "Lead core platform delivery, mentor mid-level developers, and own release quality across web products.",
    type: "Part Time",
    location: "Manchester, England",
    department: "Product",
    brandColor: "#ff8a28",
    skills: ["JavaScript", "TypeScript", "React", "Node.js", "Leadership", "System Design"],
  },
  {
    id: 3,
    company: "Maximoz Team",
    title: "Intern UX Designer",
    salary: "$14,000 - $25,000",
    summary:
      "Translate requirements into polished interface flows and support design system improvements inside the portal.",
    type: "Full Time",
    location: "Bristol, England",
    department: "Design",
    brandColor: "#8d5bff",
    skills: ["Figma", "User Research", "Wireframing", "Design Systems", "Prototyping"],
  },
];

export const allJobs = [
  ...recommendedJobs,
  {
    id: 4,
    company: "Herman-Carter",
    title: "Frontend Engineer",
    salary: "$18,000 - $30,000",
    summary:
      "Build high-fidelity React experiences with strong motion, accessibility, and responsive system thinking.",
    type: "Hybrid",
    location: "Leeds, England",
    department: "Engineering",
    brandColor: "#23c6d6",
    skills: ["React", "JavaScript", "TypeScript", "CSS", "Accessibility", "Responsive Design"],
  },
  {
    id: 5,
    company: "Funk Inc.",
    title: "AI Product Analyst",
    salary: "$16,000 - $26,000",
    summary:
      "Turn product usage patterns into recommendations that improve candidate ranking and recruiter workflows.",
    type: "Remote",
    location: "Remote, Europe",
    department: "Analytics",
    brandColor: "#66c855",
    skills: ["Python", "Machine Learning", "Data Analysis", "SQL", "Product Strategy", "Prompt Engineering"],
  },
  {
    id: 6,
    company: "Williamson Inc",
    title: "Backend Developer",
    salary: "$17,000 - $28,000",
    summary:
      "Scale APIs, optimize pipelines, and keep hiring dashboards fast as data volume grows month over month.",
    type: "Full Time",
    location: "Liverpool, England",
    department: "Platform",
    brandColor: "#ffcc21",
    skills: ["Node.js", "Express.js", "PostgreSQL", "API Design", "Docker", "System Design"],
  },
];

export const featuredCompanies = [
  { id: 1, name: "Herman-Carter", vacancies: 21, color: "#4fd0dc" },
  { id: 2, name: "Funk Inc.", vacancies: 21, color: "#6fd264" },
  { id: 3, name: "Williamson Inc", vacancies: 21, color: "#ffd537" },
  { id: 4, name: "Donnelly Ltd.", vacancies: 21, color: "#ff4de7" },
  { id: 5, name: "Herman-Carter 2", vacancies: 21, color: "#a46cda" },
];

export const applicationSummary = [
  { label: "Shortlisted", value: "24", tone: "purple" },
  { label: "Interviewing", value: "09", tone: "green" },
  { label: "Offer Stage", value: "05", tone: "blue" },
  { label: "Needs Review", value: "12", tone: "lime" },
];

export const applicationBoard = [
  {
    id: 1,
    company: "Maximoz Team",
    title: "Database Programmer",
    status: "Interview",
    score: 84,
    stageNote: "Technical round booked for Friday",
    submittedAt: "2 days ago",
  },
  {
    id: 2,
    company: "Klean n Clin Studios",
    title: "Senior Programmer",
    status: "Review",
    score: 66,
    stageNote: "Portfolio under recruiter review",
    submittedAt: "4 days ago",
  },
  {
    id: 3,
    company: "Funk Inc.",
    title: "AI Product Analyst",
    status: "Offer",
    score: 92,
    stageNote: "Compensation discussion in progress",
    submittedAt: "1 day ago",
  },
  {
    id: 4,
    company: "Herman-Carter",
    title: "Frontend Engineer",
    status: "Rejected",
    score: 31,
    stageNote: "Closed after final panel feedback",
    submittedAt: "6 days ago",
  },
];
