export default function StatsCards() {
  return (
    <div style={{ display: "flex", gap: 15 }}>
      <Card title="Interviews" value="86" color="#7b2ff7" />
      <Card title="Applications" value="75" color="#2b7bff" />
      <Card title="Views" value="45K" color="#00c853" />
      <Card title="AI Guidance" value="24/7" color="#ff9800" />
    </div>
  );
}

function Card({ title, value, color }) {
  return (
    <div style={{ background: color, padding: 20, borderRadius: 10, color: "white" }}>
      <p>{title}</p>
      <h2>{value}</h2>
    </div>
  );
}
