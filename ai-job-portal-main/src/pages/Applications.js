import { useState } from "react";
import { useOutletContext } from "react-router";
import { useWorkspace } from "../context/WorkspaceContext";

const statusFilters = ["All", "Interview", "Review", "Offer", "Rejected"];

function Applications() {
  const { searchQuery } = useOutletContext();
  const { applications, applicationStats } = useWorkspace();
  const [activeStatus, setActiveStatus] = useState("All");
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const applicationSummary = [
    {
      label: "Shortlisted",
      value: String(applicationStats.shortlisted).padStart(2, "0"),
      tone: "purple",
    },
    {
      label: "Interviewing",
      value: String(applicationStats.interview).padStart(2, "0"),
      tone: "green",
    },
    {
      label: "Offer Stage",
      value: String(applicationStats.offer).padStart(2, "0"),
      tone: "blue",
    },
    {
      label: "Needs Review",
      value: String(applicationStats.review).padStart(2, "0"),
      tone: "lime",
    },
  ];

  const filteredApplications = applications.filter((item) => {
    const matchesStatus = activeStatus === "All" || item.status === activeStatus;
    const matchesSearch =
      !normalizedSearch ||
      [item.company, item.title, item.status, item.stageNote]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);

    return matchesStatus && matchesSearch;
  });

  return (
    <div className="page-stack">
      <div className="stats-grid">
        {applicationSummary.map((card) => (
          <article className={`stat-card stat-card--${card.tone}`} key={card.label}>
            <div className="stat-card__content">
              <p>{card.label}</p>
              <strong>{card.value}</strong>
            </div>
          </article>
        ))}
      </div>

      <section className="panel toolbar-panel">
        <div className="filter-pills">
          {statusFilters.map((status) => (
            <button
              className={`filter-pill ${activeStatus === status ? "is-active" : ""}`}
              key={status}
              onClick={() => setActiveStatus(status)}
              type="button"
            >
              {status}
            </button>
          ))}
        </div>

        <div className="toolbar-panel__meta">
          <span>{filteredApplications.length} applications shown</span>
        </div>
      </section>

      <section className="panel application-list">
        {filteredApplications.map((item) => (
          <article className="application-card" key={item.id}>
            <div>
              <p className="job-card__company">{item.company}</p>
              <h3>{item.title}</h3>
              <p className="application-card__note">{item.stageNote}</p>
            </div>

            <div className="application-card__status">
              <span className={`status-pill status-pill--${item.status.toLowerCase()}`}>
                {item.status}
              </span>
              <strong>{item.score}%</strong>
              <span>{item.submittedAtLabel || item.submittedAt}</span>
            </div>

            <div className="application-card__progress">
              <div className="application-card__track">
                <div style={{ width: `${item.score}%` }} />
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

export default Applications;
