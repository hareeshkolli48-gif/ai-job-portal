import { FaBell } from "react-icons/fa";

export default function Header() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <input placeholder="Search..." />
      <div>
        <FaBell />
        <img src="https://i.pravatar.cc/40" style={{ borderRadius: "50%" }} />
      </div>
    </div>
  );
}