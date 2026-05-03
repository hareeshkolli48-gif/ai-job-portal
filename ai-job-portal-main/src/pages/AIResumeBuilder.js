import { useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import {
  FiCpu,
  FiDownload,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import API from "../api/api";
import {
  buildLocalResume,
  clearResumeBuilder,
  downloadResumePdf,
  getDefaultResumeBuilderForm,
  getResumeBuilderSignature,
  hasResumeBuilderInput,
  loadResumeBuilder,
  saveResumeBuilder,
} from "../utils/resumeBuilder";

function AIResumeBuilder() {
  const { user } = useOutletContext();
  const userEmail = user?.email || "guest";
  const [formValues, setFormValues] = useState(() => getDefaultResumeBuilderForm(user));
  const [generatedResume, setGeneratedResume] = useState(null);
  const [generatedSignature, setGeneratedSignature] = useState("");
  const [generationSource, setGenerationSource] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Add your details to start building a live AI resume."
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  const latestRequestRef = useRef(0);

  useEffect(() => {
    setIsHydrated(false);
    const storedBuilder = loadResumeBuilder(userEmail, user);

    setFormValues(storedBuilder.formValues);
    setGeneratedResume(storedBuilder.generatedResume);
    setGeneratedSignature(storedBuilder.generatedSignature);
    setGenerationSource(storedBuilder.generationSource);
    setIsHydrated(true);
  }, [userEmail, user?.email, user?.location, user?.name, user?.title]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    saveResumeBuilder(userEmail, {
      formValues,
      generatedResume,
      generatedSignature,
      generationSource,
    });
  }, [formValues, generatedResume, generatedSignature, generationSource, isHydrated, userEmail]);

  const currentSignature = useMemo(
    () => getResumeBuilderSignature(formValues),
    [formValues]
  );
  const instantResume = useMemo(() => buildLocalResume(formValues), [formValues]);
  const canGenerate = hasResumeBuilderInput(formValues);
  const visibleResume =
    generatedResume && generatedSignature === currentSignature ? generatedResume : instantResume;

  const completedFields = [
    formValues.fullName,
    formValues.email,
    formValues.phone,
    formValues.location,
    formValues.portfolio,
    formValues.targetRole,
    formValues.summarySeed,
    formValues.education,
    formValues.experience,
    formValues.projects,
    formValues.skills,
    formValues.jobDescription,
  ].filter((value) => value.trim()).length;

  const readySections = [
    visibleResume.summary,
    visibleResume.skills.length,
    visibleResume.experience.length,
    visibleResume.projects.length,
    visibleResume.education.length,
  ].filter(Boolean).length;

  const requestResumeBuild = async (signature, nextFormValues, isManual = false) => {
    if (!hasResumeBuilderInput(nextFormValues)) {
      setStatusMessage("Add your name plus study, experience, or skills to build the resume.");
      setGeneratedResume(null);
      setGeneratedSignature("");
      setGenerationSource("");
      setErrorMessage("");
      return;
    }

    const requestId = latestRequestRef.current + 1;
    latestRequestRef.current = requestId;
    setIsGenerating(true);
    setErrorMessage("");
    setStatusMessage(
      isManual
        ? "Refreshing your resume with AI now..."
        : "AI is updating your resume as your details change..."
    );

    try {
      const { data } = await API.post("/resume-builder", {
        full_name: nextFormValues.fullName,
        email: nextFormValues.email,
        phone: nextFormValues.phone,
        location: nextFormValues.location,
        portfolio: nextFormValues.portfolio,
        target_role: nextFormValues.targetRole,
        job_description: nextFormValues.jobDescription,
        summary_seed: nextFormValues.summarySeed,
        education: nextFormValues.education,
        experience: nextFormValues.experience,
        projects: nextFormValues.projects,
        skills: nextFormValues.skills,
        certifications: nextFormValues.certifications,
        achievements: nextFormValues.achievements,
      });

      if (latestRequestRef.current !== requestId) {
        return;
      }

      setGeneratedResume(data?.resume || buildLocalResume(nextFormValues));
      setGeneratedSignature(signature);
      setGenerationSource(data?.source || "fallback");
      setErrorMessage(data?.source === "fallback" ? data?.message || "" : "");
      setStatusMessage(
        data?.source === "openai"
          ? "AI polished the latest version of your resume."
          : "A smart local draft is ready while the AI service is unavailable."
      );
    } catch {
      if (latestRequestRef.current !== requestId) {
        return;
      }

      setGeneratedResume(buildLocalResume(nextFormValues));
      setGeneratedSignature(signature);
      setGenerationSource("fallback");
      setErrorMessage("The AI service could not be reached, so a smart local draft is shown.");
      setStatusMessage("Showing a live local draft while the AI connection is unavailable.");
    } finally {
      if (latestRequestRef.current === requestId) {
        setIsGenerating(false);
      }
    }
  };

  useEffect(() => {
    if (!canGenerate) {
      setGeneratedResume(null);
      setGeneratedSignature("");
      setGenerationSource("");
      setErrorMessage("");
      setStatusMessage("Add your details to start building a live AI resume.");
      return;
    }

    const timer = window.setTimeout(() => {
      requestResumeBuild(currentSignature, formValues);
    }, 900);

    return () => {
      window.clearTimeout(timer);
    };
  }, [canGenerate, currentSignature, formValues]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }));
  };

  const handleReset = () => {
    const nextDefaults = getDefaultResumeBuilderForm(user);

    latestRequestRef.current = 0;
    setFormValues(nextDefaults);
    setGeneratedResume(null);
    setGeneratedSignature("");
    setGenerationSource("");
    setIsGenerating(false);
    setErrorMessage("");
    setStatusMessage("Builder cleared. Add fresh details to generate a new resume.");
    clearResumeBuilder(userEmail);
  };

  const providerLabel =
    generationSource === "openai"
      ? "AI-enhanced draft"
      : generationSource === "fallback"
        ? "Smart local draft"
        : "Live draft";

  return (
    <div className="page-stack">
      <section className="panel hero-panel">
        <div>
          <span className="section-chip">AI Resume Builder</span>
          <h2>Build a recruiter-ready resume while the user types</h2>
          <p>
            Add study details, experience, projects, and skills. The page updates a live preview
            instantly and refreshes the wording with AI automatically.
          </p>
        </div>

        <div className="hero-panel__stats">
          <div>
            <span>Completed fields</span>
            <strong>{completedFields}/12</strong>
          </div>
          <div>
            <span>Skills tracked</span>
            <strong>{visibleResume.skills.length}</strong>
          </div>
          <div>
            <span>Sections ready</span>
            <strong>{readySections}</strong>
          </div>
        </div>
      </section>

      <div className="resume-builder-layout">
        <section className="panel resume-builder-panel">
          <div className="panel-header">
            <div>
              <h2>Candidate Details</h2>
              <p>
                This builder auto-saves the draft locally and keeps refining the resume in real
                time.
              </p>
            </div>

            <div className="resume-builder-status">
              <span className={`resume-builder-status__dot ${isGenerating ? "is-busy" : ""}`} />
              <span>{statusMessage}</span>
            </div>
          </div>

          <div className="resume-builder-actions">
            <button
              className="primary-button"
              disabled={!canGenerate || isGenerating}
              onClick={() => requestResumeBuild(currentSignature, formValues, true)}
              type="button"
            >
              <FiRefreshCw />
              Refresh With AI
            </button>

            <button className="outline-action" onClick={handleReset} type="button">
              <FiTrash2 />
              Clear Builder
            </button>

            <button
              className="outline-action"
              disabled={!canGenerate}
              onClick={() => downloadResumePdf(visibleResume.fullText, formValues.fullName)}
              type="button"
            >
              <FiDownload />
              Download PDF
            </button>
          </div>

          {errorMessage ? <p className="resume-error">{errorMessage}</p> : null}

          <div className="resume-builder-grid">
            <label className="profile-form__field">
              <span>Full name</span>
              <input
                name="fullName"
                onChange={handleChange}
                type="text"
                value={formValues.fullName}
              />
            </label>

            <label className="profile-form__field">
              <span>Target role</span>
              <input
                name="targetRole"
                onChange={handleChange}
                type="text"
                value={formValues.targetRole}
              />
            </label>

            <label className="profile-form__field">
              <span>Email</span>
              <input
                name="email"
                onChange={handleChange}
                type="email"
                value={formValues.email}
              />
            </label>

            <label className="profile-form__field">
              <span>Phone</span>
              <input
                name="phone"
                onChange={handleChange}
                type="text"
                value={formValues.phone}
              />
            </label>

            <label className="profile-form__field">
              <span>Location</span>
              <input
                name="location"
                onChange={handleChange}
                type="text"
                value={formValues.location}
              />
            </label>

            <label className="profile-form__field">
              <span>LinkedIn</span>
              <input
                name="portfolio"
                onChange={handleChange}
                type="text"
                value={formValues.portfolio}
              />
            </label>

            <label className="profile-form__field resume-builder-field--wide">
              <span>Job description</span>
              <textarea
                className="resume-builder-textarea"
                name="jobDescription"
                onChange={handleChange}
                value={formValues.jobDescription}
              />
            </label>

            <label className="profile-form__field resume-builder-field--wide">
              <span>Professional summary seed</span>
              <textarea
                className="resume-builder-textarea"
                name="summarySeed"
                onChange={handleChange}
                value={formValues.summarySeed}
              />
            </label>

            <label className="profile-form__field resume-builder-field--wide">
              <span>Education / Study details</span>
              <textarea
                className="resume-builder-textarea"
                name="education"
                onChange={handleChange}
                value={formValues.education}
              />
            </label>

            <label className="profile-form__field resume-builder-field--wide">
              <span>Experience</span>
              <textarea
                className="resume-builder-textarea"
                name="experience"
                onChange={handleChange}
                value={formValues.experience}
              />
            </label>

            <label className="profile-form__field resume-builder-field--wide">
              <span>Projects</span>
              <textarea
                className="resume-builder-textarea"
                name="projects"
                onChange={handleChange}
                value={formValues.projects}
              />
            </label>

            <label className="profile-form__field resume-builder-field--wide">
              <span>Skills</span>
              <textarea
                className="resume-builder-textarea"
                name="skills"
                onChange={handleChange}
                value={formValues.skills}
              />
            </label>

          </div>
        </section>

        <section className="panel resume-builder-preview-panel">
          <div className="panel-header">
            <div>
              <h2>Live Resume Preview</h2>
              <p>
                This preview updates instantly from the form and switches to the AI-enhanced draft
                when the latest response arrives.
              </p>
            </div>

            <div className="assistant-status">
              <span className={`assistant-status__dot ${isGenerating ? "is-busy" : ""}`} />
              <span>{providerLabel}</span>
            </div>
          </div>

          {canGenerate ? (
            <div className="resume-builder-preview-stack">
              <article className="resume-builder-sheet">
                <div className="resume-builder-sheet__header">
                  <div>
                    <h3>{visibleResume.headline}</h3>
                  </div>

                  <div className="resume-builder-source">{providerLabel}</div>
                </div>

                <pre className="resume-builder-template">{visibleResume.fullText}</pre>
              </article>

              <div className="resume-builder-notes-grid">
                <article className="resume-card">
                  <h3>ATS improvement tips</h3>
                  <div className="resume-skill-cloud">
                    {visibleResume.atsTips.map((tip) => (
                      <span className="resume-skill-chip resume-skill-chip--muted" key={tip}>
                        {tip}
                      </span>
                    ))}
                  </div>
                </article>

                <article className="resume-card">
                  <h3>Target keywords</h3>
                  <div className="resume-skill-cloud">
                    {visibleResume.keywords?.length ? (
                      visibleResume.keywords.map((keyword) => (
                        <span className="resume-skill-chip" key={keyword}>
                          {keyword}
                        </span>
                      ))
                    ) : (
                      <span className="resume-skill-chip resume-skill-chip--muted">
                        Add a job description to optimize the resume with ATS keywords.
                      </span>
                    )}
                  </div>
                </article>
              </div>
            </div>
          ) : (
            <div className="resume-empty-state">
              <FiCpu />
              <div>
                <strong>No resume draft yet</strong>
                <p>
                  Enter the user&apos;s study background, details, and skills. The preview will
                  start building immediately and then refine itself with AI.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AIResumeBuilder;
