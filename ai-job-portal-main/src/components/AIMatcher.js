import { useState } from "react";

export default function AIMatcher() {
  const [result, setResult] = useState("");

  const analyze = () => {
    setResult("🔥 Strong match for Frontend Developer");
  };

  return (
    <div style={{ marginTop: 20 }}>
      <h3>🤖 AI Skill Match</h3>
      <button onClick={analyze}>Analyze Resume</button>
      <p>{result}</p>
    </div>
  );
}