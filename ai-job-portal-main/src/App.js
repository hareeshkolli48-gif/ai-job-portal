import "./App.css";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import PortalLayout from "./components/PortalLayout";
import { ProtectedRoute, PublicOnlyRoute } from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import Applications from "./pages/Applications";
import Dashboard from "./pages/Dashboard";
import AIResumeBuilder from "./pages/AIResumeBuilder";
import Jobs from "./pages/Jobs";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import AIChatbot from "./pages/AIChatbot";

function HomeRedirect() {
  const { user } = useAuth();
  const location = useLocation();

  if (location.pathname === "/") {
    return <Navigate replace to="/signin" />;
  }

  return <Navigate replace to={user ? "/dashboard" : "/signin"} />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/signin" element={<Login />} />
          <Route path="/signup" element={<Login />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<PortalLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/search-job" element={<Jobs />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/ai-chatbot" element={<AIChatbot />} />
            <Route path="/ai-resume-builder" element={<AIResumeBuilder />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
