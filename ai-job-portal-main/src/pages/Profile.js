import { useEffect, useState } from "react";
import { FiMapPin, FiSave, FiUser } from "react-icons/fi";
import ResumeUpload from "../components/ResumeUpload";
import { useAuth } from "../context/AuthContext";

function Profile() {
  const { user, updateProfile } = useAuth();
  const [formValues, setFormValues] = useState({
    name: "",
    title: "",
    location: "",
    company: "",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFormValues({
      name: user?.name || "",
      title: user?.title || "",
      location: user?.location || "",
      company: user?.company || "",
    });
  }, [user]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }));
    setSaved(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    updateProfile(formValues);
    setSaved(true);
  };

  return (
    <div className="page-stack">
      <section className="panel hero-panel">
        <div>
          <span className="section-chip">Profile Settings</span>
          <h2>Manage the account behind this dashboard</h2>
          <p>
            Update your public identity here and upload a resume to analyze skill performance and
            match jobs in real time.
          </p>
        </div>
      </section>

      <div className="profile-page-grid">
        <section className="panel profile-summary-card">
          <div className="profile-avatar profile-avatar--large">
            {(user?.name || "JD")
              .split(" ")
              .map((namePart) => namePart[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <h3>{user?.name}</h3>
          <p>{user?.title}</p>

          <div className="profile-summary-card__meta">
            <div>
              <FiUser />
              <span>{user?.company}</span>
            </div>
            <div>
              <FiMapPin />
              <span>{user?.location}</span>
            </div>
          </div>
        </section>

        <form className="panel profile-form" onSubmit={handleSubmit}>
          <div className="panel-header panel-header--compact">
            <div>
              <h2>Edit Profile</h2>
              <p>Changes are stored locally so the account works across refreshes.</p>
            </div>
          </div>

          <div className="profile-form__grid">
            <label className="profile-form__field">
              <span>Full name</span>
              <input name="name" onChange={handleChange} type="text" value={formValues.name} />
            </label>

            <label className="profile-form__field">
              <span>Role</span>
              <input name="title" onChange={handleChange} type="text" value={formValues.title} />
            </label>

            <label className="profile-form__field">
              <span>Company</span>
              <input name="company" onChange={handleChange} type="text" value={formValues.company} />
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
          </div>

          <div className="profile-form__footer">
            {saved ? <p className="success-note">Profile updated successfully.</p> : <span />}
            <button className="primary-button" type="submit">
              <FiSave />
              Save Changes
            </button>
          </div>
        </form>
      </div>

      <ResumeUpload userEmail={user?.email} />
    </div>
  );
}

export default Profile;
