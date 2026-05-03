import Sidebar from "./Sidebar";
import Header from "./Header";

export default function Layout({ children }) {
  return (
    <div style={{ display: "flex", background: "#f5f6fa", minHeight: "100vh" }}>
      <Sidebar />
      <div style={{ flex: 1, padding: "30px" }}>
        <Header />
        {children}
      </div>
    </div>
  );
}