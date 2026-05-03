import { FaBriefcase, FaUsers, FaEye, FaEnvelope } from "react-icons/fa";
import { motion } from "framer-motion";

const data = [
  { title: "Interviews", value: "86", icon: <FaBriefcase />, color: "#7c3aed" },
  { title: "Applications", value: "75", icon: <FaUsers />, color: "#3b82f6" },
  { title: "Profile Viewed", value: "45K", icon: <FaEye />, color: "#22c55e" },
  { title: "Messages", value: "93", icon: <FaEnvelope />, color: "#f59e0b" },
];

export default function StatsCards() {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: "20px",
      marginTop: "20px"
    }}>
      {data.map((item, i) => (
        <motion.div
          key={i}
          whileHover={{ scale: 1.08 }}
          style={{
            background: item.color,
            color: "white",
            padding: "20px",
            borderRadius: "15px",
            boxShadow: "0 10px 20px rgba(0,0,0,0.2)"
          }}
        >
          <div style={{ fontSize: "20px" }}>{item.icon}</div>
          <p>{item.title}</p>
          <h2>{item.value}</h2>
        </motion.div>
      ))}
    </div>
  );
}