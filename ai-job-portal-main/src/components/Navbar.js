import { Link } from "react-router";
import { useState, useEffect } from "react";

const Navbar = () => {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (dark) document.body.classList.add("dark");
    else document.body.classList.remove("dark");
  }, [dark]);

  return (
    <nav className="nav">
      <h2>AI Job Portal 🚀</h2>

      <div>
        <Link to="/">Login</Link>
        <Link to="/register">Register</Link>
        <Link to="/jobs">Jobs</Link>
        <Link to="/profile">Profile</Link>
        <Link to="/ai">AI</Link>

        <button onClick={() => setDark(!dark)}>
          {dark ? "☀️" : "🌙"}
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
