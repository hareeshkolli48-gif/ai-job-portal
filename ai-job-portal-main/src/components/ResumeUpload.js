import { useEffect, useState } from "react";
import {
  FiBarChart2,
  FiFileText,
  FiRefreshCw,
  FiTarget,
  FiTrendingUp,
  FiUploadCloud,
  FiXCircle,
} from "react-icons/fi";
import {
  analyzeResumeText,
  clearResumeAnalysis,
  extractResumeText,
  loadResumeAnalysis,
  saveResumeAnalysis,
} from "../utils/resumeAnalysis";

function ResumeUpload({ userEmail }) {
  const [analysis, setAnalysis] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setAnalysis(loadResumeAnalysis(userEmail));
  }, [userEmail]);

  const processFile = async (file) => {
    if (!file) {
      return;
    }

    setIsBusy(true);
    setErrorMessage("");

    try {
      const resumeText = await extractResumeText(file);
      const nextAnalysis = analyzeResumeText(resumeText, file);

      setAnalysis(nextAnalysis);
      saveResumeAnalysis(userEmail, nextAnalysis);
    } catch (error) {
      setErrorMessage(error.message || "We could not analyze that resume.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleFileChange = async (event) => {
    const [selectedFile] = event.target.files || [];
    await processFile(selectedFile);
    event.target.value = "";
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    setIsDragging(false);

    const [droppedFile] = event.dataTransfer.files || [];
    await processFile(droppedFile);
  };

  const handleClear = () => {
    clearResumeAnalysis(userEmail);
    setAnalysis(null);
    setErrorMessage("");
  };

  return (
    <section className="panel resume-panel">
      <div className="panel-header">
        <div>
          <span className="section-chip">Resume Intelligence</span>
          <h2>Upload your resume and analyze skill performance</h2>
          <p>
            Drop in a PDF or TXT resume to evaluate skill coverage, performance by category, and
            job matching inside this portal.
          </p>
        </div>

        {analysis ? (
          <button className="outline-action" onClick={handleClear} type="button">
            <FiXCircle />
            Clear Analysis
          </button>
        ) : null}
      </div>

      <label
        className={`resume-dropzone ${isDragging ? "is-dragging" : ""} ${isBusy ? "is-busy" : ""}`}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        <input accept=".pdf,.txt" hidden onChange={handleFileChange} type="file" />
        <div className="resume-dropzone__icon">
          <FiUploadCloud />
        </div>
        <strong>{isBusy ? "Analyzing your resume..." : "Drop resume here or click to upload"}</strong>
        <span>Supported formats: PDF and TXT</span>
      </label>

      {errorMessage ? <p className="resume-error">{errorMessage}</p> : null}

      {analysis ? (
        <div className="resume-results">
          <div className="resume-meta">
            <div>
              <strong>{analysis.fileName}</strong>
              <span>
                {analysis.fileSizeLabel} - Uploaded {analysis.uploadedAtLabel}
              </span>
            </div>
          </div>

          <div className="resume-metric-grid">
            <article className="resume-metric-card">
              <div className="resume-metric-card__icon">
                <FiTrendingUp />
              </div>
              <div>
                <span>Resume strength</span>
                <strong>{analysis.resumeStrengthScore}%</strong>
              </div>
            </article>

            <article className="resume-metric-card">
              <div className="resume-metric-card__icon">
                <FiBarChart2 />
              </div>
              <div>
                <span>Skills detected</span>
                <strong>{analysis.detectedSkills.length}</strong>
              </div>
            </article>

            <article className="resume-metric-card">
              <div className="resume-metric-card__icon">
                <FiTarget />
              </div>
              <div>
                <span>Best match</span>
                <strong>{analysis.bestMatchTitle}</strong>
              </div>
            </article>

            <article className="resume-metric-card">
              <div className="resume-metric-card__icon">
                <FiRefreshCw />
              </div>
              <div>
                <span>Focus skills</span>
                <strong>{analysis.focusSkills[0] || "Keep building"}</strong>
              </div>
            </article>
          </div>

          <div className="resume-analysis-grid">
            <article className="resume-card">
              <h3>Skill performance</h3>
              <p>These scores are estimated from the skills and evidence found in your resume.</p>

              <div className="resume-performance-list">
                {analysis.categoryPerformance.map((category) => (
                  <div className="resume-performance-item" key={category.label}>
                    <div className="resume-performance-item__header">
                      <span>{category.label}</span>
                      <strong>{category.score}%</strong>
                    </div>
                    <div className="resume-performance-item__track">
                      <div
                        style={{
                          backgroundColor: category.color,
                          width: `${category.score}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="resume-card">
              <h3>Detected skills</h3>
              <p>Skills extracted directly from your uploaded resume.</p>

              <div className="resume-skill-cloud">
                {analysis.detectedSkills.map((skill) => (
                  <span className="resume-skill-chip" key={skill.name}>
                    {skill.name}
                    <em>{skill.count}x</em>
                  </span>
                ))}
              </div>

              <div className="resume-focus">
                <strong>Priority improvements</strong>
                <div className="resume-skill-cloud">
                  {analysis.focusSkills.length > 0 ? (
                    analysis.focusSkills.map((skillName) => (
                      <span className="resume-skill-chip resume-skill-chip--muted" key={skillName}>
                        {skillName}
                      </span>
                    ))
                  ) : (
                    <span className="resume-skill-chip resume-skill-chip--muted">
                      Your resume already aligns well with the tracked jobs
                    </span>
                  )}
                </div>
              </div>
            </article>
          </div>

          <article className="resume-card">
            <div className="panel-header panel-header--compact">
              <div>
                <h3>Matched jobs</h3>
                <p>Ranking is calculated from the skills your resume contains today.</p>
              </div>
            </div>

            <div className="resume-match-list">
              {analysis.matchedJobs.slice(0, 4).map((job) => (
                <article className="resume-match-card" key={job.id}>
                  <div className="resume-match-card__header">
                    <div>
                      <p className="job-card__company">{job.company}</p>
                      <h4>{job.title}</h4>
                    </div>
                    <div className="resume-score-badge">{job.score}% Match</div>
                  </div>

                  <div className="resume-match-card__meta">
                    <span>{job.fitLabel}</span>
                    <span>
                      {job.type} - {job.location}
                    </span>
                  </div>

                  <div className="resume-match-card__section">
                    <strong>Matched skills</strong>
                    <div className="resume-skill-cloud">
                      {job.matchedSkills.length > 0 ? (
                        job.matchedSkills.map((skillName) => (
                          <span className="resume-skill-chip" key={`${job.id}-${skillName}`}>
                            {skillName}
                          </span>
                        ))
                      ) : (
                        <span className="resume-skill-chip resume-skill-chip--muted">
                          No tracked skills found yet
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="resume-match-card__section">
                    <strong>Missing skills</strong>
                    <div className="resume-skill-cloud">
                      {job.missingSkills.slice(0, 4).map((skillName) => (
                        <span className="resume-skill-chip resume-skill-chip--muted" key={`${job.id}-missing-${skillName}`}>
                          {skillName}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </article>

          <article className="resume-card">
            <h3>Resume preview</h3>
            <p className="resume-preview">{analysis.preview}</p>
          </article>
        </div>
      ) : (
        <div className="resume-empty-state">
          <FiFileText />
          <div>
            <strong>No resume analyzed yet</strong>
            <p>
              Upload a resume to generate job matches and a skill-performance breakdown for this
              account.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default ResumeUpload;
