import { useNavigate } from "react-router";

export default function Sidebar() {
  const navigate = useNavigate();

  return (
    <div style={sidebar}>
      <h2>🚀 Jobie</h2>

      <p style={item} onClick={() => navigate("/")}>🏠 Dashboard</p>
      <p style={item}>🔍 Jobs</p>
      <p style={item}>👤 Profile</p>
    </div>
  );
}

const sidebar = {
  width: 250,
  height: "100vh",
  background: "linear-gradient(#6a11cb,#2575fc)",
  color: "white",
  padding: 20,
};

const item = {
  marginTop: 20,
  cursor: "pointer",
};
