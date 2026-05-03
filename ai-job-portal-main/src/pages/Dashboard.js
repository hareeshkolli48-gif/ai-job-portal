import { Link, useOutletContext } from "react-router";
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import { FiArrowRight, FiMapPin } from "react-icons/fi";
import Chart from "../components/Chart";
import {
  activityFeed,
  featuredCompanies,
  recommendedJobs,
  skillBreakdown,
} from "../data/portalData";

function Dashboard() {
  const { searchQuery, user } = useOutletContext();

  const filterValue = searchQuery.trim().toLowerCase();
  const filteredJobs = recommendedJobs.filter((job) =>
    [job.company, job.title, job.location, job.type].join(" ").toLowerCase().includes(filterValue)
  );
  const filteredCompanies = featuredCompanies.filter((company) =>
    company.name.toLowerCase().includes(filterValue)
  );
  const filteredActivities = activityFeed.filter((activity) =>
    activity.description.toLowerCase().includes(filterValue)
  );

  const displayName = user?.name || "User";
  const initials = displayName
    .split(" ")
    .map((namePart) => namePart[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="page-stack">
      <div className="dashboard-grid">
        <section className="panel profile-panel">
          <div className="profile-panel__hero">
            <div className="profile-avatar profile-avatar--large">{initials}</div>
            <h2>{displayName}</h2>
            <p>{user?.title || "Programmer"}</p>
          </div>

          <div className="skill-grid">
            {skillBreakdown.map((skill) => (
              <div className="skill-ring" key={skill.label}>
                <CircularProgressbar
                  styles={buildStyles({
                    pathColor: skill.color,
                    trailColor: "#ece9f5",
                    textColor: "#241f3f",
                    strokeLinecap: "round",
                  })}
                  text={`${skill.value}%`}
                  value={skill.value}
                />
                <span>{skill.label}</span>
              </div>
            ))}
          </div>

          <div className="panel-divider" />

          <div className="panel-header panel-header--compact">
            <div>
              <h3>Recent Activities</h3>
              <p>Latest actions from your recruiting board</p>
            </div>
          </div>

          <div className="activity-list">
            {filteredActivities.slice(0, 4).map((activity) => (
              <article className="activity-item" key={activity.id}>
                <div className="activity-item__icon">{activity.icon}</div>
                <div>
                  <p>{activity.description}</p>
                  <span>{activity.time}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="page-section">
        <div className="panel-header">
          <div>
            <h2>Recommended Jobs</h2>
            <p>Roles chosen to match your current recruiting focus.</p>
          </div>

          <Link className="outline-action" to="/search-job">
            View More
            <FiArrowRight />
          </Link>
        </div>

        <div className="job-card-grid">
          {filteredJobs.slice(0, 3).map((job) => (
            <article className="panel job-card" key={job.id}>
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

              <div className="job-card__footer">
                <span className="job-pill">{job.type}</span>
                <div className="job-card__location">
                  <FiMapPin />
                  <span>{job.location}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="page-section">
        <div className="panel-header">
          <div>
            <h2>Featured Companies</h2>
            <p>Fast access to the employers hiring most actively this week.</p>
          </div>
        </div>

        <div className="company-grid">
          {filteredCompanies.map((company) => (
            <article className="panel company-card" key={company.id}>
              <div className="company-card__mark" style={{ backgroundColor: company.color }}>
                <span>{company.name.charAt(0)}</span>
              </div>
              <div>
                <h3>{company.name}</h3>
                <p>{company.vacancies} Vacancy</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="page-section">
        <Chart />
      </section>
    </div>
  );
}

export default Dashboard;
