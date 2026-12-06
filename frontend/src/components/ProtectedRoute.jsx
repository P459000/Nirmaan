import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PageLoadingState } from "./feedback/PageState";

function ProtectedRoute({ children, allowedRoles = [], allowedWorkspaces = [] }) {
  const { isAuthenticated, loading, user, workspace } = useAuth();

  if (loading) {
    return <PageLoadingState title="Checking session" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/forbidden" replace />;
  }

  if (allowedWorkspaces.length && !allowedWorkspaces.includes(workspace)) {
    return <Navigate to="/forbidden" replace />;
  }

  return children;
}

export default ProtectedRoute;
