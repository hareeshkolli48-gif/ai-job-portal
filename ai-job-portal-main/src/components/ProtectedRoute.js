import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate replace state={{ from: location }} to="/signin" />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  return <Outlet />;
}
