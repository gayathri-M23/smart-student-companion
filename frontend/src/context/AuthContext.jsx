import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  acceptPlatformRules,
  deleteStudentAccount,
  fetchCurrentUser,
  fetchStudentProfile,
  getStoredToken,
  loginAccount,
  logoutAccount,
  registerAccount,
  setStoredToken,
  submitStudentOnboarding,
  updateStudentProfile,
} from "../services/api";

const AuthContext = createContext(null);

export function getPostAuthDestination(user) {
  if (!user) return "/login";
  if (user.role === "admin") return "/admin";
  if (!user.rules_accepted) return "/rules";
  if (!user.onboarding_completed) return "/onboarding";
  return "/dashboard";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [groupHistory, setGroupHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setProfile(null);
    setGroupHistory([]);
  }, []);

  const restoreSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const data = await fetchCurrentUser();
      setUser(data.user);
      setProfile(data.profile || null);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const register = useCallback(async (payload) => {
    const data = await registerAccount(payload);
    setStoredToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
    return data;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginAccount(payload);
    setStoredToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await logoutAccount();
      }
    } catch {
      // Clear local session even if token already expired on server
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const acceptRules = useCallback(async () => {
    const data = await acceptPlatformRules();
    setUser(data.user);
    return data.user;
  }, []);

  const completeOnboarding = useCallback(async (payload) => {
    const data = await submitStudentOnboarding(payload);
    setUser(data.user);
    setProfile(data.profile);
    setGroupHistory(data.group_history || []);
    return data;
  }, []);

  const loadProfile = useCallback(async () => {
    const data = await fetchStudentProfile();
    setProfile(data.profile);
    setGroupHistory(data.group_history || []);
    return data;
  }, []);

  const saveProfile = useCallback(async (payload) => {
    const data = await updateStudentProfile(payload);
    setUser(data.user);
    setProfile(data.profile);
    setGroupHistory(data.group_history || []);
    return data;
  }, []);

  const deleteAccount = useCallback(
    async (password) => {
      const data = await deleteStudentAccount(password);
      clearSession();
      return data;
    },
    [clearSession]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        groupHistory,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        acceptRules,
        completeOnboarding,
        loadProfile,
        saveProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
