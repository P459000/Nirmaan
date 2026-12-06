import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getMe, login as loginApi, logout as logoutApi } from "../services/authService";

const AuthContext = createContext(null);

const TOKEN_KEY = "nirmaan.auth.token";
const USER_KEY = "nirmaan.auth.user";
const WORKSPACE_KEY = "nirmaan.auth.workspace";

const roleWorkspaceAccess = {
  ADMIN: ["tracker", "portal"],
  DATA_STEWARD: ["tracker"],
  TRACKER_VIEWER: ["tracker"],
  PROGRAMME_OPERATOR: ["portal"],
};

const getWorkspaceForRole = (role, requestedWorkspace = "tracker") => {
  const allowedWorkspaces = roleWorkspaceAccess[role] || ["tracker"];

  if (allowedWorkspaces.includes(requestedWorkspace)) {
    return requestedWorkspace;
  }

  return allowedWorkspaces[0];
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [workspace, setWorkspace] = useState(
    localStorage.getItem(WORKSPACE_KEY) || "tracker",
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const me = await getMe();
        setUser(me);
        const storedWorkspace = localStorage.getItem(WORKSPACE_KEY) || "tracker";
        const mappedWorkspace = getWorkspaceForRole(me?.role, storedWorkspace);
        localStorage.setItem(WORKSPACE_KEY, mappedWorkspace);
        setWorkspace(mappedWorkspace);
      } catch (error) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(WORKSPACE_KEY);
        setToken("");
        setUser(null);
        setWorkspace("tracker");
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, [token]);

  const login = async ({ username, password, workspace: requestedWorkspace }) => {
    const selectedWorkspace = requestedWorkspace || "tracker";

    const auth = await loginApi({ username, password });
    const mappedWorkspace = getWorkspaceForRole(auth.user?.role, selectedWorkspace);

    localStorage.setItem(TOKEN_KEY, auth.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    localStorage.setItem(WORKSPACE_KEY, mappedWorkspace);
    setToken(auth.accessToken);
    setUser(auth.user);
    setWorkspace(mappedWorkspace);
    return { user: auth.user, workspace: mappedWorkspace };
  };

  const logout = async () => {
    try {
      await logoutApi();
    } catch (error) {
      // Logout is best-effort for stateless JWT flow.
    }

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(WORKSPACE_KEY);
    setToken("");
    setUser(null);
    setWorkspace("tracker");
  };

  const switchWorkspace = (requestedWorkspace) => {
    const allowedWorkspaces = roleWorkspaceAccess[user?.role] || ["tracker"];
    if (!allowedWorkspaces.includes(requestedWorkspace)) {
      return workspace;
    }

    localStorage.setItem(WORKSPACE_KEY, requestedWorkspace);
    setWorkspace(requestedWorkspace);
    return requestedWorkspace;
  };

  const canSwitchWorkspace = (roleWorkspaceAccess[user?.role] || []).length > 1;

  const value = useMemo(
    () => ({
      token,
      user,
      workspace,
      loading,
      isAuthenticated: Boolean(token && user),
      canSwitchWorkspace,
      login,
      logout,
      switchWorkspace,
    }),
    [token, user, workspace, loading, canSwitchWorkspace],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};
