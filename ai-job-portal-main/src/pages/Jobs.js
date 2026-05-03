import { useDeferredValue, useState } from "react";
import { useOutletContext } from "react-router";
import { FiMapPin, FiSearch, FiSliders } from "react-icons/fi";
import { allJobs } from "../data/portalData";
import { useWorkspace } from "../context/WorkspaceContext";

const typeFilters = ["All", "Remote", "Part Time", "Full Time", "Hybrid"];

function Jobs() {
  const { searchQuery } = useOutletContext();
  const { applyToJob, hasAppliedToJob } = useWorkspace();
  const [activeFilter, setActiveFilter] = useState("All");
  const [actionMessage, setActionMessage] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const normalizedSearch = deferredSearch.trim().toLowerCase();

  const filteredJobs = allJobs.filter((job) => {
    const matchesFilter = activeFilter === "All" || job.type === activeFilter;
    const matchesSearch =
      !normalizedSearch ||
      [job.company, job.title, job.location, job.department]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);

    return matchesFilter && matchesSearch;
  });

  const handleApply = (job) => {
    const result = applyToJob(job);

    setActionMessage(
      result.applied
        ? `${job.title} was added to your applications and the top-right notifications updated instantly.`
        : `${job.title} is already in this user's application list.`
    );
  };

  return (
    <div className="page-stack">
      <section className="panel hero-panel">
        <div>
          <span className="section-chip">Talent Finder</span>
          <h2>Search jobs styled like the reference dashboard</h2>
          <p>
            Use the top search bar and the quick filters below to move through open roles without
            leaving the portal layout.
          </p>
        </div>

        <div className="hero-panel__stats">
          <div>
            <strong>148</strong>
            <span>Open roles</span>
          </div>
          <div>
            <strong>94%</strong>
            <span>Match quality</span>
          </div>
          <div>
            <strong>32</strong>
            <span>Remote jobs</span>
          </div>
        </div>
      </section>

      <section className="panel toolbar-panel">
        <div className="filter-row">
          <div className="filter-row__label">
            <FiSliders />
            <span>Role type</span>
          </div>

          <div className="filter-pills">
            {typeFilters.map((filter) => (
              <button
                className={`filter-pill ${activeFilter === filter ? "is-active" : ""}`}
                key={filter}
                onClick={() => setActiveFilter(filter)}
                type="button"
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="toolbar-panel__meta">
          <FiSearch />
          <span>{filteredJobs.length} jobs match the current filter</span>
        </div>
      </section>

      {actionMessage ? <p className="success-note">{actionMessage}</p> : null}

      <div className="job-card-grid">
        {filteredJobs.map((job) => {
          const isApplied = hasAppliedToJob(job);

          return (
            <article className="panel job-card job-card--expanded" key={job.id}>
              <div className="job-card__top">
                <div>
                  <p className="job-card__company">{job.company}</p>
                  <h3>{job.title}</h3>
                </div>
                <div className="job-card__badge" style={{ backgroundColor: job.brandColor }}>
                  <span>{job.company.charAt(0)}</span>
                </div>
              </div>

              <p className="job-card__salary">{job.salary}</p>
              <p className="job-card__summary">{job.summary}</p>

              <div className="job-card__meta">
                <span className="job-pill">{job.type}</span>
                <span className="job-department">{job.department}</span>
              </div>

              <div className="job-card__footer">
                <div className="job-card__location">
                  <FiMapPin />
                  <span>{job.location}</span>
                </div>
                <button
                  className={isApplied ? "outline-action" : "primary-button"}
                  disabled={isApplied}
                  onClick={() => handleApply(job)}
                  type="button"
                >
                  {isApplied ? "Applied" : "Apply Now"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default Jobs;
