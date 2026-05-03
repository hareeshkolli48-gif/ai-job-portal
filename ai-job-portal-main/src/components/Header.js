import { FaBell } from "react-icons/fa";

export default function Header() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <input
        placeholder="Search something here..."
        style={{
          padding: "12px",
          borderRadius: "15px",
          border: "none",
          width: "250px"
        }}
      />

      <div>
        <FaBell style={{ marginRight: "15px" }} />
        <img src="https://i.pravatar.cc/40" style={{ borderRadius: "50%" }} />
      </div>
    </div>
  );
}