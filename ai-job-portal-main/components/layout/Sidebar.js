import { FaHome, FaSearch, FaBriefcase, FaEnvelope } from "react-icons/fa";

export default function Sidebar() {
  return (
    <div style={{
      width: "250px",
      background: "linear-gradient(180deg,#6c2bd9,#4c1d95)",
      color: "white",
      padding: "25px"
    }}>
      <h2>🚀 Jobie</h2>

      <ul style={{ marginTop: "40px", lineHeight: "40px" }}>
        <li><FaHome /> Dashboard</li>
        <li><FaSearch /> Search Job</li>
        <li><FaBriefcase /> Applications</li>
        <li><FaEnvelope /> Message</li>
      </ul>
    </div>
  );
}