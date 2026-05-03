export default function Companies() {
  return (
    <div style={{ marginTop: "30px" }}>
      <h3>Featured Companies</h3>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(4,1fr)",
        gap: "15px"
      }}>
        {["Google","Amazon","Netflix","Meta"].map((c,i)=>(
          <div key={i} style={{
            background: "white",
            padding: "20px",
            borderRadius: "15px",
            textAlign: "center",
            boxShadow: "0 5px 15px rgba(0,0,0,0.05)"
          }}>
            <div style={{
              width: "40px",
              height: "40px",
              background: "#ddd",
              borderRadius: "10px",
              margin: "auto"
            }} />
            <p>{c}</p>
            <small>21 Vacancy</small>
          </div>
        ))}
      </div>
    </div>
  );
}