const JobCard = ({ job }) => {
  return (
    <div className="job-card">
      <h3>{job.title}</h3>
      <button>Apply Now</button>
    </div>
  );
};

export default JobCard;