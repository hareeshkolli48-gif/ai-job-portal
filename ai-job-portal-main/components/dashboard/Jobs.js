import { motion } from "framer-motion";

export default function Jobs() {
  return (
    <div style={{ marginTop: "20px" }}>
      <h3>Recommended Jobs</h3>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(3,1fr)",
        gap: "15px"
      }}>
        {["Frontend Dev","Backend Dev","AI Dev"].map((job,i)=>(
          <motion.div
            key={i}
            whileHover={{ scale: 1.05 }}
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "15px",
              textAlign: "center",
              boxShadow: "0 5px 15px rgba(0,0,0,0.05)"
            }}
          >
            <h4>{job}</h4>
            <p>{["Google","Amazon","OpenAI"][i]}</p>
            <p style={{ color: "#6c2bd9" }}>${5+i}k</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}